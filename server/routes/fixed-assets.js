'use strict';

const router = require('express').Router();
const db = require('../db');
const service = require('../services/fixed-assets');

router.get('/', (req, res) => {
  res.json(service.listAssets(db, req.query));
});

// Posts what is due now (also done on start and every few hours).
router.post('/run', (req, res) => {
  res.json(require('../services/auto-posting').runAutoPosting(db));
});

router.get('/:id', (req, res) => {
  res.json(service.getAsset(db, Number(req.params.id)));
});

router.put('/:id', (req, res) => {
  res.json(service.updateAsset(db, Number(req.params.id), req.body || {}));
});

router.post('/:id/dispose', (req, res) => {
  res.json(service.disposeAsset(db, Number(req.params.id), req.body || {}));
});

module.exports = router;
