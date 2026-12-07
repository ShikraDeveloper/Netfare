'use strict';

const router = require('express').Router();
const db = require('../db');
const corrections = require('../services/corrections');
const service = require('../services/bills');

router.get('/', (req, res) => {
  res.json(service.listBills(db, req.query));
});

router.post('/', (req, res) => {
  const bill = service.createBill(db, req.body || {});
  // An installment or depreciation month already due posts now, not at the next run.
  if (bill.plan.length || bill.assets.length) {
    require('../services/auto-posting').runAutoPosting(db);
    return res.status(201).json(service.getBill(db, bill.id));
  }
  res.status(201).json(bill);
});

router.post('/quick-expense', (req, res) => {
  res.status(201).json(service.createQuickExpense(db, req.body || {}));
});

// Pay supplier: one payment for several bills. Void is admin only (permissions.js).
const supplierPayments = require('../services/supplier-payments');
router.post('/supplier-payments', (req, res) => {
  res.status(201).json(supplierPayments.paySupplier(db, req.body || {}));
});
router.get('/supplier-payments/:id', (req, res) => {
  res.json(supplierPayments.getSupplierPayment(db, Number(req.params.id)));
});
router.post('/supplier-payments/:id/void', (req, res) => {
  res.json(supplierPayments.voidSupplierPayment(db, Number(req.params.id), req.body || {}));
});

router.get('/:id', (req, res) => {
  res.json(service.getBill(db, Number(req.params.id)));
});

router.put('/:id', (req, res) => {
  res.json(service.updateBill(db, Number(req.params.id), req.body || {}));
});

// New dates for a plan's waiting parts; a part now due is paid at once.
router.put('/:id/plan', (req, res) => {
  require('../services/bill-plans').changeDates(db, Number(req.params.id), req.body || {});
  require('../services/auto-posting').runAutoPosting(db);
  res.json(service.getBill(db, Number(req.params.id)));
});

router.post('/:id/supplier-ref', (req, res) => {
  res.json(service.setSupplierRef(db, Number(req.params.id), req.body || {}));
});

router.delete('/:id', (req, res) => {
  res.json(service.deleteBill(db, Number(req.params.id)));
});

router.post('/:id/finalize', (req, res) => {
  const bill = service.finalizeBill(db, Number(req.params.id));
  if (!bill.assets.length) return res.json(bill);
  // Its equipment may have months already ended: post them now.
  require('../services/auto-posting').runAutoPosting(db);
  res.json(service.getBill(db, bill.id));
});

// Admin only (permissions.js): reverse and re-post with corrected lines.
router.post('/:id/correct', (req, res) => {
  res.json(corrections.correctDocument(db, 'bill', Number(req.params.id), req.body || {}));
});

router.post('/:id/void', (req, res) => {
  res.json(service.voidBill(db, Number(req.params.id), req.body || {}));
});

router.post('/:id/payments', (req, res) => {
  res.status(201).json(service.recordBillPayment(db, Number(req.params.id), req.body || {}));
});

// Admin only (permissions.js): void and re-post with corrected values.
router.post('/payments/:paymentId/correct', (req, res) => {
  res.json(corrections.correct(db, 'bill_payment', Number(req.params.paymentId), req.body || {}));
});

router.delete('/payments/:paymentId', (req, res) => {
  res.json(service.deleteBillPayment(db, Number(req.params.paymentId), req.body || {}));
});

module.exports = router;
