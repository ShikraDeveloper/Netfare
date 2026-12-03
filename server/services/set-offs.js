'use strict';

// A set off: a customer who is also a supplier (Mohsan Ashraf is Al Toyor
// Travel). What they owe us (invoices, deposits already with the supplier)
// and what we owe them (bills) cancel out for the same amount, with no cash
// or bank. It is a supplier payment out of 1050 Set-off Clearing and a
// customer receipt into it, made together, so bills, invoices, deposits and
// both statements work as for any payment, and 1050 ends at zero. Voiding
// either side voids both (supplier-payments.js, advances.js).

const { bad, cents, dateISO, todayISO, notFuture } = require('../util');
const { systemAccount, SYSTEM_CODES } = require('../accounting');
const { paySupplier, getSupplierPayment } = require('./supplier-payments');
const { receivePayment } = require('./advances');
const visaDeposits = require('./visa-deposits');

function createSetOff(db, payload = {}) {
  return db.transaction(() => {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(payload.customer_id));
    if (!customer) throw bad('Choose a customer');
    const vendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(Number(payload.vendor_id));
    if (!vendor) throw bad('Choose a supplier');
    const date = notFuture(dateISO(payload.date || todayISO(), 'Date'), 'Date');
    const amount = cents(payload.amount_cents, 'Amount to set off', { min: 1 });
    const invoices = Array.isArray(payload.invoices) ? payload.invoices : [];
    const bills = Array.isArray(payload.bills) ? payload.bills : [];
    const deposits = visaDeposits.depositParts(db, payload.deposits);
    const theirs = invoices.reduce((sum, row) => sum + (Number(row.amount_cents) || 0), 0)
      + deposits.reduce((sum, part) => sum + part.amount_cents, 0);
    if (theirs !== amount) throw bad(`What ${customer.name} owes adds up to ${(theirs / 100).toFixed(2)}, not ${(amount / 100).toFixed(2)}`);
    const clearing = systemAccount(db, SYSTEM_CODES.SET_OFF, 'Set-off Clearing');
    // Books that already used code 1050 for their own account keep it untouched.
    if (!clearing.is_system || clearing.is_cash) throw bad(`Account ${clearing.code} · ${clearing.name} is your own account, not Set-off Clearing. Give it another code first.`);

    const payment = paySupplier(db, {
      vendor_id: vendor.id, payment_date: date, amount_cents: amount, payment_account_id: clearing.id,
      method: `Set off · ${customer.name}`, allocations: bills,
    }, { setOff: true });
    const receipt = receivePayment(db, {
      customer_id: customer.id, receipt_date: date, amount_cents: amount, deposit_account_id: clearing.id,
      method: `Set off · ${vendor.name}`, reference: payment.number, allocations: invoices, deposits: deposits.map((part) => ({ deposit_id: part.deposit.id, amount_cents: part.amount_cents })),
    }, { setOff: true });
    if (receipt.id) {
      db.prepare('UPDATE supplier_payments SET reference = ?, set_off_advance_id = ? WHERE id = ?').run(receipt.number, receipt.id, payment.id);
    }
    return { supplier_payment: getSupplierPayment(db, payment.id), receipt };
  })();
}

module.exports = { createSetOff };
