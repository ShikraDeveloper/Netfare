'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, after } = require('node:test');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledgerly-fixed-assets-test-'));
process.env.LEDGERLY_DATA_DIR = tempDir;

const db = require('../server/db');
const bills = require('../server/services/bills');
const assets = require('../server/services/fixed-assets');
const plans = require('../server/services/bill-plans');
const corrections = require('../server/services/corrections');
const reconciliation = require('../server/services/reconciliation');

after(() => {
  try { db.close(); } catch { /* ignore */ }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

const account = (code) => db.prepare('SELECT * FROM accounts WHERE code = ?').get(code);
const balance = (code) => db.prepare(`
  SELECT COALESCE(SUM(l.debit_cents - l.credit_cents), 0) AS total
  FROM journal_lines l JOIN accounts a ON a.id = l.account_id WHERE a.code = ?
`).get(code).total;
const vendorId = Number(db.prepare("INSERT INTO vendors (name) VALUES ('Tamara')").run().lastInsertRowid);

// Money in the bank so payments go through.
db.prepare("INSERT INTO journal_entries (entry_date, memo, source_type) VALUES ('2026-01-01', 'Opening', 'opening_balance')").run();
const openingId = db.prepare('SELECT MAX(id) AS id FROM journal_entries').get().id;
db.prepare('INSERT INTO journal_lines (entry_id, account_id, debit_cents, credit_cents) VALUES (?, ?, 10000000, 0), (?, ?, 0, 10000000)')
  .run(openingId, account('1010').id, openingId, account('3900').id);

// A phone bought in a past month, so its depreciation months have ended.
const phone = (extra = {}) => bills.createBill(db, {
  vendor_id: vendorId,
  bill_date: '2026-02-10',
  items: [{ description: 'Mobile phone', unit_price_cents: 118_249, account_id: account('1500').id, asset_life_months: 36, asset_holder: 'Ali', asset_serial: 'IMEI-1' }],
  ...extra,
});

test('an equipment line with a life becomes a fixed asset that ends at exactly zero', () => {
  const bill = phone();
  assert.equal(bill.assets.length, 1);
  const asset = assets.getAsset(db, bill.assets[0].id);
  assert.match(asset.number, /^FA-2026-\d{4}$/);
  assert.equal(asset.holder, 'Ali');
  assert.equal(asset.upcoming.length, 36);
  assert.equal(asset.upcoming.at(-1).book_value_cents, 0);
  assert.equal(asset.upcoming.reduce((sum, row) => sum + row.amount_cents, 0), 118_249);

  const first = assets.runDepreciation(db, '2026-04-30');
  assert.equal(first.posted.find((row) => row.id === asset.id).months, 3, 'Feb, Mar, Apr');
  assert.deepEqual(assets.runDepreciation(db, '2026-04-30').posted, [], 'a second run posts nothing');
  assert.equal(balance('6800'), 3 * Math.round(118_249 / 36));
  assert.equal(balance('1590'), -balance('6800'));

  // Running far past the end posts the rest, and book value is zero.
  assets.runDepreciation(db, '2030-01-01');
  const done = assets.getAsset(db, asset.id);
  assert.equal(done.months_posted, 36);
  assert.equal(done.book_value_cents, 0);
  assert.equal(done.status_display, 'fully_depreciated');
  assert.throws(() => assets.updateAsset(db, asset.id, { life_months: 48 }), /fully depreciated/, 'no zero months added');
  assert.equal(assets.updateAsset(db, asset.id, { serial: 'NEW', life_months: 36 }).serial, 'NEW', 'other fields still change');
  assert.equal(reconciliation.reconciliationSummary(db).all_matched, true);
  bills.voidBill(db, bill.id, { reason: 'test cleanup' });
});

test('changing the life spreads what is left; it cannot go below the months posted', () => {
  const bill = phone();
  const id = bill.assets[0].id;
  assets.runDepreciation(db, '2026-03-31');
  assert.throws(() => assets.updateAsset(db, id, { life_months: 1 }), /must be longer/);
  assert.throws(() => assets.updateAsset(db, id, { life_months: 2 }), /must be longer/, 'equal to the months posted would leave value stuck');
  const changed = assets.updateAsset(db, id, { life_months: 12, holder: 'Sara' });
  assert.equal(changed.upcoming.length, 10);
  assert.equal(changed.upcoming.at(-1).book_value_cents, 0);
  assert.equal(changed.holder, 'Sara');
  assert.ok(changed.history.some((row) => /With: Ali → Sara/.test(row.remarks)));
  bills.voidBill(db, bill.id, { reason: 'test cleanup' });
});

test('a sale above book value is a gain; a broken one writes the rest off', () => {
  const sold = phone();
  assets.runDepreciation(db, '2026-03-31');
  const gainBefore = balance('4200');
  const soldAsset = assets.disposeAsset(db, sold.assets[0].id, {
    date: '2026-04-05', amount_cents: 115_000, account_id: account('1010').id, notes: 'Sold to staff',
  });
  const posted = soldAsset.depreciated_cents;
  assert.equal(soldAsset.status, 'disposed');
  assert.equal(soldAsset.book_value_cents, 0, 'off the books');
  assert.equal(balance('4200') - gainBefore, -(115_000 - (118_249 - posted)), 'gain is a credit to 4200');
  assert.deepEqual(assets.runDepreciation(db, '2027-01-01').posted.filter((row) => row.id === soldAsset.id), [], 'no more depreciation');

  const broken = phone();
  const expenseBefore = balance('6800');
  assert.throws(() => assets.disposeAsset(db, broken.assets[0].id, { date: '2026-02-15' }), /Reason/);
  assets.disposeAsset(db, broken.assets[0].id, { date: '2026-02-15', notes: 'Screen broke' });
  assert.equal(balance('6800') - expenseBefore, 118_249, 'whole cost written off');
  assert.equal(reconciliation.reconciliationSummary(db).all_matched, true);

  // Voiding the bills takes it all back.
  bills.voidBill(db, sold.id, { reason: 'test cleanup' });
  bills.voidBill(db, broken.id, { reason: 'test cleanup' });
});

test('voiding the bill reverses its depreciation, and the bill cannot be corrected', () => {
  const before = { expense: balance('6800'), accumulated: balance('1590'), equipment: balance('1500') };
  const bill = phone();
  assets.runDepreciation(db, '2026-06-30');
  assert.throws(() => corrections.correctDocument(db, 'bill', bill.id, { reason: 'fix' }), /Void it and enter it again/);
  bills.voidBill(db, bill.id, { reason: 'wrong amount' });
  assert.equal(assets.getAsset(db, bill.assets[0].id).status, 'void');
  assert.deepEqual({ expense: balance('6800'), accumulated: balance('1590'), equipment: balance('1500') }, before);
  assert.deepEqual(assets.runDepreciation(db, '2027-01-01').posted.filter((row) => row.id === bill.assets[0].id), []);
});

const sixParts = (start = '2026-02-10') => Array.from({ length: 6 }, (_, index) => ({
  due_date: `2026-0${Number(start.slice(5, 7)) + index}-10`,
  amount_cents: index === 5 ? 118_249 - 5 * 19_708 : 19_708,
}));

test('a payment plan must add up to the bill and pays itself on each date, once', () => {
  assert.throws(() => phone({ plan: { installments: sixParts().slice(0, 5) } }), /add up to/);
  assert.throws(() => phone({ plan: { installments: sixParts(), auto: true } }), /cash or bank account/);
  assert.throws(() => phone({ status: 'draft', plan: { installments: sixParts() } }), /not a draft/);
  const bill = phone({ plan: { installments: sixParts(), auto: true, payment_account_id: account('1010').id, method: 'Credit card', reference: 'Tamara order 77' } });
  assert.equal(bill.plan.length, 6);
  assert.ok(bill.plan.every((part) => part.state === 'waiting'));
  const lateFrom = () => db.prepare(`SELECT ${plans.billDueSql('b')} AS d FROM bills b WHERE b.id = ?`).get(bill.id).d;
  assert.equal(lateFrom(), '2026-02-10', 'late from the first part');

  const run = plans.runInstallments(db, '2026-04-10');
  assert.equal(run.paid.length, 3);
  assert.deepEqual(plans.runInstallments(db, '2026-04-10').paid, [], 'a second run pays nothing');
  let fresh = bills.getBill(db, bill.id);
  assert.equal(fresh.amount_paid_cents, 3 * 19_708);
  assert.deepEqual(fresh.plan.map((part) => part.state), ['paid', 'paid', 'paid', 'waiting', 'waiting', 'waiting']);
  assert.match(fresh.payments[0].reference, /installment 1 of 6/);
  assert.equal(lateFrom(), '2026-05-10', 'three parts paid: late from part 4');
  const pastAging = require('../server/services/reports/aging').apAging(db, '2026-04-15');
  const row = pastAging.rows.flatMap((party) => party.invoices).find((doc) => doc.id === bill.id);
  assert.equal(row.due_date, '2026-05-10', 'aging on a past date: late from the first part not paid by then');

  // Paid early by hand: the auto run only marks that part done.
  bills.recordBillPayment(db, bill.id, { amount_cents: 19_708 + 5_000, payment_date: '2026-04-20', payment_account_id: account('1010').id, method: 'Bank transfer' });
  fresh = bills.getBill(db, bill.id);
  assert.deepEqual(fresh.plan.map((part) => part.state), ['paid', 'paid', 'paid', 'paid', 'part', 'waiting']);
  assert.equal(lateFrom(), '2026-06-10', 'part 5 only part paid');
  const toPay = (today) => {
    const item = require('../server/services/reports/pending').pendingList(db, null, { today })
      .groups.find((group) => group.key === 'pay').items.find((row) => row.href === `#/bills/${bill.id}`);
    assert.ok(item, 'the plan bill is not in the first 5 of To pay suppliers: fewer open bills in earlier tests');
    return item;
  };
  assert.equal(toPay('2026-06-01').cents, 19_708 - 5_000, 'To pay asks for what is left of the next part');
  assert.match(toPay('2026-06-01').sub, /installment 5 of 6/);
  assert.equal(toPay('2026-07-15').cents, 19_708 - 5_000 + 118_249 - 5 * 19_708, 'parts 5 and 6 both late');
  assert.match(toPay('2026-07-15').sub, /installment 5, 6 of 6/);
  assert.equal(require('../server/accounting').billDisplayStatus({ ...fresh, late_from: lateFrom() }, '2026-06-01'), 'partial', 'not late before part 5');
  plans.runInstallments(db, '2026-05-10');
  fresh = bills.getBill(db, bill.id);
  assert.equal(fresh.amount_paid_cents, 4 * 19_708 + 5_000, 'nothing more paid for part 4');
  plans.runInstallments(db, '2026-07-31');
  fresh = bills.getBill(db, bill.id);
  assert.equal(fresh.amount_paid_cents, 118_249);
  assert.ok(fresh.plan.every((part) => part.state === 'paid'));
  assert.equal(reconciliation.reconciliationSummary(db).all_matched, true);
});

test('a voided installment is not paid again with a later one', () => {
  const bill = phone({ plan: { installments: sixParts(), auto: true, payment_account_id: account('1010').id, method: 'Bank debit' } });
  plans.runInstallments(db, '2026-03-10');
  const second = bills.getBill(db, bill.id).payments.find((p) => /installment 2 of 6/.test(p.reference));
  bills.deleteBillPayment(db, second.id, { reason: 'charged twice by mistake' });
  plans.runInstallments(db, '2026-04-10');
  const fresh = bills.getBill(db, bill.id);
  const third = fresh.payments.find((p) => /installment 3 of 6/.test(p.reference));
  assert.equal(third.amount_cents, 19_708, 'only part 3, not parts 2 and 3');
  bills.voidBill(db, bill.id, { reason: 'test cleanup' });
});

test('an installment that cannot be recorded shows on the ledger checks', () => {
  const bill = phone({ plan: { installments: sixParts(), auto: true, payment_account_id: account('1010').id, method: 'Bank debit' } });
  db.prepare("UPDATE settings SET books_closed_through = '2026-02-28' WHERE id = 1").run();
  const run = plans.runInstallments(db, '2026-02-20');
  assert.equal(run.errors.length, 1);
  const check = () => reconciliation.reconciliationSummary(db).checks.find((row) => row.key === 'installments');
  assert.equal(check().matched, false);
  assert.equal(check().documents_cents, 19_708);
  db.prepare("UPDATE settings SET books_closed_through = '' WHERE id = 1").run();
  plans.runInstallments(db, '2026-02-20');
  assert.equal(check().matched, true, 'clears once it is recorded');
  bills.voidBill(db, bill.id, { reason: 'test cleanup' });
});

test('a plan\'s waiting parts can get new dates; paid ones keep theirs', () => {
  const bill = phone({ plan: { installments: sixParts(), auto: true, payment_account_id: account('1010').id, method: 'Bank debit' } });
  plans.runInstallments(db, '2026-03-10');
  const dates = () => bills.getBill(db, bill.id).plan.map((part) => part.due_date);
  const moved = ['2026-02-10', '2026-03-10', '2026-04-01', '2026-05-01', '2026-06-01', '2026-07-01'];
  assert.throws(() => plans.changeDates(db, bill.id, { due_dates: ['2026-02-11', ...moved.slice(1)] }), /Installment 1 is paid/);
  assert.throws(() => plans.changeDates(db, bill.id, { due_dates: [...moved.slice(0, 3), '2026-03-01', ...moved.slice(4)] }), /Installment 4 is before/);
  assert.throws(() => plans.changeDates(db, bill.id, { due_dates: moved.slice(1) }), /every installment/);
  db.prepare("UPDATE settings SET books_closed_through = '2026-04-15' WHERE id = 1").run();
  assert.throws(() => plans.changeDates(db, bill.id, { due_dates: moved }), /books are closed through 2026-04-15/);
  db.prepare("UPDATE settings SET books_closed_through = '' WHERE id = 1").run();
  plans.changeDates(db, bill.id, { due_dates: moved });
  assert.deepEqual(dates(), moved);
  assert.match(db.prepare("SELECT remarks FROM audit_logs WHERE entity_type = 'bill' AND entity_id = ? ORDER BY id DESC").get(bill.id).remarks, /3: 2026-04-10 → 2026-04-01/);
  // The auto run now pays part 3 on its new date.
  plans.runInstallments(db, '2026-04-01');
  assert.equal(bills.getBill(db, bill.id).payments.at(-1).payment_date, '2026-04-01');
});

test('the supplier statement does not age a plan bill before its next part', () => {
  const { todayISO, addDays } = require('../server/util');
  const today = todayISO();
  const shop = Number(db.prepare("INSERT INTO vendors (name) VALUES ('Bag shop')").run().lastInsertRowid);
  const bill = bills.createBill(db, {
    vendor_id: shop, bill_date: addDays(today, -40), due_date: addDays(today, -40),
    items: [{ description: 'Laptop bag', unit_price_cents: 20_000, account_id: account('6000').id }],
    plan: { installments: [{ due_date: addDays(today, 10), amount_cents: 10_000 }, { due_date: addDays(today, 40), amount_cents: 10_000 }] },
  });
  const ageing = require('../server/services/statements').vendorStatement(db, shop, { from: addDays(today, -60), to: today }).ageing;
  assert.equal(ageing.current, bill.total_cents);
  assert.equal(ageing.days_60, 0);

  // Pay supplier fills the bill really due first, not the plan bill dated earlier.
  const other = bills.createBill(db, { vendor_id: shop, bill_date: addDays(today, -20), due_date: addDays(today, -5),
    items: [{ description: 'Rent', unit_price_cents: 5_000, account_id: account('6000').id }] });
  require('../server/services/supplier-payments').paySupplier(db, { vendor_id: shop, amount_cents: 5_000, payment_account_id: account('1010').id });
  assert.equal(bills.getBill(db, other.id).amount_paid_cents, 5_000);
  assert.equal(bills.getBill(db, bill.id).amount_paid_cents, 0);
});
