'use strict';

const { bad, notFound, optionalStr, cents, dateISO, todayISO } = require('../util');
const { isCashAccount, assertOpenDate } = require('../accounting');

// A bill paid in parts (Tamara and the like). The parts only say what is due
// when: a part counts as paid while the bill's payments (and credits) cover
// it in order, whoever recorded them. An auto part is recorded on its date
// from the account given, once; voiding that payment leaves it waiting, and
// it is then paid by hand.

function savePlan(db, bill, plan) {
  if (!plan) return;
  const parts = Array.isArray(plan.installments) ? plan.installments : [];
  if (parts.length < 2) throw bad('A payment plan needs at least two installments');
  if (parts.length > 120) throw bad('A payment plan can have at most 120 installments');
  const auto = Boolean(plan.auto);
  let account = null;
  if (auto) {
    account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(Number(plan.payment_account_id));
    if (!isCashAccount(account)) throw bad('Choose the cash or bank account the installments are paid from');
  }
  const method = optionalStr(plan.method, 'Payment method', 100) || 'Bank transfer';
  const reference = optionalStr(plan.reference, 'Reference', 200);
  if (auto && method === 'Credit card' && !reference) throw bad('Enter the order number or website for card installments');
  let total = 0;
  let previous = '';
  const rows = parts.map((part, index) => {
    const label = `Installment ${index + 1}`;
    const due = dateISO(part.due_date, `${label} date`);
    if (due < bill.bill_date) throw bad(`${label} cannot be before the bill date`);
    if (due < previous) throw bad(`${label} is before the one above it`);
    previous = due;
    const amount = cents(part.amount_cents, `${label} amount`, { min: 1 });
    total += amount;
    return { due, amount };
  });
  if (total !== bill.total_cents) {
    throw bad(`The installments add up to ${(total / 100).toFixed(2)}, not the bill total ${(bill.total_cents / 100).toFixed(2)}`);
  }
  const insert = db.prepare(`
    INSERT INTO bill_installments (bill_id, seq, due_date, amount_cents, auto, payment_account_id, method, reference)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  rows.forEach((row, index) => insert.run(bill.id, index + 1, row.due, row.amount, auto ? 1 : 0, account?.id ?? null, method, reference));
}

// When a bill is late from (SQL, `b` is the bill): with a plan, the date of the
// first part its payments and credits do not cover yet; else its due date.
const billDueSql = (b) => `COALESCE((SELECT MIN(i.due_date) FROM bill_installments i WHERE i.bill_id = ${b}.id
  AND (SELECT SUM(j.amount_cents) FROM bill_installments j WHERE j.bill_id = i.bill_id AND j.seq <= i.seq)
    > ${b}.amount_paid_cents + ${b}.credit_applied_cents), ${b}.due_date)`;

// The plan with each part's state: paid, part paid or waiting.
function planFor(db, bill) {
  const parts = db.prepare('SELECT * FROM bill_installments WHERE bill_id = ? ORDER BY seq').all(bill.id);
  let covered = bill.amount_paid_cents + bill.credit_applied_cents;
  return parts.map((part) => {
    const paid = Math.min(part.amount_cents, Math.max(0, covered));
    covered -= part.amount_cents;
    const state = paid >= part.amount_cents ? 'paid' : (paid > 0 ? 'part' : 'waiting');
    return { ...part, paid_cents: paid, state };
  });
}

// New dates for the parts still waiting; a part paid (even in part) or
// already recorded by the auto run keeps its date. Amounts do not change.
function changeDates(db, billId, payload = {}) {
  return db.transaction(() => {
    const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(billId);
    if (!bill) throw notFound('Bill not found');
    if (bill.status !== 'received') throw bad('Only a received bill can change its plan');
    const parts = planFor(db, bill);
    if (!parts.length) throw bad('This bill has no payment plan');
    const dates = Array.isArray(payload.due_dates) ? payload.due_dates : [];
    if (dates.length !== parts.length) throw bad('Give a date for every installment');
    const update = db.prepare("UPDATE bill_installments SET due_date = ?, last_error = '' WHERE id = ?");
    const changed = [];
    let previous = bill.bill_date;
    parts.forEach((part, index) => {
      const label = `Installment ${part.seq}`;
      const locked = part.state !== 'waiting' || part.auto_done;
      const due = locked ? part.due_date : dateISO(dates[index], `${label} date`);
      if (locked && dates[index] && dates[index] !== part.due_date) throw bad(part.state === 'waiting' ? `${label} was recorded by the auto run; pay it by hand` : `${label} is paid; its date cannot change`);
      if (due < bill.bill_date) throw bad(`${label} cannot be before the bill date`);
      if (due < previous) throw bad(`${label} is before the one above it`);
      previous = due;
      if (due !== part.due_date) {
        // The auto run records it on that date, so the date must be open.
        if (part.auto) assertOpenDate(db, due);
        update.run(due, part.id);
        changed.push(`${part.seq}: ${part.due_date} → ${due}`);
      }
    });
    if (changed.length) {
      require('./audit').record(db, {
        entity_type: 'bill', entity_id: bill.id, entity_number: bill.number, action: 'update',
        remarks: `Installment dates changed (${changed.join(', ')})`,
      });
    }
  })();
}

const billHasPlan = (db, billId) => Boolean(db.prepare('SELECT 1 FROM bill_installments WHERE bill_id = ?').get(billId));

// Records each auto part whose date has come, on its own date. A part
// already covered by a payment made by hand is just marked done.
function runInstallments(db, today = todayISO()) {
  const bills = require('./bills');
  const paid = [];
  const errors = [];
  const due = db.prepare(`
    SELECT i.* FROM bill_installments i JOIN bills b ON b.id = i.bill_id
    WHERE i.auto = 1 AND i.auto_done = 0 AND i.due_date <= ? AND b.status = 'received'
    ORDER BY i.due_date, i.bill_id, i.seq
  `).all(today);
  for (const part of due) {
    try {
      db.transaction(() => {
        const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(part.bill_id);
        const upTo = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total FROM bill_installments WHERE bill_id = ? AND seq <= ?')
          .get(part.bill_id, part.seq).total;
        const settled = bill.amount_paid_cents + bill.credit_applied_cents;
        // Never more than this part: a part whose payment was voided is not paid again here.
        const amount = Math.min(part.amount_cents, upTo - settled, bill.total_cents - settled);
        const count = db.prepare('SELECT COUNT(*) AS c FROM bill_installments WHERE bill_id = ?').get(part.bill_id).c;
        if (amount > 0) {
          bills.recordBillPayment(db, part.bill_id, {
            amount_cents: amount,
            payment_date: part.due_date,
            payment_account_id: part.payment_account_id,
            method: part.method,
            reference: [part.reference, `installment ${part.seq} of ${count}`].filter(Boolean).join(' · '),
          });
          paid.push({ bill_id: part.bill_id, number: bill.number, seq: part.seq, amount_cents: amount });
        }
        db.prepare("UPDATE bill_installments SET auto_done = 1, last_error = '' WHERE id = ?").run(part.id);
      })();
    } catch (error) {
      db.prepare('UPDATE bill_installments SET last_error = ? WHERE id = ?').run(String(error.message).slice(0, 300), part.id);
      errors.push({ bill_id: part.bill_id, seq: part.seq, error: error.message });
    }
  }
  return { paid, errors };
}

module.exports = { savePlan, planFor, changeDates, billHasPlan, runInstallments, billDueSql };
