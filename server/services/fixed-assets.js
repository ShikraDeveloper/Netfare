'use strict';

const { bad, notFound, str, optionalStr, num, cents, dateISO, todayISO, notFuture } = require('../util');
const { systemAccount, isCashAccount, postEntry, reverseEntry, SYSTEM_CODES } = require('../accounting');
const { allocateNumber } = require('./numbering');
const audit = require('./audit');

// Equipment bought on a bill line (an account with subtype fixed_asset) that
// has a life is spread over that life, straight line: on the last day of
// each month Dr 6800 Depreciation Expense / Cr 1590 Accumulated Depreciation.
// Each month takes what is left divided by the months left, so the last month
// ends the book value at exactly zero, also after the life is changed.

const monthEnd = (month) => {
  const [year, mon] = month.split('-').map(Number);
  return new Date(Date.UTC(year, mon, 0)).toISOString().slice(0, 10);
};
const addMonths = (month, count) => {
  const [year, mon] = month.split('-').map(Number);
  return new Date(Date.UTC(year, mon - 1 + count, 1)).toISOString().slice(0, 7);
};

function assetRow(db, id) {
  return db.prepare('SELECT * FROM fixed_assets WHERE id = ?').get(Number(id));
}

function postedOf(db, assetId) {
  return db.prepare(`
    SELECT COUNT(*) AS count, COALESCE(SUM(amount_cents), 0) AS total, MAX(month) AS last_month
    FROM fixed_asset_depreciation WHERE asset_id = ?
  `).get(assetId);
}

const nextAmount = (asset, posted) => {
  const months = asset.life_months - posted.count;
  return months > 0 ? Math.round((asset.cost_cents - posted.total) / months) : 0;
};

// The months still to come, as they would post today.
function upcoming(asset, posted) {
  if (asset.status !== 'in_use') return [];
  const rows = [];
  const state = { count: posted.count, total: posted.total };
  while (state.count < asset.life_months) {
    const amount = nextAmount(asset, state);
    const month = addMonths(asset.start_month, state.count);
    state.count += 1;
    state.total += amount;
    rows.push({ month, date: monthEnd(month), amount_cents: amount, book_value_cents: asset.cost_cents - state.total });
  }
  return rows;
}

function serialize(db, asset) {
  const posted = postedOf(db, asset.id);
  const bill = db.prepare(`
    SELECT b.number, b.bill_date, v.name AS vendor_name FROM bills b JOIN vendors v ON v.id = b.vendor_id WHERE b.id = ?
  `).get(asset.bill_id) || {};
  const fully = posted.count >= asset.life_months;
  return {
    ...asset,
    bill_number: bill.number,
    bill_date: bill.bill_date,
    vendor_name: bill.vendor_name,
    depreciated_cents: posted.total,
    months_posted: posted.count,
    // Sold, broken or voided: nothing of it is left on the books.
    book_value_cents: asset.status === 'in_use' ? asset.cost_cents - posted.total : 0,
    end_month: addMonths(asset.start_month, asset.life_months - 1),
    status_display: asset.status === 'in_use' && fully ? 'fully_depreciated' : asset.status,
  };
}

function listAssets(db, { status } = {}) {
  const rows = db.prepare("SELECT * FROM fixed_assets WHERE status <> 'void' ORDER BY id DESC").all()
    .map((asset) => serialize(db, asset));
  return status ? rows.filter((row) => row.status_display === status) : rows;
}

function getAsset(db, id) {
  const asset = assetRow(db, id);
  if (!asset) throw notFound('Fixed asset not found');
  const row = serialize(db, asset);
  row.depreciation = db.prepare(`
    SELECT d.month, d.amount_cents, d.journal_entry_id FROM fixed_asset_depreciation d WHERE d.asset_id = ? ORDER BY d.month
  `).all(asset.id);
  row.upcoming = upcoming(asset, postedOf(db, asset.id));
  row.history = db.prepare(`
    SELECT action, remarks, user_name, created_at FROM audit_logs WHERE entity_type = 'fixed_asset' AND entity_id = ? ORDER BY id
  `).all(asset.id);
  return row;
}

// Called when a bill is posted: one asset per equipment line with a life.
function createFromBill(db, billId) {
  const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(billId);
  const items = db.prepare(`
    SELECT bi.* FROM bill_items bi JOIN accounts a ON a.id = bi.account_id
    WHERE bi.bill_id = ? AND a.subtype = 'fixed_asset' AND bi.asset_life_months > 0
    ORDER BY bi.sort_order, bi.id
  `).all(billId);
  for (const item of items) {
    const number = allocateNumber(db, 'fixed_asset', bill.bill_date);
    const info = db.prepare(`
      INSERT INTO fixed_assets (number, bill_id, bill_item_id, name, account_id, cost_cents, start_month, life_months, holder, serial)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(number, bill.id, item.id, item.description, item.account_id,
      item.amount_cents, bill.bill_date.slice(0, 7), item.asset_life_months, item.asset_holder, item.asset_serial);
    audit.record(db, {
      entity_type: 'fixed_asset',
      entity_id: Number(info.lastInsertRowid),
      entity_number: number,
      action: 'create',
      remarks: `From bill ${bill.number}${item.asset_holder ? ` · with ${item.asset_holder}` : ''}`,
      amount_cents: item.amount_cents,
    });
  }
}

// Posts every month that has ended by `today` for one asset.
function depreciate(db, asset, today) {
  const accumulated = systemAccount(db, SYSTEM_CODES.ACCUMULATED_DEPRECIATION, 'Accumulated Depreciation');
  const expense = systemAccount(db, SYSTEM_CODES.DEPRECIATION, 'Depreciation Expense');
  let posted = postedOf(db, asset.id);
  let count = 0;
  while (posted.count < asset.life_months) {
    const month = addMonths(asset.start_month, posted.count);
    const date = monthEnd(month);
    if (date > today) break;
    const amount = nextAmount(asset, posted);
    let entryId = null;
    if (amount > 0) {
      const memo = `Depreciation ${asset.number} — ${asset.name} · ${month}`;
      entryId = postEntry(db, {
        entry_date: date,
        memo,
        reference: asset.number,
        source_type: 'depreciation',
        source_id: asset.id,
        lines: [
          { account_id: expense.id, debit_cents: amount, credit_cents: 0, description: memo },
          { account_id: accumulated.id, debit_cents: 0, credit_cents: amount, description: memo },
        ],
      });
    }
    db.prepare('INSERT INTO fixed_asset_depreciation (asset_id, month, amount_cents, journal_entry_id) VALUES (?, ?, ?, ?)')
      .run(asset.id, month, amount, entryId);
    posted = postedOf(db, asset.id);
    count += 1;
  }
  return count;
}

// Every asset in use, each in its own transaction so one problem (books
// closed for that month) does not stop the others.
function runDepreciation(db, today = todayISO()) {
  const posted = [];
  const errors = [];
  for (const asset of db.prepare("SELECT * FROM fixed_assets WHERE status = 'in_use' ORDER BY id").all()) {
    try {
      const months = db.transaction(() => depreciate(db, asset, today))();
      if (months) posted.push({ id: asset.id, number: asset.number, months });
    } catch (error) {
      errors.push({ id: asset.id, number: asset.number, error: error.message });
    }
  }
  return { posted, errors };
}

function updateAsset(db, id, payload = {}) {
  return db.transaction(() => {
    const asset = assetRow(db, id);
    if (!asset) throw notFound('Fixed asset not found');
    if (asset.status !== 'in_use') throw bad('Only an asset in use can be changed');
    const changes = [];
    const values = { ...asset };
    if (payload.name !== undefined) values.name = str(payload.name, 'Name', { max: 300 });
    if (payload.holder !== undefined) values.holder = optionalStr(payload.holder, 'With', 120);
    if (payload.serial !== undefined) values.serial = optionalStr(payload.serial, 'Serial / IMEI', 120);
    if (payload.life_months !== undefined) values.life_months = Math.round(num(payload.life_months, 'Life (months)', { min: 1, max: 600 }));
    // The form always sends the life; check it only when it changes.
    if (values.life_months !== asset.life_months) {
      const done = postedOf(db, asset.id);
      if (done.total >= asset.cost_cents) throw bad('This asset is fully depreciated; its life cannot change');
      // What is left needs at least one month to post in.
      if (values.life_months <= done.count) throw bad(`${done.count} months are already depreciated; the life must be longer`);
    }
    for (const [field, label] of [['name', 'Name'], ['holder', 'With'], ['serial', 'Serial'], ['life_months', 'Life (months)']]) {
      if (values[field] !== asset[field]) changes.push(`${label}: ${asset[field] || '—'} → ${values[field] || '—'}`);
    }
    if (!changes.length) return getAsset(db, id);
    db.prepare('UPDATE fixed_assets SET name = ?, holder = ?, serial = ?, life_months = ? WHERE id = ?')
      .run(values.name, values.holder, values.serial, values.life_months, asset.id);
    audit.record(db, {
      entity_type: 'fixed_asset',
      entity_id: asset.id,
      entity_number: asset.number,
      action: 'update',
      remarks: changes.join(' · '),
    });
    return getAsset(db, id);
  })();
}

// Sold, broken or thrown away: the cost and its depreciation leave the books.
// What was not yet depreciated is written off to 6800; money received above
// the book value is a gain in 4200 Other Income.
function disposeAsset(db, id, payload = {}) {
  return db.transaction(() => {
    const asset = assetRow(db, id);
    if (!asset) throw notFound('Fixed asset not found');
    if (asset.status !== 'in_use') throw bad('This asset is not in use');
    const date = notFuture(dateISO(payload.date || todayISO(), 'Date'), 'Date');
    const bill = db.prepare('SELECT bill_date FROM bills WHERE id = ?').get(asset.bill_id);
    if (date < bill.bill_date) throw bad('The date cannot be before the bill date');
    const posted = postedOf(db, asset.id);
    if (posted.last_month && date < monthEnd(posted.last_month)) {
      throw bad(`Depreciation is already posted through ${monthEnd(posted.last_month)}. Use that date or later.`);
    }
    const received = cents(payload.amount_cents ?? 0, 'Amount received');
    const notes = str(payload.notes, 'Reason', { max: 500 });
    const lines = [];
    const memo = `${received ? 'Sold' : 'Written off'} ${asset.number} — ${asset.name}`;
    if (posted.total) {
      lines.push({ account_id: systemAccount(db, SYSTEM_CODES.ACCUMULATED_DEPRECIATION).id, debit_cents: posted.total, credit_cents: 0, description: memo });
    }
    if (received) {
      const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(Number(payload.account_id));
      if (!isCashAccount(account)) throw bad('Choose the cash or bank account the money went into');
      lines.push({ account_id: account.id, debit_cents: received, credit_cents: 0, description: memo });
    }
    const left = asset.cost_cents - posted.total - received;
    if (left > 0) lines.push({ account_id: systemAccount(db, SYSTEM_CODES.DEPRECIATION).id, debit_cents: left, credit_cents: 0, description: memo });
    if (left < 0) lines.push({ account_id: systemAccount(db, '4200', 'Other Income').id, debit_cents: 0, credit_cents: -left, description: memo });
    lines.push({ account_id: asset.account_id, debit_cents: 0, credit_cents: asset.cost_cents, description: memo });
    const entryId = postEntry(db, {
      entry_date: date, memo, reference: asset.number, source_type: 'fixed_asset', source_id: asset.id, lines,
    });
    db.prepare(`
      UPDATE fixed_assets SET status = 'disposed', disposed_date = ?, disposal_cents = ?, disposal_entry_id = ?, disposal_notes = ? WHERE id = ?
    `).run(date, received, entryId, notes, asset.id);
    audit.record(db, {
      entity_type: 'fixed_asset',
      entity_id: asset.id,
      entity_number: asset.number,
      action: 'dispose',
      remarks: `${memo} · ${notes}`,
      amount_cents: received,
    });
    return getAsset(db, id);
  })();
}

// The bill is voided: its assets go with it, depreciation and any sale
// reversed today. Runs inside the bill's void.
function voidForBill(db, billId, remarks) {
  for (const asset of db.prepare("SELECT * FROM fixed_assets WHERE bill_id = ? AND status <> 'void'").all(billId)) {
    const entries = db.prepare('SELECT journal_entry_id AS id FROM fixed_asset_depreciation WHERE asset_id = ? AND journal_entry_id IS NOT NULL').all(asset.id)
      .map((row) => row.id);
    if (asset.disposal_entry_id) entries.push(asset.disposal_entry_id);
    for (const entryId of entries) {
      reverseEntry(db, entryId, { entry_date: todayISO(), memo: `Void ${asset.number} with its bill`, source_type: 'void' });
    }
    db.prepare("UPDATE fixed_assets SET status = 'void' WHERE id = ?").run(asset.id);
    audit.record(db, { entity_type: 'fixed_asset', entity_id: asset.id, entity_number: asset.number, action: 'void', remarks });
  }
}

const billHasAssets = (db, billId) => Boolean(db.prepare("SELECT 1 FROM fixed_assets WHERE bill_id = ? AND status <> 'void'").get(billId));

module.exports = {
  listAssets,
  getAsset,
  createFromBill,
  runDepreciation,
  updateAsset,
  disposeAsset,
  voidForBill,
  billHasAssets,
};
