'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, after } = require('node:test');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledgerly-set-offs-test-'));
process.env.LEDGERLY_DATA_DIR = tempDir;

const db = require('../server/db');
const visaService = require('../server/services/visas');
const deposits = require('../server/services/visa-deposits');
const bills = require('../server/services/bills');
const advances = require('../server/services/advances');
const supplierPayments = require('../server/services/supplier-payments');
const reconciliation = require('../server/services/reconciliation');
const { createSetOff } = require('../server/services/set-offs');
const { dailySales } = require('../server/services/reports/daily-sales');

after(() => {
  try { db.close(); } catch { /* ignore */ }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

const account = (code) => db.prepare('SELECT * FROM accounts WHERE code = ?').get(code);
const balance = (code) => db.prepare(`
  SELECT COALESCE(SUM(l.debit_cents - l.credit_cents), 0) AS total
  FROM journal_lines l JOIN accounts a ON a.id = l.account_id WHERE a.code = ?
`).get(code).total;
const day = new Date().toLocaleDateString('en-CA');

const customerId = Number(db.prepare("INSERT INTO customers (name) VALUES ('Mohsan Test')").run().lastInsertRowid);
const agentId = Number(db.prepare("INSERT INTO vendors (name) VALUES ('Visa Agent')").run().lastInsertRowid);
const travelId = Number(db.prepare("INSERT INTO vendors (name) VALUES ('Toyor Test Travel')").run().lastInsertRowid);

// Like Mohsan Ashraf: a visa invoice of 1,030 open, and a 2,040 deposit sent to the agent that he still owes.
function owingCustomer() {
  const visa = visaService.createVisaGroup(db, {
    customer_id: customerId, application_date: day, destination_country: 'UAE', deposit: { not_received: true },
    applicants: [{ applicant_name: 'Aisha Test', deposit_cents: 204_000, sale_items: [{ description: 'Visa', quantity: 1, unit_price_cents: 103_000, account_id: account('4320').id }] }],
  }).applications[0];
  const invoiceId = visaService.submitVisa(db, visa.id).invoice_id;
  const deposit = deposits.payToSupplier(db, visa.deposits[0].id, { vendor_id: agentId, on_account: true });
  return { invoiceId, deposit };
}

function travelBill(amount) {
  return bills.createBill(db, {
    vendor_id: travelId, bill_date: day, due_date: day, status: 'received',
    items: [{ description: 'Air ticket', quantity: 1, unit_price_cents: amount, account_id: account('5000').id }],
  });
}

function checksMatch() {
  const checks = reconciliation.reconciliationSummary(db).checks;
  for (const key of ['receivables', 'payables', 'deposits_due', 'visa_deposits', 'trial_balance', 'set_off_clearing']) {
    const check = checks.find((item) => item.key === key);
    assert.equal(check.matched, true, `${key} matches (${check.ledger_cents} vs ${check.documents_cents})`);
  }
}

test('a set off clears his invoice and deposit against our bill, with no cash or bank, and voids as one', () => {
  const { invoiceId, deposit } = owingCustomer();
  const bill = travelBill(350_000);
  const before = { bank: balance('1010'), cash: balance('1000'), ar: balance('1100'), ap: balance('2000'), owed: balance('1160') };
  const payload = {
    customer_id: customerId, vendor_id: travelId, date: day, amount_cents: 307_000,
    invoices: [{ invoice_id: invoiceId, amount_cents: 103_000 }], deposits: [deposit.id],
    bills: [{ bill_id: bill.id, amount_cents: 307_000 }],
  };
  assert.throws(() => createSetOff(db, { ...payload, amount_cents: 300_000, bills: [{ bill_id: bill.id, amount_cents: 300_000 }] }), /adds up to 3070.00/);

  const { supplier_payment: spay, receipt } = createSetOff(db, payload);
  assert.equal(balance('1050'), 0, 'clearing back at zero');
  assert.deepEqual([balance('1010') - before.bank, balance('1000') - before.cash], [0, 0], 'no money moved');
  assert.deepEqual([balance('1100') - before.ar, balance('2000') - before.ap, balance('1160') - before.owed], [-103_000, 307_000, -204_000]);
  assert.equal(db.prepare('SELECT amount_paid_cents FROM invoices WHERE id = ?').get(invoiceId).amount_paid_cents, 103_000);
  assert.equal(bills.getBill(db, bill.id).balance_cents, 43_000, 'we still owe 430');
  assert.equal(deposits.getDeposit(db, deposit.id).owed_cents, 0, 'deposit paid by the set off');
  assert.match(receipt.method, /^Set off · Toyor Test Travel/);
  assert.match(spay.method, /^Set off · Mohsan Test/);
  checksMatch();

  const dsr = dailySales(db, day, day);
  assert.ok(!dsr.sections.collections.some((row) => row.number === receipt.invoices[0]?.payment_number || row.number === deposit.number), 'not money received');

  // One side alone cannot be undone.
  const share = db.prepare('SELECT id FROM bill_payments WHERE supplier_payment_id = ?').get(spay.id);
  assert.throws(() => bills.deleteBillPayment(db, share.id, {}), new RegExp(`Void ${spay.number} instead`));
  assert.throws(() => deposits.voidLastEvent(db, deposit.id, { remarks: 'x' }), /set off/);

  // Voiding the receipt voids the supplier payment too.
  advances.voidAdvance(db, receipt.id, { remarks: 'wrong set off' });
  assert.equal(supplierPayments.getSupplierPayment(db, spay.id).status, 'void');
  assert.equal(balance('1050'), 0);
  assert.deepEqual([balance('1100') - before.ar, balance('2000') - before.ap, balance('1160') - before.owed], [0, 0, 0]);
  assert.equal(bills.getBill(db, bill.id).balance_cents, 350_000);
  assert.equal(deposits.getDeposit(db, deposit.id).owed_cents, 204_000, 'deposit owed again');
  checksMatch();
});

test('a deposit-only set off voids from the supplier payment; a deposit not with the supplier is refused', () => {
  const { deposit } = owingCustomer();
  const bill = travelBill(204_000);
  const { supplier_payment: spay, receipt } = createSetOff(db, {
    customer_id: customerId, vendor_id: travelId, date: day, amount_cents: 204_000,
    deposits: [deposit.id], bills: [{ bill_id: bill.id, amount_cents: 204_000 }],
  });
  assert.equal(receipt.id, null, 'no receipt: only a deposit');
  assert.equal(deposits.getDeposit(db, deposit.id).owed_cents, 0);
  supplierPayments.voidSupplierPayment(db, spay.id, { remarks: 'undo' });
  assert.equal(deposits.getDeposit(db, deposit.id).owed_cents, 204_000);
  assert.equal(balance('1050'), 0);

  const kept = visaService.createVisaGroup(db, {
    customer_id: customerId, application_date: day, destination_country: 'UAE', deposit: { not_received: true },
    applicants: [{ applicant_name: 'Still Here', deposit_cents: 50_000, sale_items: [{ description: 'Visa', quantity: 1, unit_price_cents: 10_000, account_id: account('4320').id }] }],
  }).applications[0].deposits[0];
  assert.throws(() => createSetOff(db, {
    customer_id: customerId, vendor_id: travelId, date: day, amount_cents: 50_000,
    deposits: [kept.id], bills: [{ bill_id: bill.id, amount_cents: 50_000 }],
  }), /not with the supplier yet/);
  assert.equal(balance('1050'), 0, 'nothing left behind by the refused set off');

  // Books that used code 1050 for an account of their own: it is never posted to.
  db.prepare("UPDATE accounts SET is_system = 0 WHERE code = '1050'").run();
  assert.throws(() => createSetOff(db, {
    customer_id: customerId, vendor_id: travelId, date: day, amount_cents: 204_000,
    deposits: [deposit.id], bills: [{ bill_id: bill.id, amount_cents: 204_000 }],
  }), /your own account/);
  db.prepare("UPDATE accounts SET is_system = 1 WHERE code = '1050'").run();
});

test('an owed deposit paid in parts: 170 by set off, the rest from the bank, and each part voids on its own', () => {
  const { invoiceId, deposit } = owingCustomer();
  const bill = travelBill(120_000);
  const bank = account('1010');
  const dueOf = () => deposits.getDeposit(db, deposit.id);
  const before = { bank: balance('1010'), owed: balance('1160'), advances: balance('2400') };

  const { supplier_payment: spay } = createSetOff(db, {
    customer_id: customerId, vendor_id: travelId, date: day, amount_cents: 120_000,
    invoices: [{ invoice_id: invoiceId, amount_cents: 103_000 }], deposits: [{ deposit_id: deposit.id, amount_cents: 17_000 }],
    bills: [{ bill_id: bill.id, amount_cents: 120_000 }],
  });
  assert.deepEqual([dueOf().owed_cents, dueOf().due_cents, dueOf().is_due], [187_000, 187_000, 1], 'the rest is still owed');
  const owing = require('../server/services/customer-balances').getCustomerBalance(db, customerId);
  assert.equal(owing.summary.deposit_due_cents, owing.due_deposits.reduce((sum, row) => sum + row.due_cents, 0), 'customer page counts only the rest');
  assert.throws(() => deposits.refundDeposit(db, deposit.id, { account_id: bank.id, amount_cents: 1000, remarks: 'x' }), /not received yet/);
  checksMatch();

  // He sends 1,890: the deposit's 1,870 and 20 kept as his advance.
  const receipt = advances.receivePayment(db, {
    customer_id: customerId, receipt_date: day, amount_cents: 189_000, deposit_account_id: bank.id, method: 'Bank transfer', allocations: [], deposits: [deposit.id],
  });
  assert.deepEqual(receipt.deposits.map((d) => d.amount_cents), [187_000]);
  assert.deepEqual([dueOf().owed_cents, dueOf().is_due, dueOf().collected_cents], [0, 0, 204_000]);
  assert.deepEqual([balance('1010') - before.bank, balance('1160') - before.owed, balance('2400') - before.advances], [189_000, -204_000, -2_000]);
  assert.throws(() => deposits.receiveDeposit(db, deposit.id, { account_id: bank.id }), /already received/);
  assert.throws(() => deposits.voidLastEvent(db, deposit.id, { remarks: 'x' }), new RegExp(`receipt ${receipt.number}`), 'undone with its receipt');
  checksMatch();

  // The customer statement names the deposit under its visa line, with each part.
  const line = require('../server/services/statements').customerStatement(db, customerId).transactions.find((row) => row.kind === 'invoice' && row.id === invoiceId);
  const named = line.visa.deposits.find((d) => d.number === dueOf().number);
  assert.deepEqual(named.steps.map((step) => [step.amount_cents, step.method.split(' · ')[0]]), [[17_000, 'Set off'], [187_000, 'Bank transfer']]);
  assert.equal(named.due_cents, 0);

  // Voiding the set off puts only its 170 back; the bank part stays.
  supplierPayments.voidSupplierPayment(db, spay.id, { remarks: 'undo set off' });
  assert.deepEqual([dueOf().owed_cents, dueOf().is_due], [17_000, 1]);
  assert.equal(balance('1050'), 0);
  checksMatch();

  // A deposit not with the supplier yet is still taken in full.
  const plain = visaService.createVisaGroup(db, {
    customer_id: customerId, application_date: day, destination_country: 'UAE', deposit: { not_received: true },
    applicants: [{ applicant_name: 'Whole Only', deposit_cents: 50_000, sale_items: [{ description: 'Visa', quantity: 1, unit_price_cents: 10_000, account_id: account('4320').id }] }],
  }).applications[0].deposits[0];
  assert.throws(() => deposits.receiveDeposit(db, plain.id, { account_id: bank.id, amount_cents: 10_000 }), /taken in full/);
  assert.throws(() => deposits.receiveDeposit(db, deposit.id, { account_id: bank.id, amount_cents: 20_000 }), /Only 170.00/);
});

test('a set off typed today for an earlier day and voided today: both sides void today, 1050 stays at zero every day', () => {
  const { invoiceId } = owingCustomer();
  const earlier = require('../server/util').addDays(day, -3);
  db.prepare('UPDATE invoices SET issue_date = ? WHERE id = ?').run(earlier, invoiceId);
  const bill = bills.createBill(db, {
    vendor_id: travelId, bill_date: earlier, due_date: earlier, status: 'received',
    items: [{ description: 'Air ticket', quantity: 1, unit_price_cents: 103_000, account_id: account('5000').id }],
  });
  const { supplier_payment: spay, receipt } = createSetOff(db, {
    customer_id: customerId, vendor_id: travelId, date: earlier, amount_cents: 103_000,
    invoices: [{ invoice_id: invoiceId, amount_cents: 103_000 }], bills: [{ bill_id: bill.id, amount_cents: 103_000 }],
  });
  advances.voidAdvance(db, receipt.id, { remarks: 'wrong supplier' });
  const voidDates = db.prepare(`
    SELECT DISTINCT j.entry_date FROM journal_entries j WHERE j.id IN (
      (SELECT void_entry_id FROM customer_advances WHERE id = ?), (SELECT void_entry_id FROM supplier_payments WHERE id = ?))
  `).all(receipt.id, spay.id).map((row) => row.entry_date);
  assert.deepEqual(voidDates, [day], 'both voids on the same day');
  const clearingOn = (date) => db.prepare(`
    SELECT COALESCE(SUM(l.debit_cents - l.credit_cents), 0) AS n FROM journal_lines l
    JOIN journal_entries j ON j.id = l.entry_id JOIN accounts a ON a.id = l.account_id WHERE a.code = '1050' AND j.entry_date <= ?
  `).get(date).n;
  assert.equal(clearingOn(earlier), 0);
  assert.equal(clearingOn(day), 0);
});

test('a card payment to a supplier needs the order number or website', () => {
  const bill = bills.createBill(db, {
    vendor_id: travelId, bill_date: day, due_date: day, status: 'received',
    items: [{ description: 'Online ticket', quantity: 1, unit_price_cents: 6_762, account_id: account('5000').id }],
  });
  const card = { amount_cents: 6_762, payment_date: day, method: 'Credit card', payment_account_id: account('1010').id };
  assert.throws(() => bills.recordBillPayment(db, bill.id, card), /order number or website/);
  assert.throws(() => supplierPayments.paySupplier(db, { ...card, vendor_id: travelId, allocations: [{ bill_id: bill.id, amount_cents: 6_762 }] }), /order number or website/);
  bills.recordBillPayment(db, bill.id, { ...card, reference: 'Emirates · order 4H7K2P' });
  assert.equal(db.prepare('SELECT reference FROM bill_payments WHERE bill_id = ?').get(bill.id).reference, 'Emirates · order 4H7K2P');
});

test('a quick expense paid by card needs the order number too', () => {
  const card = {
    expense_date: day, amount_cents: 4_500, description: 'Printer paper online', method: 'Credit card',
    account_id: db.prepare("SELECT id FROM accounts WHERE type = 'expense' AND is_active = 1 LIMIT 1").get().id,
    payment_account_id: account('1010').id,
  };
  assert.throws(() => bills.createQuickExpense(db, card), /order number or website/);
  assert.equal(bills.createQuickExpense(db, { ...card, reference: 'Amazon · order 407-1' }).payments[0].reference, 'Amazon · order 407-1');
});
