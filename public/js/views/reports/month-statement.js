import { store } from '../../store.js';
import { esc, fmtMoney } from '../../ui.js';
import { periodLabel, reportHeader, sectionHead, reportRow } from './common.js';
import { incomeStatement, balanceSheet } from './financials.js';
import { dailySales } from './daily-sales.js';
import { agingReport } from './aging.js';

// One statement for a month: a summary page, then the existing reports for the
// same dates (profit or loss, financial position and who owes us at the end
// date, and the DSR with every sale), each on its own printed page.
export function monthStatement({ dsr, pnl, position, owed }) {
  const company = store.settings?.company_name || 'My Company';
  const { sales, settlement, position: money } = dsr.sections.summary;
  const count = (list) => (list.length ? ` · ${list.length}` : '');
  const stat = (label, cents, attr) => `<div class="month-stat" ${attr}><span>${esc(label)}</span><strong>${fmtMoney(cents)}</strong></div>`;
  const moneyRow = (row) => `
    <div class="report-row">
      <div class="row-label">${esc(row.label)} <span class="code">${fmtMoney(row.opening_cents)} + ${fmtMoney(row.in_cents)} − ${fmtMoney(row.out_cents)}</span></div>
      <div class="amount">${fmtMoney(row.closing_cents)}</div>
    </div>`;

  return `
    <div class="month-statement" data-month-statement>
      <div class="report-card month-part">
        ${reportHeader('Month Statement', `${periodLabel(dsr.from, dsr.to)} · AED`, company)}
        <div class="month-stats">
          ${stat('Sales', pnl.revenue_total_cents, 'data-month-sales')}
          ${stat('Gross profit', pnl.gross_profit_cents)}
          ${stat('Expenses', pnl.operating_expenses_total_cents)}
          ${stat(pnl.net_income_cents < 0 ? 'Net loss' : 'Net profit', pnl.net_income_cents, 'data-month-net')}
        </div>
        <div class="report-section">
          ${sectionHead('Sales')}
          ${reportRow(`Tickets${count(dsr.sections.tickets)}`, '', sales.tickets_cents)}
          ${reportRow(`Visas${count(dsr.sections.visas)}`, '', sales.visas_cents)}
          ${reportRow(`Services${count(dsr.sections.services)}`, '', sales.services_cents)}
          ${sales.cancellations_cents ? reportRow('Cancellations', '', sales.cancellations_cents) : ''}
          ${sales.voids_cents ? reportRow('Voided earlier sales', '', sales.voids_cents) : ''}
          <div class="report-row total"><div class="row-label">Total sales</div><div class="amount">${fmtMoney(sales.total_cents)}</div></div>
        </div>
        <div class="report-section">
          ${sectionHead('How the sales were paid')}
          ${reportRow('Cash', '', settlement.cash)}
          ${reportRow('Card', '', settlement.card)}
          ${reportRow('Bank', '', settlement.bank)}
          ${reportRow('Advance or credit note', '', settlement.other)}
          ${reportRow('Still on credit', '', settlement.credit)}
        </div>
        <div class="report-section">
          ${sectionHead('Money: opening + in − out = closing')}
          ${[money.cash, money.bank, money.petty].filter(Boolean).map(moneyRow).join('')}
        </div>
      </div>
      <div class="month-part">${incomeStatement(pnl)}</div>
      <div class="month-part">${balanceSheet(position)}</div>
      <div class="month-part">${agingReport(owed, 'ar')}</div>
      <div class="month-part">${dailySales(dsr)}</div>
    </div>`;
}
