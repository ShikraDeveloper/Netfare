'use strict';

const { todayISO, monthRange, shiftMonth } = require('../../util');
const { invoiceDisplayStatus, billDisplayStatus } = require('../../accounting');
const portalService = require('../portals');
const { billDueSql } = require('../bill-plans');

function dashboard(db) {
  const today = todayISO();
  const { start, end } = monthRange(today);

  // Every money account (cash, banks, card money not yet in the bank), so the
  // Cash card can show what its total is made of.
  const cashAccounts = db.prepare(`
    SELECT a.id, a.code, a.name, COALESCE(SUM(l.debit_cents - l.credit_cents), 0) AS balance_cents
    FROM accounts a
    LEFT JOIN journal_lines l ON l.account_id = a.id
    WHERE a.is_cash = 1
    GROUP BY a.id
    HAVING a.is_active = 1 OR balance_cents <> 0
    ORDER BY a.code
  `).all();
  const sumBalances = (rows) => rows.reduce((sum, row) => sum + row.balance_cents, 0);
  const clearing = cashAccounts.find((account) => account.code === '1030');
  const cardWaiting = clearing?.balance_cents
    ? require('../card-settlements').getCardSettlements(db).items.map((item) => ({
      date: item.entry_date, customer: item.customer_name || '', reference: item.payment_number || item.reference || item.memo || '', amount_cents: item.amount_cents,
    }))
    : [];

  const ar = db.prepare(`
    SELECT COALESCE(SUM(total_cents - amount_paid_cents - credit_applied_cents), 0) AS total, COUNT(*) AS count
    FROM invoices WHERE status = 'sent' AND total_cents > amount_paid_cents + credit_applied_cents
  `).get();
  const ap = db.prepare(`
    SELECT COALESCE(SUM(total_cents - amount_paid_cents - credit_applied_cents), 0) AS total, COUNT(*) AS count
    FROM bills WHERE status = 'received' AND total_cents > amount_paid_cents + credit_applied_cents
  `).get();

  const overdueAr = db.prepare(`
    SELECT COALESCE(SUM(total_cents - amount_paid_cents - credit_applied_cents), 0) AS total, COUNT(*) AS count
    FROM invoices
    WHERE status = 'sent' AND total_cents > amount_paid_cents + credit_applied_cents AND due_date < ?
  `).get(today);
  const overdueAp = db.prepare(`
    SELECT COALESCE(SUM(total_cents - amount_paid_cents - credit_applied_cents), 0) AS total, COUNT(*) AS count
    FROM bills b WHERE status = 'received' AND total_cents > amount_paid_cents + credit_applied_cents AND ${billDueSql('b')} < ?
  `).get(today);

  const currentMonthStart = start;
  const chartMonths = [];
  for (let i = 5; i >= 0; i -= 1) {
    const monthStart = shiftMonth(currentMonthStart, -i);
    const month = monthStart.slice(0, 7);
    chartMonths.push({ month, start: monthStart, end: monthRange(monthStart).end, revenue_cents: 0, expense_cents: 0 });
  }
  const firstMonth = chartMonths[0].start;
  const trendRows = db.prepare(`
    SELECT substr(e.entry_date, 1, 7) AS month,
      COALESCE(SUM(CASE WHEN a.type = 'revenue' THEN l.credit_cents - l.debit_cents ELSE 0 END), 0) AS revenue_cents,
      COALESCE(SUM(CASE WHEN a.type = 'expense' THEN l.debit_cents - l.credit_cents ELSE 0 END), 0) AS expense_cents
    FROM journal_entries e
    JOIN journal_lines l ON l.entry_id = e.id
    JOIN accounts a ON a.id = l.account_id
    WHERE e.entry_date >= ? AND e.entry_date <= ? AND a.type IN ('revenue', 'expense')
    GROUP BY month
    ORDER BY month
  `).all(firstMonth, end);
  const trendMap = new Map(trendRows.map((row) => [row.month, row]));
  for (const item of chartMonths) {
    const found = trendMap.get(item.month);
    if (found) {
      item.revenue_cents = found.revenue_cents;
      item.expense_cents = found.expense_cents;
    }
  }

  const recentInvoices = db.prepare(`
    SELECT i.*, c.name AS customer_name
    FROM invoices i JOIN customers c ON c.id = i.customer_id
    ORDER BY i.issue_date DESC, i.id DESC LIMIT 5
  `).all().map((row) => ({
    ...row,
    status_display: invoiceDisplayStatus(row, today),
    balance_cents: Math.max(0, row.total_cents - row.amount_paid_cents - (row.credit_applied_cents || 0)),
  }));

  const recentBills = db.prepare(`
    SELECT b.*, v.name AS vendor_name, ${billDueSql('b')} AS late_from
    FROM bills b JOIN vendors v ON v.id = b.vendor_id
    ORDER BY b.bill_date DESC, b.id DESC LIMIT 5
  `).all().map((row) => ({
    ...row,
    status_display: billDisplayStatus(row, today),
    balance_cents: Math.max(0, row.total_cents - row.amount_paid_cents - (row.credit_applied_cents || 0)),
  }));

  // Only what the Recent card shows: no cost, so no profit per job.
  const recentBookings = db.prepare(`
    SELECT b.id, b.number, b.status, b.sale_total_cents, c.name AS customer_name
    FROM bookings b JOIN customers c ON c.id = b.customer_id
    ORDER BY b.booking_date DESC, b.id DESC LIMIT 5
  `).all();

  const recentVisas = db.prepare(`
    SELECT v.id, v.number, v.status, v.sale_total_cents, v.applicant_name, c.name AS customer_name
    FROM visa_applications v JOIN customers c ON c.id = v.customer_id
    ORDER BY v.application_date DESC, v.id DESC LIMIT 5
  `).all();

  const counts = {
    invoices: db.prepare('SELECT COUNT(*) AS c FROM invoices').get().c,
    bills: db.prepare('SELECT COUNT(*) AS c FROM bills').get().c,
    bookings: db.prepare('SELECT COUNT(*) AS c FROM bookings').get().c,
    visas: db.prepare('SELECT COUNT(*) AS c FROM visa_applications').get().c,
  };

  return {
    cash_cents: sumBalances(cashAccounts),
    cash_accounts: cashAccounts,
    card_waiting: cardWaiting,
    ar_outstanding_cents: ar.total,
    ap_outstanding_cents: ap.total,
    overdue_ar_cents: overdueAr.total,
    overdue_ap_cents: overdueAp.total,
    chart: chartMonths,
    recent_invoices: recentInvoices,
    recent_bills: recentBills,
    recent_bookings: recentBookings,
    recent_visas: recentVisas,
    portals: { prepaid_balance_cents: portalService.portalStats(db).prepaid_balance_cents },
    counts,
  };
}

module.exports = { dashboard };
