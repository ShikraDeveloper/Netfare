'use strict';

const { bad, notFound, notFuture, optionalStr, cents, dateISO, todayISO } = require('../util');
const { systemAccount, isCashAccount, postEntry, reverseEntry, SYSTEM_CODES } = require('../accounting');
const { allocateNumber } = require('./numbering');
const audit = require('./audit');
const { markCreated } = require('../created-by');

// Visa security deposits. A deposit is the customer's money, not a sale:
//   collect          Dr cash/bank            Cr 2600 deposits held
//   to_supplier      Dr 1460 with suppliers  Cr cash/bank
//   supplier_return  Dr cash/bank (net)      Cr 1460 (gross); a deduction is
//                    Dr 2600 (the customer bears the supplier's fine)
//   refund           Dr 2600                 Cr cash/bank
//   apply            Dr 2600                 Cr 1100 (pays an open invoice)
//   forfeit          Dr 2600                 Cr 4340 (we keep it) or Cr 1460 (supplier kept it)
// Balances are always worked out from the events, so voiding one is simple.

const EVENT_LABELS = {
  collect: 'Deposit received',
  to_supplier: 'Paid to supplier',
  supplier_return: 'Returned by supplier',
  refund: 'Refunded to customer',
  apply: 'Applied to invoice',
  forfeit: 'Forfeited',
};

function cashAccount(db, accountId, label) {
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(Number(accountId));
  if (!account) throw bad(`Choose the ${label}`);
  if (!account.is_active) throw bad('That account is archived');
  if (!isCashAccount(account)) throw bad(`The ${label} must be a cash or bank account`);
  return account;
}

function accounts(db) {
  return {
    held: systemAccount(db, SYSTEM_CODES.VISA_DEPOSITS, 'Refundable Security Deposits Held'),
    withSuppliers: systemAccount(db, SYSTEM_CODES.DEPOSITS_WITH_SUPPLIERS, 'Refundable Deposits Paid'),
    forfeited: systemAccount(db, SYSTEM_CODES.FORFEITED_DEPOSITS, 'Forfeited Deposit Income'),
    ar: systemAccount(db, SYSTEM_CODES.AR, 'Trade Receivables'),
  };
}

// Running position of one deposit from its active events.
function position(deposit, events) {
  const active = events.filter((event) => !event.voided_at);
  const total = (type, pick = (event) => event.amount_cents) => active
    .filter((event) => event.event_type === type).reduce((sum, event) => sum + pick(event), 0);
  // Owed by the customer (sent ahead to the supplier): held for them already.
  // They may pay it in parts (a set off, then the bank): owed is what is left.
  const owed = deposit.due_entry_id && deposit.is_due && !deposit.voided_at ? Math.max(0, deposit.amount_cents - total('collect')) : 0;
  const collected = total('collect') + owed;
  const toSupplier = total('to_supplier');
  const returned = total('supplier_return');
  const deductions = total('supplier_return', (event) => event.deduction_cents);
  const refunded = total('refund');
  const applied = total('apply');
  const forfeitedAgency = active.filter((e) => e.event_type === 'forfeit' && e.forfeit_to === 'agency').reduce((s, e) => s + e.amount_cents, 0);
  const forfeitedSupplier = active.filter((e) => e.event_type === 'forfeit' && e.forfeit_to === 'supplier').reduce((s, e) => s + e.amount_cents, 0);
  const held = collected - refunded - applied - forfeitedAgency - forfeitedSupplier - deductions;
  const withSupplier = toSupplier - returned - forfeitedSupplier;
  return {
    owed_cents: owed,
    // Still to come from the customer: what is owed, or the whole of one not received yet.
    due_cents: deposit.is_due && !deposit.voided_at ? (deposit.due_entry_id ? owed : deposit.amount_cents) : 0,
    collected_cents: collected,
    to_supplier_cents: toSupplier,
    supplier_returned_cents: returned - deductions,
    supplier_deductions_cents: deductions,
    refunded_cents: refunded,
    applied_cents: applied,
    forfeited_cents: forfeitedAgency + forfeitedSupplier + deductions,
    forfeited_income_cents: forfeitedAgency,
    held_cents: held,
    with_supplier_cents: withSupplier,
    in_hand_cents: held - withSupplier,
  };
}

function statusOf(deposit, pos) {
  if (deposit.voided_at) return 'void';
  if (deposit.is_due) return 'due';
  if (pos.held_cents <= 0) {
    if (pos.forfeited_cents && !pos.refunded_cents && !pos.applied_cents) return 'forfeited';
    return 'settled';
  }
  if (pos.with_supplier_cents > 0) return 'with_supplier';
  return 'held';
}

const depositSelect = `
  SELECT d.*, c.name AS customer_name, v.number AS visa_number, v.applicant_name,
         v.status AS visa_status, v.destination_country, v.travel_date
  FROM visa_deposits d
  JOIN customers c ON c.id = d.customer_id
  JOIN visa_applications v ON v.id = d.visa_id
`;

function eventsFor(db, depositIds) {
  if (!depositIds.length) return new Map();
  const rows = db.prepare(`
    SELECT e.*, a.name AS account_name, vd.name AS vendor_name, i.number AS invoice_number,
           r.number AS refund_number, p.number AS payment_number
    FROM visa_deposit_events e
    LEFT JOIN accounts a ON a.id = e.account_id
    LEFT JOIN vendors vd ON vd.id = e.vendor_id
    LEFT JOIN invoices i ON i.id = e.invoice_id
    LEFT JOIN refunds r ON r.id = e.refund_id
    LEFT JOIN payments p ON p.id = e.payment_id
    WHERE e.deposit_id IN (${depositIds.map(() => '?').join(',')})
    ORDER BY e.event_date, e.id
  `).all(...depositIds);
  const byDeposit = new Map();
  for (const row of rows) {
    if (!byDeposit.has(row.deposit_id)) byDeposit.set(row.deposit_id, []);
    byDeposit.get(row.deposit_id).push({ ...row, label: EVENT_LABELS[row.event_type] });
  }
  return byDeposit;
}

function serialize(deposit, events = []) {
  const pos = position(deposit, events);
  return { ...deposit, ...pos, status: statusOf(deposit, pos), events };
}

function getDeposit(db, id) {
  const deposit = db.prepare(`${depositSelect} WHERE d.id = ?`).get(Number(id));
  if (!deposit) throw notFound('Deposit not found');
  return serialize(deposit, eventsFor(db, [deposit.id]).get(deposit.id) || []);
}

function listDeposits(db, { visa_id, customer_id, status, search } = {}) {
  const clauses = [];
  const params = [];
  if (visa_id) { clauses.push('d.visa_id = ?'); params.push(Number(visa_id)); }
  if (customer_id) { clauses.push('d.customer_id = ?'); params.push(Number(customer_id)); }
  if (search) {
    clauses.push('(d.number LIKE ? OR c.name LIKE ? OR v.number LIKE ? OR v.applicant_name LIKE ?)');
    const term = `%${String(search).trim()}%`;
    params.push(term, term, term, term);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(`${depositSelect} ${where} ORDER BY d.deposit_date DESC, d.id DESC`).all(...params);
  const events = eventsFor(db, rows.map((row) => row.id));
  const list = rows.map((row) => serialize(row, events.get(row.id) || []));
  if (!status || status === 'all') return list;
  // Due on a cancelled or rejected visa: nothing to collect any more.
  if (status === 'due') return list.filter((row) => row.status === 'due' && !['cancelled', 'rejected'].includes(row.visa_status));
  if (status === 'open') return list.filter((row) => row.held_cents > 0 && !row.voided_at);
  return list.filter((row) => row.status === status);
}

function insertEvent(db, depositId, fields) {
  const info = db.prepare(`
    INSERT INTO visa_deposit_events (
      deposit_id, event_type, event_date, amount_cents, deduction_cents, forfeit_to, vendor_id,
      account_id, method, reference, notes, invoice_id, payment_id, refund_id, journal_entry_id, portal_id, bill_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    depositId, fields.event_type, fields.event_date, fields.amount_cents, fields.deduction_cents || 0,
    fields.forfeit_to || null, fields.vendor_id || null, fields.account_id || null,
    fields.method || '', fields.reference || '', fields.notes || '',
    fields.invoice_id || null, fields.payment_id || null, fields.refund_id || null, fields.journal_entry_id || null,
    fields.portal_id || null, fields.bill_id || null,
  );
  return Number(info.lastInsertRowid);
}

function loadOpen(db, id) {
  const deposit = getDeposit(db, id);
  if (deposit.voided_at) throw bad('This deposit is void');
  return deposit;
}

// Refund, use for an invoice, forfeit: only money the customer has given.
function loadReceived(db, id) {
  const deposit = loadOpen(db, id);
  if (deposit.is_due) throw bad(`Deposit ${deposit.number} is not received yet. Receive it first.`);
  return deposit;
}

function eventDate(deposit, value, label) {
  const date = dateISO(value || todayISO(), label);
  if (date < deposit.deposit_date) throw bad(`${label} cannot be before the deposit date`);
  return date;
}

function collectDeposit(db, payload = {}) {
  return db.transaction(() => {
    const visa = db.prepare('SELECT * FROM visa_applications WHERE id = ?').get(Number(payload.visa_id));
    if (!visa) throw bad('Visa application not found');
    if (['cancelled', 'rejected'].includes(visa.status)) throw bad('Deposits cannot be taken on a cancelled or rejected visa');
    const amount = cents(payload.amount_cents, 'Deposit amount', { min: 1 });
    const date = dateISO(payload.deposit_date || todayISO(), 'Deposit date');
    const due = Boolean(payload.not_received);
    const account = due ? null : cashAccount(db, payload.account_id, 'account the deposit was received into');
    const number = allocateNumber(db, 'visa_deposit', date);
    const depositId = Number(db.prepare(`
      INSERT INTO visa_deposits (number, customer_id, visa_id, deposit_date, amount_cents, notes, is_due, send_with_visa)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(number, visa.customer_id, visa.id, date, amount, optionalStr(payload.notes, 'Notes', 1000), due ? 1 : 0, payload.send_with_visa ? 1 : 0).lastInsertRowid);
    markCreated(db, 'visa_deposits', depositId);
    if (!due) postCollect(db, { id: depositId, number, amount_cents: amount }, visa, date, account, payload);
    audit.record(db, {
      entity_type: 'visa_deposit', entity_id: depositId, entity_number: number, action: 'create',
      amount_cents: amount, metadata: { visa_id: visa.id, due },
    });
    return getDeposit(db, depositId);
  })();
}

// The customer's money comes in: Dr bank or cash / Cr 2600, and the "collect" step.
function postCollect(db, deposit, visa, date, account, payload) {
  const { held } = accounts(db);
  const entryId = postEntry(db, {
    entry_date: date,
    memo: `Visa security deposit ${deposit.number} — ${visa.number}${visa.applicant_name ? ` (${visa.applicant_name})` : ''}`,
    reference: deposit.number,
    source_type: 'deposit_collect',
    source_id: deposit.id,
    lines: [
      { account_id: account.id, debit_cents: deposit.amount_cents, credit_cents: 0, description: `Deposit ${deposit.number}` },
      { account_id: held.id, debit_cents: 0, credit_cents: deposit.amount_cents, description: `Deposit ${deposit.number} held` },
    ],
  });
  insertEvent(db, deposit.id, {
    event_type: 'collect', event_date: date, amount_cents: deposit.amount_cents, account_id: account.id,
    method: optionalStr(payload.method, 'Method', 100) || 'Cash',
    reference: optionalStr(payload.reference, 'Reference', 200), journal_entry_id: entryId,
  });
}

// A deposit marked "not received yet" is paid by the customer, on its own or
// together with invoices from Receive payment. One already with the supplier
// (owed, 1160) may be paid in parts; any other is taken in full.
function receiveDeposit(db, id, payload = {}, { setOff = false } = {}) {
  return db.transaction(() => {
    const deposit = getDeposit(db, id);
    if (deposit.voided_at) throw bad('This deposit is void');
    if (!deposit.is_due) throw bad(`Deposit ${deposit.number} is already received`);
    const visa = db.prepare('SELECT * FROM visa_applications WHERE id = ?').get(deposit.visa_id);
    if (['cancelled', 'rejected'].includes(visa.status)) {
      throw bad(`${visa.number} is ${visa.status}: drop deposit ${deposit.number} with the void button instead of receiving it`);
    }
    const date = notFuture(eventDate(deposit, payload.event_date, 'Date received'), 'Date received');
    // A set off clears only a deposit already with the supplier (owed, 1160).
    if (setOff && !deposit.due_entry_id) throw bad(`Deposit ${deposit.number} is not with the supplier yet. Receive it on the visa's deposit card.`);
    const account = setOff
      ? systemAccount(db, SYSTEM_CODES.SET_OFF, 'Set-off Clearing')
      : cashAccount(db, payload.account_id, 'account the deposit was received into');
    const amount = payload.amount_cents == null ? deposit.due_cents : cents(payload.amount_cents, 'Deposit amount', { min: 1 });
    if (amount > deposit.due_cents) throw bad(`Only ${(deposit.due_cents / 100).toFixed(2)} of deposit ${deposit.number} is due`);
    if (amount < deposit.due_cents && !deposit.due_entry_id) throw bad(`Deposit ${deposit.number} is taken in full: only a deposit already with the supplier can be paid in part`);
    if (deposit.due_entry_id) {
      const sentOn = db.prepare('SELECT entry_date FROM journal_entries WHERE id = ?').get(deposit.due_entry_id).entry_date;
      if (date < sentOn) throw bad(`Date received cannot be before ${sentOn}, when deposit ${deposit.number} went to the supplier`);
      // Already held for the customer (and maybe with the supplier): the money
      // clears what they owe, Dr bank / Cr 1160, as the deposit's "collect" step.
      const owedAccount = systemAccount(db, SYSTEM_CODES.DEPOSITS_DUE, 'Deposits Due from Customers');
      const entryId = postEntry(db, {
        entry_date: date,
        memo: `Visa security deposit ${deposit.number} received — ${visa.number}${visa.applicant_name ? ` (${visa.applicant_name})` : ''}`,
        reference: deposit.number,
        source_type: 'deposit_collect',
        source_id: deposit.id,
        lines: [
          { account_id: account.id, debit_cents: amount, credit_cents: 0, description: `Deposit ${deposit.number}` },
          { account_id: owedAccount.id, debit_cents: 0, credit_cents: amount, description: `Deposit ${deposit.number} paid by the customer` },
        ],
      });
      insertEvent(db, deposit.id, {
        event_type: 'collect', event_date: date, amount_cents: amount, account_id: account.id,
        method: optionalStr(payload.method, 'Method', 100) || 'Cash',
        reference: optionalStr(payload.reference, 'Reference', 200), journal_entry_id: entryId,
      });
    } else {
      postCollect(db, deposit, visa, date, account, payload);
    }
    if (amount < deposit.due_cents) return getDeposit(db, deposit.id);
    db.prepare('UPDATE visa_deposits SET is_due = 0 WHERE id = ?').run(deposit.id);
    // Received after the visa went in: it follows the visa to the supplier now.
    if (visa.status !== 'draft') sendWithVisa(db, visa.id, [], date);
    return getDeposit(db, deposit.id);
  })();
}

// Deposits named in a receipt or set off: ids (each taken for what is due) or
// { deposit_id, amount_cents } for a part. receiveDeposit checks each amount.
function depositParts(db, list = []) {
  const parts = new Map();
  for (const item of Array.isArray(list) ? list : []) {
    const id = Number(typeof item === 'object' && item ? item.deposit_id : item);
    if (parts.has(id)) throw bad('A deposit is listed twice');
    const deposit = getDeposit(db, id);
    const amount = typeof item === 'object' && item?.amount_cents != null ? cents(item.amount_cents, 'Deposit amount', { min: 1 }) : deposit.due_cents;
    parts.set(id, { deposit, amount_cents: amount });
  }
  return [...parts.values()];
}

// A prepaid portal wallet linked to the supplier, with enough balance on the
// date. Paying from it moves the money from 1400 Advances to Suppliers.
function walletFor(db, portalId, vendorId, date, amount) {
  const portal = db.prepare('SELECT * FROM supplier_portals WHERE id = ?').get(Number(portalId));
  if (!portal) throw bad('Choose the portal wallet');
  if (!portal.is_active) throw bad('That portal is archived');
  if (portal.settlement !== 'prepaid') throw bad('Only a prepaid portal wallet can pay a deposit');
  if (!portal.vendor_id) throw bad('Link this portal to a supplier before using its wallet');
  if (vendorId && portal.vendor_id !== vendorId) throw bad(`Portal "${portal.name}" belongs to another supplier`);
  if (amount != null) {
    const { lockBalance, balanceAsOf } = require('./portals/common');
    const available = Math.min(lockBalance(db, portal.id), balanceAsOf(db, portal.id, date));
    if (amount > available) {
      throw bad(`Portal "${portal.name}" has only ${(Math.max(0, available) / 100).toFixed(2)} available on that date`);
    }
  }
  return portal;
}

function payToSupplier(db, id, payload = {}) {
  return db.transaction(() => {
    let deposit = loadOpen(db, id);
    // Not received yet but going to the supplier now: the customer owes it.
    if (deposit.is_due && !deposit.due_entry_id) {
      const visa = db.prepare('SELECT status FROM visa_applications WHERE id = ?').get(deposit.visa_id);
      if (['cancelled', 'rejected'].includes(visa.status)) throw bad(`The visa is ${visa.status}: drop deposit ${deposit.number} instead`);
      oweDeposit(db, deposit, eventDate(deposit, payload.event_date, 'Payment date'));
      deposit = loadOpen(db, id);
    }
    const amount = payload.amount_cents == null ? deposit.in_hand_cents : cents(payload.amount_cents, 'Amount', { min: 1 });
    if (amount <= 0 || amount > deposit.in_hand_cents) {
      throw bad(`Only ${(deposit.in_hand_cents / 100).toFixed(2)} of this deposit is in hand to pass to a supplier`);
    }
    const date = eventDate(deposit, payload.event_date, 'Payment date');
    // A credit supplier (HolidaySpace): no money moves now. The deposit becomes
    // a supplier bill (Dr 1460 / Cr 2000) on their statement, paid with Pay supplier.
    if (payload.on_account) return depositOnAccount(db, deposit, amount, date, payload);
    const portal = payload.portal_id ? walletFor(db, payload.portal_id, Number(payload.vendor_id) || null, date, amount) : null;
    const vendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(portal ? portal.vendor_id : Number(payload.vendor_id));
    if (!vendor) throw bad('Choose the supplier');
    const account = portal
      ? systemAccount(db, SYSTEM_CODES.SUPPLIER_ADVANCES, 'Advances to Suppliers')
      : cashAccount(db, payload.account_id, 'account the deposit was paid from');
    const { withSuppliers } = accounts(db);
    const { walletLow, assertWalletNotLower } = require('./portals/common');
    const before = portal ? walletLow(db, portal.id) : null;
    const entryId = postEntry(db, {
      entry_date: date,
      memo: `Deposit ${deposit.number} paid to ${vendor.name}${portal ? ` from portal ${portal.name}` : ''}`,
      reference: deposit.number,
      source_type: 'deposit_to_supplier',
      source_id: deposit.id,
      lines: [
        { account_id: withSuppliers.id, debit_cents: amount, credit_cents: 0, description: `Deposit ${deposit.number} with ${vendor.name}` },
        { account_id: account.id, debit_cents: 0, credit_cents: amount, description: portal ? `Portal ${portal.name}` : `Deposit ${deposit.number}` },
      ],
    });
    insertEvent(db, deposit.id, {
      event_type: 'to_supplier', event_date: date, amount_cents: amount, vendor_id: vendor.id,
      account_id: portal ? null : account.id, portal_id: portal ? portal.id : null,
      method: portal ? 'Portal wallet' : optionalStr(payload.method, 'Method', 100) || 'Bank transfer',
      reference: optionalStr(payload.reference, 'Reference', 200) || (portal ? portal.name : ''), journal_entry_id: entryId,
    });
    if (portal) assertWalletNotLower(db, portal.id, before);
    return getDeposit(db, deposit.id);
  })();
}

function depositOnAccount(db, deposit, amount, date, payload) {
  const visa = db.prepare('SELECT number, applicant_name FROM visa_applications WHERE id = ?').get(deposit.visa_id);
  const label = `Security deposit ${deposit.number} · ${visa.number}${visa.applicant_name ? ` · ${visa.applicant_name}` : ''}`;
  const { withSuppliers } = accounts(db);
  const bill = require('./bills').createBill(db, {
    vendor_id: payload.vendor_id, bill_date: date, due_date: date, status: 'received', notes: label,
    supplier_ref: optionalStr(payload.reference, 'Reference', 100),
    items: [{ description: label, quantity: 1, unit_price_cents: amount, account_id: withSuppliers.id }],
  }, { allowAccountIds: [withSuppliers.id] });
  insertEvent(db, deposit.id, {
    event_type: 'to_supplier', event_date: date, amount_cents: amount, vendor_id: bill.vendor_id,
    method: 'On account', reference: bill.number, journal_entry_id: bill.journal_entry_id, bill_id: bill.id,
  });
  return getDeposit(db, deposit.id);
}

// A receipt voided: the deposits received with it (its number is their
// reference) go back to due. A deposit that has moved on since stops the void.
// shortcut: matched by reference text, so a deposit typed with that same reference counts too; add a receipt link column if that ever happens.
function undoReceivedWith(db, receiptNumber, remarks) {
  const rows = db.prepare(`
    SELECT e.id, e.deposit_id, e.journal_entry_id FROM visa_deposit_events e JOIN visa_deposits d ON d.id = e.deposit_id
    WHERE e.event_type = 'collect' AND e.voided_at IS NULL AND d.voided_at IS NULL AND e.reference = ?
  `).all(receiptNumber);
  for (const row of rows) {
    const deposit = getDeposit(db, row.deposit_id);
    // Only steps after this receipt stop it (one sent ahead to the supplier came
    // before); another part paid of an owed deposit does not.
    if (deposit.events.some((event) => !event.voided_at && event.id > row.id && event.event_type !== 'collect')) {
      throw bad(`Deposit ${deposit.number} was received with ${receiptNumber} and has later steps. Void them on the visa first.`);
    }
    const voidEntryId = reverseEntry(db, row.journal_entry_id, {
      entry_date: todayISO(), memo: audit.withRemarks(`Deposit ${deposit.number} back to due: receipt ${receiptNumber} voided`, remarks), source_type: 'void',
    });
    db.prepare("UPDATE visa_deposit_events SET voided_at = datetime('now'), void_entry_id = ?, void_remarks = ? WHERE id = ?").run(voidEntryId, remarks || '', row.id);
    db.prepare('UPDATE visa_deposits SET is_due = 1 WHERE id = ?').run(deposit.id);
  }
}

// Deposits marked "with the visa to the supplier" go to the supplier of the
// visa's bill: onto a credit account, or from a prepaid wallet with enough in
// it. Anything that cannot go stays with us, with a warning to pay it from the card.
function oweDeposit(db, deposit, date) {
  const owedAccount = systemAccount(db, SYSTEM_CODES.DEPOSITS_DUE, 'Deposits Due from Customers');
  const { held } = accounts(db);
  const entryId = postEntry(db, {
    entry_date: date,
    memo: `Visa security deposit ${deposit.number} due from ${deposit.customer_name} — ${deposit.visa_number}`,
    reference: deposit.number,
    source_type: 'deposit_due',
    source_id: deposit.id,
    lines: [
      { account_id: owedAccount.id, debit_cents: deposit.amount_cents, credit_cents: 0, description: `Deposit ${deposit.number} due from the customer` },
      { account_id: held.id, debit_cents: 0, credit_cents: deposit.amount_cents, description: `Deposit ${deposit.number} held` },
    ],
  });
  db.prepare('UPDATE visa_deposits SET due_entry_id = ? WHERE id = ?').run(entryId, deposit.id);
}

function sendWithVisa(db, visaId, warnings = [], date = todayISO()) {
  const rows = db.prepare(`
    SELECT id FROM visa_deposits WHERE visa_id = ? AND send_with_visa = 1 AND voided_at IS NULL
  `).all(visaId);
  for (const { id } of rows) {
    const deposit = getDeposit(db, id);
    // Not received yet: it goes ahead, owed by the customer (Dr 1160 / Cr 2600).
    const owe = deposit.is_due && !deposit.due_entry_id;
    if (!owe && deposit.in_hand_cents <= 0) continue;
    const bill = db.prepare("SELECT vendor_id FROM bills WHERE visa_id = ? AND status = 'received' ORDER BY id LIMIT 1").get(visaId);
    const portal = bill && db.prepare(`
      SELECT * FROM supplier_portals WHERE vendor_id = ? AND is_active = 1 ORDER BY settlement = 'credit' DESC, id LIMIT 1
    `).get(bill.vendor_id);
    const stays = (why) => warnings.push(`Deposit ${deposit.number} stays with you: ${why}. Pay it to the supplier from the visa's deposit card.`);
    if (!portal) { stays(bill ? 'the supplier has no portal account' : 'the visa has no supplier bill'); continue; }
    const when = date < deposit.deposit_date ? deposit.deposit_date : date;
    try {
      db.transaction(() => {
        if (owe) oweDeposit(db, deposit, when);
        payToSupplier(db, id, portal.settlement === 'credit'
          ? { vendor_id: portal.vendor_id, on_account: true, event_date: when }
          : { portal_id: portal.id, event_date: when });
      })();
    } catch (error) {
      if (error.status !== 400) throw error;
      stays(error.message.replace(/\.$/, ''));
    }
  }
  return warnings;
}

function supplierReturn(db, id, payload = {}) {
  return db.transaction(() => {
    const deposit = loadOpen(db, id);
    const gross = payload.amount_cents == null ? deposit.with_supplier_cents : cents(payload.amount_cents, 'Amount', { min: 1 });
    if (gross <= 0 || gross > deposit.with_supplier_cents) {
      throw bad(`The supplier holds ${(deposit.with_supplier_cents / 100).toFixed(2)} of this deposit`);
    }
    const deduction = cents(payload.deduction_cents ?? 0, 'Deduction', { min: 0 });
    if (deduction > gross) throw bad('The deduction cannot be more than the amount the supplier settles');
    const net = gross - deduction;
    const date = eventDate(deposit, payload.event_date, 'Return date');
    const { held, withSuppliers } = accounts(db);
    const lastPaid = deposit.events.filter((e) => e.event_type === 'to_supplier' && !e.voided_at).at(-1) || {};
    const vendorId = lastPaid.vendor_id || null;
    // On the supplier's account: nothing can come back before we have paid it.
    const bill = lastPaid.bill_id ? db.prepare('SELECT number, total_cents, amount_paid_cents FROM bills WHERE id = ?').get(lastPaid.bill_id) : null;
    if (bill && bill.amount_paid_cents < bill.total_cents) {
      throw bad(`${bill.number} for this deposit is not paid yet. Void the "Paid to supplier" step instead.`);
    }
    const lines = [
      { account_id: withSuppliers.id, debit_cents: 0, credit_cents: gross, description: `Deposit ${deposit.number} settled by supplier` },
    ];
    let accountId = null;
    let portal = null;
    if (net > 0 && payload.to_wallet) {
      // Back into the portal wallet it was paid from.
      if (!lastPaid.portal_id) throw bad('This deposit was not paid from a portal wallet');
      portal = walletFor(db, lastPaid.portal_id, null, date, null);
      const advances = systemAccount(db, SYSTEM_CODES.SUPPLIER_ADVANCES, 'Advances to Suppliers');
      lines.unshift({ account_id: advances.id, debit_cents: net, credit_cents: 0, description: `Deposit ${deposit.number} back to portal ${portal.name}` });
    } else if (net > 0) {
      const account = cashAccount(db, payload.account_id, 'account the supplier paid into');
      accountId = account.id;
      lines.unshift({ account_id: account.id, debit_cents: net, credit_cents: 0, description: `Deposit ${deposit.number} returned` });
    }
    if (deduction > 0) {
      lines.unshift({ account_id: held.id, debit_cents: deduction, credit_cents: 0, description: `Deposit ${deposit.number} deduction` });
    }
    const entryId = postEntry(db, {
      entry_date: date,
      memo: `Deposit ${deposit.number} returned by supplier${deduction ? ` less ${(deduction / 100).toFixed(2)} deducted` : ''}`,
      reference: deposit.number,
      source_type: 'deposit_supplier_return',
      source_id: deposit.id,
      lines,
    });
    insertEvent(db, deposit.id, {
      event_type: 'supplier_return', event_date: date, amount_cents: gross, deduction_cents: deduction,
      vendor_id: vendorId, account_id: accountId, portal_id: portal ? portal.id : null,
      method: portal ? 'Portal wallet' : optionalStr(payload.method, 'Method', 100),
      reference: optionalStr(payload.reference, 'Reference', 200),
      notes: optionalStr(payload.notes, 'Reason for the deduction', 500), journal_entry_id: entryId,
    });
    return getDeposit(db, deposit.id);
  })();
}

function stillWithSupplier(deposit) {
  return deposit.with_supplier_cents > 0
    ? ` ${(deposit.with_supplier_cents / 100).toFixed(2)} is still with the supplier; record the supplier return first.`
    : '';
}

function refundDeposit(db, id, payload = {}) {
  return db.transaction(() => {
    const deposit = loadReceived(db, id);
    const amount = payload.amount_cents == null ? deposit.in_hand_cents : cents(payload.amount_cents, 'Refund amount', { min: 1 });
    if (amount <= 0 || amount > deposit.in_hand_cents) {
      throw bad(`Only ${(deposit.in_hand_cents / 100).toFixed(2)} of this deposit can be refunded now.${stillWithSupplier(deposit)}`);
    }
    const account = cashAccount(db, payload.account_id, 'account to refund from');
    const date = notFuture(eventDate(deposit, payload.event_date, 'Refund date'), 'Refund date');
    const method = optionalStr(payload.method, 'Refund method', 100) || 'Cash';
    const { held } = accounts(db);
    const entryId = postEntry(db, {
      entry_date: date,
      memo: `Refund of visa deposit ${deposit.number} — ${deposit.customer_name}`,
      reference: deposit.number,
      source_type: 'deposit_refund',
      source_id: deposit.id,
      lines: [
        { account_id: held.id, debit_cents: amount, credit_cents: 0, description: `Deposit ${deposit.number}` },
        { account_id: account.id, debit_cents: 0, credit_cents: amount, description: 'Deposit refund to customer' },
      ],
    });
    const number = allocateNumber(db, 'refund', date);
    const refundId = Number(db.prepare(`
      INSERT INTO refunds (number, refund_type, status, party_id, deposit_id, refund_date, amount_cents,
        method, reference, notes, account_id, journal_entry_id)
      VALUES (?, 'customer', 'paid', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      number, deposit.customer_id, deposit.id, date, amount, method, deposit.number,
      optionalStr(payload.notes, 'Notes', 1000) || `Refund of visa deposit ${deposit.number}`, account.id, entryId,
    ).lastInsertRowid);
    markCreated(db, 'refunds', refundId);
    insertEvent(db, deposit.id, {
      event_type: 'refund', event_date: date, amount_cents: amount, account_id: account.id, method,
      reference: optionalStr(payload.reference, 'Reference', 200), refund_id: refundId, journal_entry_id: entryId,
    });
    return getDeposit(db, deposit.id);
  })();
}

function applyToInvoice(db, id, payload = {}) {
  return db.transaction(() => {
    const deposit = loadReceived(db, id);
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(Number(payload.invoice_id));
    if (!invoice) throw bad('Choose an invoice');
    if (invoice.status !== 'sent') throw bad('Only a sent invoice can be paid from a deposit');
    if (invoice.customer_id !== deposit.customer_id) throw bad('That invoice belongs to a different customer');
    const balance = Math.max(0, invoice.total_cents - invoice.amount_paid_cents - (invoice.credit_applied_cents || 0));
    if (balance <= 0) throw bad('That invoice is already fully paid');
    const requested = payload.amount_cents == null ? Math.min(balance, deposit.in_hand_cents) : cents(payload.amount_cents, 'Amount', { min: 1 });
    if (requested <= 0 || requested > deposit.in_hand_cents) {
      throw bad(`Only ${(deposit.in_hand_cents / 100).toFixed(2)} of this deposit can be used now.${stillWithSupplier(deposit)}`);
    }
    if (requested > balance) throw bad(`That invoice only has ${(balance / 100).toFixed(2)} left to pay`);
    const date = notFuture(eventDate(deposit, payload.event_date, 'Date'), 'Date');
    if (date < invoice.issue_date) throw bad(`The date cannot be before the invoice date (${invoice.issue_date})`);
    const { held, ar } = accounts(db);
    const number = allocateNumber(db, 'payment', date);
    const paymentId = Number(db.prepare(`
      INSERT INTO payments (number, customer_id, invoice_id, payment_date, amount_cents, method,
        reference, deposit_account_id, deposit_id)
      VALUES (?, ?, ?, ?, ?, 'Deposit applied', ?, ?, ?)
    `).run(number, deposit.customer_id, invoice.id, date, requested, deposit.number, held.id, deposit.id).lastInsertRowid);
    markCreated(db, 'payments', paymentId);
    const entryId = postEntry(db, {
      entry_date: date,
      memo: `Visa deposit ${deposit.number} applied to invoice ${invoice.number}`,
      reference: invoice.number,
      source_type: 'deposit_apply',
      source_id: paymentId,
      lines: [
        { account_id: held.id, debit_cents: requested, credit_cents: 0, description: `Deposit ${deposit.number}` },
        { account_id: ar.id, debit_cents: 0, credit_cents: requested, description: `Invoice ${invoice.number}` },
      ],
    });
    db.prepare('UPDATE payments SET journal_entry_id = ? WHERE id = ?').run(entryId, paymentId);
    db.prepare("UPDATE invoices SET amount_paid_cents = amount_paid_cents + ?, updated_at = datetime('now') WHERE id = ?").run(requested, invoice.id);
    insertEvent(db, deposit.id, {
      event_type: 'apply', event_date: date, amount_cents: requested, invoice_id: invoice.id,
      payment_id: paymentId, journal_entry_id: entryId,
    });
    return getDeposit(db, deposit.id);
  })();
}

function forfeitDeposit(db, id, payload = {}) {
  return db.transaction(() => {
    const deposit = loadReceived(db, id);
    const to = payload.forfeit_to === 'supplier' ? 'supplier' : 'agency';
    const limit = to === 'supplier' ? deposit.with_supplier_cents : deposit.in_hand_cents;
    const amount = payload.amount_cents == null ? limit : cents(payload.amount_cents, 'Amount', { min: 1 });
    if (amount <= 0 || amount > limit) {
      throw bad(to === 'supplier'
        ? `The supplier holds ${(limit / 100).toFixed(2)} of this deposit`
        : `Only ${(limit / 100).toFixed(2)} of this deposit is in hand.${stillWithSupplier(deposit)}`);
    }
    const reason = optionalStr(payload.notes, 'Reason', 500);
    if (!reason) throw bad('Enter the reason for the forfeit');
    const date = eventDate(deposit, payload.event_date, 'Forfeit date');
    const { held, withSuppliers, forfeited } = accounts(db);
    const entryId = postEntry(db, {
      entry_date: date,
      memo: `Visa deposit ${deposit.number} forfeited${to === 'supplier' ? ' to the supplier' : ''} — ${reason}`,
      reference: deposit.number,
      source_type: 'deposit_forfeit',
      source_id: deposit.id,
      lines: [
        { account_id: held.id, debit_cents: amount, credit_cents: 0, description: `Deposit ${deposit.number}` },
        to === 'supplier'
          ? { account_id: withSuppliers.id, debit_cents: 0, credit_cents: amount, description: `Kept by supplier` }
          : { account_id: forfeited.id, debit_cents: 0, credit_cents: amount, description: `Forfeited deposit ${deposit.number}` },
      ],
    });
    insertEvent(db, deposit.id, {
      event_type: 'forfeit', event_date: date, amount_cents: amount, forfeit_to: to, notes: reason, journal_entry_id: entryId,
    });
    audit.record(db, {
      entity_type: 'visa_deposit', entity_id: deposit.id, entity_number: deposit.number, action: 'forfeit',
      remarks: reason, amount_cents: amount, metadata: { forfeit_to: to },
    });
    return getDeposit(db, deposit.id);
  })();
}

// Undo the latest step only, so every balance stays valid. Voiding the first
// step (the deposit received) voids the whole deposit.
function voidLastEvent(db, id, payload = {}) {
  return db.transaction(() => {
    const deposit = getDeposit(db, id);
    if (deposit.voided_at) throw bad('This deposit is already void');
    const remarks = optionalStr(payload.remarks, 'Remarks', 2000);
    if (!remarks) throw bad('Enter the reason for the void');
    const last = deposit.events.filter((event) => !event.voided_at).at(-1);
    if (last?.event_type === 'collect' && last.account_id === systemAccount(db, SYSTEM_CODES.SET_OFF, 'Set-off Clearing').id) {
      throw bad(`Deposit ${deposit.number} was cleared in set off ${last.reference}. Void that supplier payment or receipt instead (it undoes both sides).`);
    }
    // Paid with a receipt (Receive payment): undone with that receipt, so the two stay in step.
    if (last?.event_type === 'collect' && last.reference
      && db.prepare('SELECT 1 FROM customer_advances WHERE number = ? AND voided_at IS NULL').get(last.reference)) {
      throw bad(`Deposit ${deposit.number} was paid with receipt ${last.reference}. Void that receipt instead.`);
    }
    if (!last && deposit.is_due) {
      // Not received yet: only what the customer owed was posted, if anything.
      if (deposit.due_entry_id) {
        reverseEntry(db, deposit.due_entry_id, { entry_date: todayISO(), memo: audit.withRemarks(`Void deposit ${deposit.number} due from the customer`, remarks), source_type: 'void' });
      }
      db.prepare("UPDATE visa_deposits SET voided_at = datetime('now') WHERE id = ?").run(deposit.id);
      audit.record(db, { entity_type: 'visa_deposit', entity_id: deposit.id, entity_number: deposit.number, action: 'void', remarks, amount_cents: deposit.amount_cents });
      return getDeposit(db, deposit.id);
    }
    if (!last) throw bad('Nothing to void');
    const { walletLow, assertWalletNotLower } = require('./portals/common');
    const before = last.portal_id ? walletLow(db, last.portal_id) : null;
    if (last.bill_id) {
      // On the supplier's account: void the deposit's bill, unless it is already paid.
      const bill = db.prepare('SELECT number, amount_paid_cents, status FROM bills WHERE id = ?').get(last.bill_id);
      if (bill.amount_paid_cents > 0) throw bad(`${bill.number} for this deposit is already paid. Void that payment first.`);
      if (bill.status !== 'void') require('./bills').voidBill(db, last.bill_id, { remarks }, { fromWorkflow: true });
      db.prepare("UPDATE visa_deposit_events SET voided_at = datetime('now'), void_remarks = ? WHERE id = ?").run(remarks, last.id);
    } else if (last.event_type === 'apply' && last.payment_id) {
      // The payment voids its own entry and the invoice balance.
      require('./invoices').deleteInvoicePayment(db, last.payment_id, { remarks, fromDeposit: true });
      db.prepare("UPDATE visa_deposit_events SET voided_at = datetime('now'), void_remarks = ? WHERE id = ?").run(remarks, last.id);
    } else {
      const voidEntryId = last.journal_entry_id
        ? reverseEntry(db, last.journal_entry_id, {
          entry_date: todayISO(),
          memo: audit.withRemarks(`Void ${EVENT_LABELS[last.event_type].toLowerCase()} on deposit ${deposit.number}`, remarks),
          source_type: 'void',
        })
        : null;
      db.prepare("UPDATE visa_deposit_events SET voided_at = datetime('now'), void_entry_id = ?, void_remarks = ? WHERE id = ?")
        .run(voidEntryId, remarks, last.id);
      if (last.refund_id) {
        db.prepare("UPDATE refunds SET status = 'void', void_entry_id = ? WHERE id = ?").run(voidEntryId, last.refund_id);
      }
    }
    if (last.event_type === 'collect' && deposit.due_entry_id) {
      // The customer's payment of an owed deposit undone: owed again.
      db.prepare('UPDATE visa_deposits SET is_due = 1 WHERE id = ?').run(deposit.id);
    } else if (last.event_type === 'collect') {
      db.prepare("UPDATE visa_deposits SET voided_at = datetime('now') WHERE id = ?").run(deposit.id);
    }
    if (last.portal_id) assertWalletNotLower(db, last.portal_id, before);
    audit.record(db, {
      entity_type: 'visa_deposit', entity_id: deposit.id, entity_number: deposit.number, action: 'void',
      remarks, amount_cents: last.amount_cents, metadata: { event_type: last.event_type },
    });
    return getDeposit(db, deposit.id);
  })();
}

// Ledger checks: 2600 must equal what is still held, 1460 what suppliers hold.
function depositTotals(db) {
  const list = listDeposits(db, {}).filter((row) => !row.voided_at);
  return {
    held_cents: list.reduce((sum, row) => sum + row.held_cents, 0),
    owed_cents: list.reduce((sum, row) => sum + (row.owed_cents || 0), 0),
    with_supplier_cents: list.reduce((sum, row) => sum + row.with_supplier_cents, 0),
  };
}

module.exports = {
  undoReceivedWith,
  sendWithVisa,
  receiveDeposit,
  depositParts,
  EVENT_LABELS,
  getDeposit,
  listDeposits,
  collectDeposit,
  payToSupplier,
  supplierReturn,
  refundDeposit,
  applyToInvoice,
  forfeitDeposit,
  voidLastEvent,
  depositTotals,
};
