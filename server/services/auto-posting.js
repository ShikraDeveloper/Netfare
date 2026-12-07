'use strict';

const { runDepreciation } = require('./fixed-assets');
const { runInstallments } = require('./bill-plans');

// What posts itself by date: monthly depreciation and auto installments.
// Always the server's date, never one sent by a client.
function runAutoPosting(db) {
  return { depreciation: runDepreciation(db), installments: runInstallments(db) };
}

// On start, then every 6 hours, so a month end or an installment date is
// picked up while the app stays open.
function startAutoPosting(db) {
  const run = () => {
    try {
      const result = runAutoPosting(db);
      for (const failed of [...result.depreciation.errors, ...result.installments.errors]) console.error('Auto posting:', failed);
    } catch (error) {
      console.error('Auto posting failed:', error.message);
    }
  };
  run();
  setInterval(run, 6 * 60 * 60 * 1000).unref();
}

module.exports = { runAutoPosting, startAutoPosting };
