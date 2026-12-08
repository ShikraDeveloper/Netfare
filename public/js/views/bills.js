import { bindCardReference, methodOptionsHtml, paidByAmount, paidByHtml, paidByMatches } from '../payment-methods.js';
import { api } from '../api.js';
import { openQuickExpenseModal } from './quick-expense.js';
import { openPaySupplier } from './pay-supplier.js';
import { activeVendors, cashAccounts, purchaseAccounts, store } from '../store.js';
import { lineItemsHtml, mountLineItems } from '../line-items.js';
import { DEFAULT_PAGE_SIZE, bindPagination, paginationHtml } from '../pagination.js';
import {
  addDaysISO,
  avatar,
  bindDateRange,
  dateRangeHtml,
  emptyState,
  esc,
  fmtDate,
  fmtMoney,
  icon,
  inDateRange,
  openModal,
  optionsHtml,
  setHeader,
  statusBadge,
  todayISO,
  toast,
  toCents,
  centsToInput,
  fmtEntryTime,
  listTotalsHtml,
} from '../ui.js';

function billRow(bill) {
  return `
    <tr class="clickable" data-id="${bill.id}" tabindex="0">
      <td>
        <div class="cell-main">${esc(bill.number)}</div>
        <div class="cell-sub">${esc([fmtDate(bill.bill_date), fmtEntryTime(bill.bill_date, bill.created_at)].filter(Boolean).join(' · '))}</div>
      </td>
      <td>
        <div class="party-cell">
          ${avatar(bill.vendor_name, 32)}
          <div class="party-info">
            <div class="cell-main">${esc(bill.vendor_name)}</div>
            <div class="cell-sub">${esc(bill.vendor_email || '')}</div>
          </div>
        </div>
      </td>
      <td class="nowrap">${esc(fmtDate(bill.late_from || bill.due_date))}</td>
      <td>${statusBadge(bill.status_display)}</td>
      <td class="num">${fmtMoney(bill.total_cents)}</td>
      <td class="num ${bill.balance_cents > 0 && bill.status_display !== 'void' ? 'amount-due' : 'muted'}">
        ${bill.balance_cents > 0 && bill.status_display !== 'void' ? fmtMoney(bill.balance_cents) : '—'}
      </td>
      <td class="right muted">${icon('chevron', 16)}</td>
    </tr>
  `;
}

export async function render(container, { query } = {}) {
  const bills = await api.get('/bills');
  setHeader({
    title: 'Bills & expenses',
    actions: `
      <button class="btn btn-secondary" data-action="pay-supplier">${icon('send', 16)}<span>Pay supplier</span></button>
      <button class="btn btn-secondary" data-action="quick-expense">${icon('cash', 16)}<span>Quick expense</span></button>
      <button class="btn btn-primary" data-action="new-bill">${icon('plus', 16)}<span>New bill</span></button>`,
  });
  document.querySelector('[data-action="pay-supplier"]')?.addEventListener('click', () => openPaySupplier({ onDone: () => render(container, { query }) }));
  const quick = () => openQuickExpenseModal({ onSaved: (bill) => { location.hash = `#/bills/${bill.id}`; } });
  document.querySelectorAll('[data-action="quick-expense"]').forEach((button) => button.addEventListener('click', quick));

  if (!bills.length) {
    container.innerHTML = `
      <div class="card">
        ${emptyState({
    iconName: 'bill',
    title: 'No bills yet',
    action: '<button class="btn btn-secondary" data-action="quick-expense">Quick expense</button> <button class="btn btn-primary" data-action="new-bill">New bill</button>',
  })}
      </div>
    `;
    document.querySelectorAll('[data-action="new-bill"]').forEach((button) => {
      button.addEventListener('click', () => openBillModal({ onSaved: (bill) => { location.hash = `#/bills/${bill.id}`; } }));
    });
    container.querySelectorAll('[data-action="quick-expense"]').forEach((button) => button.addEventListener('click', quick));
    maybeOpenNew(query, true);
    return;
  }

  container.innerHTML = `
    <div class="toolbar">
      <div class="search-box">
        ${icon('search', 17)}
        <input class="input" id="bill-search" type="search" placeholder="Search bills or suppliers…" aria-label="Search bills or suppliers" autocomplete="off">
      </div>
      <select class="input" id="bill-status" aria-label="Filter bills by status" style="max-width:170px">
        <option value="all">All statuses</option>
        <option value="outstanding">Outstanding</option>
        <option value="draft">Draft</option>
        <option value="received">Received</option>
        <option value="partial">Partial</option>
        <option value="overdue">Overdue</option>
        <option value="paid">Paid</option>
        <option value="void">Void</option>
      </select>
      ${paidByHtml('bill-paid-by', 'Filter bills by how they were paid', ['cash', 'card', 'bank', 'cheque', 'advance', 'portal', 'other', 'none'])}
      ${dateRangeHtml({ label: 'Bill date' })}
      <div class="spacer"></div>
      <span class="muted" id="bill-count" style="font-size:12px"></span>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table class="data"><caption class="sr-only">Bills</caption>
          <thead>
            <tr>
              <th scope="col">Bill</th>
              <th scope="col">Supplier</th>
              <th scope="col">Due date</th>
              <th scope="col">Status</th>
              <th scope="col" class="num">Total</th>
              <th scope="col" class="num">Balance</th>
              <th scope="col"></th>
            </tr>
          </thead>
          <tbody id="bill-body"></tbody>
        </table>
      </div>
      <div id="bill-totals"></div>
      <div id="bill-pagination"></div>
    </div>
  `;

  const searchInput = container.querySelector('#bill-search');
  const statusSelect = container.querySelector('#bill-status');
  const paidBySelect = container.querySelector('#bill-paid-by');
  const body = container.querySelector('#bill-body');
  const countEl = container.querySelector('#bill-count');
  const paginationEl = container.querySelector('#bill-pagination');
  const dateRange = bindDateRange(container, () => applyFilters());
  let page = 1;
  let pageSize = DEFAULT_PAGE_SIZE;
  let filtered = [];

  function renderPage() {
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(Math.max(1, page), pages);
    const start = (page - 1) * pageSize;
    const rows = filtered.slice(start, start + pageSize);
    if (!rows.length) {
      body.innerHTML = `<tr><td colspan="7">${emptyState({
        iconName: 'search',
        title: 'No matching bills',
      })}</td></tr>`;
    } else {
      body.innerHTML = rows.map(billRow).join('');
    }
    paginationEl.innerHTML = paginationHtml({ total: filtered.length, page, pageSize });
    bindPagination(paginationEl.querySelector('[data-pagination]'), ({ page: nextPage, pageSize: nextSize }) => {
      page = nextPage;
      pageSize = nextSize;
      renderPage();
    });
  }

  function applyFilters() {
    page = 1;
    const term = searchInput.value.trim().toLowerCase();
    const status = statusSelect.value;
    const { from, to } = dateRange.values();
    filtered = bills.filter((bill) => {
      if (!inDateRange(bill.bill_date, from, to)) return false;
      const matchesStatus = status === 'all'
        || (status === 'outstanding'
          ? !['draft', 'void', 'paid'].includes(bill.status_display)
          : bill.status_display === status);
      if (!matchesStatus) return false;
      if (!paidByMatches(bill.payment_methods, paidBySelect.value)) return false;
      if (!term) return true;
      return [bill.number, bill.vendor_name, bill.vendor_email, bill.notes, bill.status_display]
        .some((value) => String(value || '').toLowerCase().includes(term));
    });
    countEl.textContent = `${filtered.length} matching`;
    // Totals of every bill the filters match (not drafts or voids); with a
    // payment method chosen, only the part paid that way.
    const counted = filtered.filter((bill) => !['draft', 'void'].includes(bill.status_display));
    const sum = (pick) => counted.reduce((total, bill) => total + pick(bill), 0);
    const method = paidBySelect.value;
    container.querySelector('#bill-totals').innerHTML = listTotalsHtml([
      { label: `${counted.length} bill${counted.length === 1 ? '' : 's'}`, cents: sum((bill) => bill.total_cents) },
      { label: method === 'all' ? 'Paid' : `Paid · ${paidBySelect.selectedOptions[0].textContent}`, cents: sum((bill) => paidByAmount(bill.paid_by, method)) },
      { label: 'To pay', cents: sum((bill) => bill.balance_cents), due: true },
    ]);
    renderPage();
  }

  searchInput.addEventListener('input', applyFilters);
  statusSelect.addEventListener('change', applyFilters);
  paidBySelect.addEventListener('change', applyFilters);
  body.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-id]');
    if (row) location.hash = `#/bills/${row.dataset.id}`;
  });
  body.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || !event.target.matches('tr[data-id]')) return;
    location.hash = `#/bills/${event.target.dataset.id}`;
  });

  document.querySelectorAll('[data-action="new-bill"]').forEach((button) => {
    button.addEventListener('click', () => openBillModal({ onSaved: (bill) => { location.hash = `#/bills/${bill.id}`; } }));
  });

  applyFilters();
  maybeOpenNew(query, false);
}

function maybeOpenNew(query, alreadyBound) {
  if (query && query.get('new')) {
    history.replaceState(null, '', '#/bills');
    if (!alreadyBound) {
      openBillModal({ onSaved: (bill) => { location.hash = `#/bills/${bill.id}`; } });
    } else {
      setTimeout(() => {
        const button = document.querySelector('[data-action="new-bill"]');
        if (button) button.click();
      }, 40);
    }
  }
}

// correct: an admin correction of a posted bill (void and re-post on the
// server, payments move across); otherwise a new bill or a draft edit.
export function openBillModal({ bill = null, correct = false, onSaved = () => {} } = {}) {
  const isEdit = Boolean(bill);
  const vendors = activeVendors();
  const accounts = purchaseAccounts();

  if (!vendors.length) {
    openModal({
      title: 'Add a supplier first',
      size: 'modal-sm',
      body: '<p class="confirm-text">Bills need a vendor. Add a vendor, then come back to record the bill.</p>',
      submitLabel: 'Add supplier',
      onSubmit: async () => {
        location.hash = '#/vendors?new=1';
      },
    });
    return;
  }

  if (!accounts.length) {
    toast('Add an active expense account before recording bills.', 'error');
    location.hash = '#/accounts?new=1';
    return;
  }

  const settings = store.settings || {};
  const billDate = bill?.bill_date || todayISO();
  const dueDate = bill?.due_date || addDaysISO(billDate, Number(settings.payment_terms_days ?? 30));

  const body = `
    <div class="form-grid">
      <div class="field full">
        <label for="bill-vendor">Supplier</label>
        <select class="input" id="bill-vendor" data-add="vendor" name="vendor_id" required>
          ${optionsHtml(vendors, { selected: bill?.vendor_id, placeholder: 'Choose a supplier…' })}
        </select>
      </div>
      <div class="field">
        <label for="bill-date">Bill date</label>
        <input class="input" id="bill-date" name="bill_date" type="date" value="${esc(billDate)}" required>
      </div>
      <div class="field">
        <label for="bill-due">Due date</label>
        <input class="input" id="bill-due" name="due_date" type="date" value="${esc(dueDate)}" required>
      </div>
      <div class="field">
        <label for="bill-supplier-ref">Supplier ref</label>
        <input class="input" id="bill-supplier-ref" name="supplier_ref" maxlength="100" autocomplete="off" placeholder="Their invoice no." value="${esc(bill?.supplier_ref || '')}">
      </div>
      <div class="field full" style="margin-top:2px">
        <label>Expense lines</label>
        ${lineItemsHtml(bill?.items || [], accounts)}
        <div class="totals-panel">
          <div class="totals-row"><span>Subtotal</span><span id="sum-subtotal">${fmtMoney(0)}</span></div>
          <div class="totals-row total"><span>Total</span><span id="sum-total">${fmtMoney(0)}</span></div>
        </div>
      </div>
      <div class="field full">
        <label for="bill-notes">Notes</label>
        <textarea class="input" id="bill-notes" name="notes" rows="3" placeholder="Optional note about this bill">${esc(bill?.notes || '')}</textarea>
      </div>
      ${isEdit ? '' : planBoxHtml(billDate)}
      ${isEdit ? '' : `
        <div class="field full">
          <label class="checkbox-row">
            <input type="checkbox" name="save_draft" value="1">
            <span>Save as draft — don’t post to the ledger yet</span>
          </label>
        </div>
      `}
      ${correct ? `<div class="field full">
        <label for="correct-reason">Why</label>
        <input class="input" id="correct-reason" name="correct_reason" maxlength="500" required placeholder="Price entered wrong">
      </div>` : ''}
    </div>
  `;

  const modal = openModal({
    title: correct ? `Correct ${bill.number}` : isEdit ? `Edit ${bill.number}` : 'New bill',
    size: 'modal-xl',
    body,
    submitLabel: correct ? 'Save correction' : 'Save bill',
    onMount(overlay) {
      const editor = mountLineItems(overlay, {
        accounts,
        onTotals(totals) {
          overlay.querySelector('#sum-subtotal').textContent = fmtMoney(totals.subtotal_cents);
          overlay.querySelector('#sum-total').textContent = fmtMoney(totals.total_cents);
          overlay.plan?.setTotal(totals.total_cents);
        },
      });
      overlay.editor = editor;
      if (!isEdit) {
        overlay.plan = bindPlan(overlay);
        overlay.plan.setTotal(editor.getTotals().total_cents);
      }

      if (!isEdit) {
        const dateInput = overlay.querySelector('#bill-date');
        const dueInput = overlay.querySelector('#bill-due');
        let dueTouched = false;
        dueInput.addEventListener('change', () => { dueTouched = true; });
        dateInput.addEventListener('change', () => {
          if (!dueTouched && dateInput.value) {
            dueInput.value = addDaysISO(dateInput.value, Number(settings.payment_terms_days ?? 30));
          }
        });
      }
    },
    async onSubmit(form) {
      const editor = modal?.overlay?.editor;
      const values = new FormData(form);
      const items = editor ? editor.getItems() : [];
      if (!items.length) throw new Error('Add at least one line item');
      for (const item of items) {
        if (!item.description) throw new Error('Every line needs a description');
        if (!item.account_id) throw new Error('Every line needs an account');
      }
      const status = isEdit ? 'draft' : (values.get('save_draft') ? 'draft' : 'received');
      const payload = {
        vendor_id: Number(values.get('vendor_id')),
        bill_date: values.get('bill_date'),
        due_date: values.get('due_date'),
        supplier_ref: values.get('supplier_ref'),
        notes: values.get('notes'),
        items,
        status,
      };
      const plan = modal?.overlay?.plan?.value();
      if (plan) payload.plan = plan;
      if (correct) {
        delete payload.status;
        const saved = await api.post(`/bills/${bill.id}/correct`, { remarks: values.get('correct_reason'), values: payload });
        toast(`${bill.number} corrected by ${saved.number}`);
        onSaved(saved);
        return;
      }
      const saved = isEdit
        ? await api.put(`/bills/${bill.id}`, payload)
        : await api.post('/bills', payload);
      toast(isEdit ? 'Bill updated' : (status === 'draft' ? 'Draft bill saved' : `Bill ${saved.number} recorded`));
      onSaved(saved);
    },
  });

  return modal;
}

const PLAN_METHODS = ['Credit card', 'Bank debit', 'Bank transfer', 'Cash'];

// Pay in installments (Tamara and the like): the parts are only a schedule;
// with "record each on its date" the app records each payment itself.
function planBoxHtml(billDate) {
  const accounts = cashAccounts();
  const bank = accounts.find((account) => account.code === '1010') || accounts[0];
  return `
    <div class="field full">
      <label class="checkbox-row"><input type="checkbox" id="plan-on"><span>Pay in installments</span></label>
      <div class="plan-box" id="plan-box" hidden>
        <div class="form-grid">
          <div class="field"><label for="plan-count">Installments</label><input class="input" id="plan-count" type="number" min="2" max="120" value="6"></div>
          <div class="field"><label for="plan-first">First on</label><input class="input" id="plan-first" type="date" value="${esc(billDate)}"></div>
          <div class="field"><label for="plan-account">Paid from</label><select class="input" id="plan-account">${optionsHtml(accounts, { selected: bank?.id, placeholder: '', labelKey: (account) => `${account.code} · ${account.name}` })}</select></div>
          <div class="field"><label for="plan-method">Method</label><select class="input" id="plan-method">${methodOptionsHtml(PLAN_METHODS, 'Credit card')}</select></div>
          <div class="field full"><label for="plan-reference">Reference</label><input class="input" id="plan-reference" maxlength="200" autocomplete="off"></div>
          <div class="field full"><label class="checkbox-row"><input type="checkbox" id="plan-auto" checked><span>Record each payment on its date (every month)</span></label></div>
        </div>
        <table class="data plan-table"><thead><tr><th>#</th><th>Date</th><th class="num">Amount</th></tr></thead><tbody id="plan-rows"></tbody></table>
        <div class="totals-row" id="plan-sum-row"><span>Installments add up to</span><span id="plan-sum"></span></div>
      </div>
    </div>
  `;
}

const addMonthsISO = (iso, months) => {
  const [year, month, day] = iso.split('-').map(Number);
  const last = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, last))).toISOString().slice(0, 10);
};

function bindPlan(overlay) {
  const on = overlay.querySelector('#plan-on');
  const box = overlay.querySelector('#plan-box');
  const count = overlay.querySelector('#plan-count');
  const first = overlay.querySelector('#plan-first');
  const rowsBody = overlay.querySelector('#plan-rows');
  const sum = overlay.querySelector('#plan-sum');
  let total = 0;
  bindCardReference(overlay.querySelector('#plan-method'), overlay.querySelector('#plan-reference'));

  const rows = () => Array.from(rowsBody.querySelectorAll('tr')).map((row) => ({
    due_date: row.querySelector('input[type="date"]').value,
    amount_cents: toCents(row.querySelector('input[type="number"]').value),
  }));
  const showSum = () => {
    const added = rows().reduce((all, row) => all + row.amount_cents, 0);
    sum.textContent = added === total ? fmtMoney(added) : `${fmtMoney(added)} of ${fmtMoney(total)}`;
    sum.parentElement.classList.toggle('plan-off', added !== total);
  };
  // Equal parts, the last one takes the rounding.
  const build = () => {
    const parts = Math.min(120, Math.max(2, Number(count.value) || 2));
    const each = Math.floor(total / parts);
    rowsBody.innerHTML = Array.from({ length: parts }, (_, index) => `
      <tr><td>${index + 1}</td>
        <td><input class="input" type="date" aria-label="Installment ${index + 1} date" value="${esc(first.value ? addMonthsISO(first.value, index) : '')}"></td>
        <td class="num"><input class="input" type="number" min="0.01" step="0.01" aria-label="Installment ${index + 1} amount" value="${esc(centsToInput(index === parts - 1 ? total - each * (parts - 1) : each))}"></td></tr>
    `).join('');
    showSum();
  };
  on.addEventListener('change', () => { box.hidden = !on.checked; build(); });
  count.addEventListener('change', build);
  first.addEventListener('change', build);
  rowsBody.addEventListener('input', showSum);

  return {
    // Only a new total rebuilds the rows; typing a description keeps edited parts.
    setTotal(cents) {
      if (cents === total) return;
      total = cents;
      if (on.checked) build();
    },
    value() {
      if (!on.checked) return null;
      return {
        installments: rows(),
        auto: overlay.querySelector('#plan-auto').checked,
        payment_account_id: Number(overlay.querySelector('#plan-account').value),
        method: overlay.querySelector('#plan-method').value,
        reference: overlay.querySelector('#plan-reference').value.trim(),
      };
    },
  };
}
