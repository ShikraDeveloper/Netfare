import { paidByAmount, paidByHtml, paidByMatches } from '../payment-methods.js';
import { partyLabel } from '../quick-add.js';
import { api } from '../api.js';
import { DEFAULT_PAGE_SIZE, bindPagination, paginationHtml } from '../pagination.js';
import {
  activeCustomers,
  activeVendors,
  purchaseAccounts,
  revenueAccounts,
  store,
} from '../store.js';
import { bindCustomerHint, bindDueDate, dueDateFor } from '../customer-hint.js';
import { mountPassengerEditor, passengerSectionHtml, rowsFromItems } from './booking-passengers.js';
import {
  avatar,
  bindDateRange,
  centsToInput,
  currencySymbol,
  dateRangeHtml,
  emptyState,
  esc,
  fmtDate,
  fmtMoney,
  icon,
  inDateRange,
  listTotalsHtml,
  openModal,
  optionsHtml,
  setHeader,
  paymentBadge,
  statusBadge,
  todayISO,
  toast,
  toCents,
  fmtEntryTime,
  segmentedHtml,
} from '../ui.js';

const STATUS_OPTIONS = ['draft', 'confirmed', 'travelled', 'cancelled'];
// What a booking sells; it heads the invoice when there are no passenger rows.
const BOOKING_TYPES = [
  { value: 'ticket', label: 'Ticket' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'tour', label: 'Tour / package' },
  { value: 'insurance', label: 'Travel insurance' },
  { value: 'other', label: 'Other' },
];
export const bookingTypeLabel = (type) => BOOKING_TYPES.find((option) => option.value === type)?.label || 'Other';

// What a booking sold for, less refunds; after a cancellation, what was kept.
function saleOf(booking) {
  if (booking.result) return booking.result.sale_cents;
  return booking.status === 'cancelled' ? 0 : booking.sale_total_cents;
}

function bookingRow(booking) {
  const marginClass = booking.margin_cents >= 0 ? 'margin-positive' : 'margin-negative';
  return `
    <tr class="clickable" data-id="${booking.id}">
      <td>
        <div class="cell-main">${esc(booking.number)}</div>
        <div class="cell-sub">${esc([fmtDate(booking.booking_date), fmtEntryTime(booking.booking_date, booking.created_at)].filter(Boolean).join(' · '))}${booking.pnr ? ` · ${esc(booking.pnr)}` : ''}</div>
      </td>
      <td>
        <div class="party-cell">
          ${avatar(booking.customer_name, 32)}
          <div class="party-info">
            <div class="cell-main">${esc(booking.customer_name)}</div>
            ${booking.service_for_name ? `<div class="cell-sub">For ${esc(booking.service_for_name)}</div>` : ''}
            <div class="cell-sub">${esc(booking.destination || '—')}</div>
            ${booking.passenger_names ? `<div class="cell-sub">${esc(booking.passenger_names)}</div>` : ''}
          </div>
        </div>
      </td>
      <td class="nowrap">${esc(bookingTypeLabel(booking.booking_type))}</td>
      <td class="nowrap">${booking.travel_date ? esc(fmtDate(booking.travel_date)) : '—'}</td>
      <td>${statusBadge(booking.status_display || booking.status)}</td>
      <td data-payment-status>${paymentBadge(booking)}</td>
      <td class="num">${fmtMoney(booking.result ? booking.result.sale_cents : booking.sale_total_cents)}</td>
      <td class="num">${fmtMoney(booking.result ? booking.result.cost_cents : booking.cost_total_cents)}</td>
      <td class="num ${marginClass}">${fmtMoney(booking.margin_cents)}</td>
      <td class="right muted">${icon('chevron', 16)}</td>
    </tr>
  `;
}

// Sale, cost and profit along the bottom of the booking and visa forms.
export const summaryBarHtml = () => `
  <div class="field full form-sum" aria-live="polite">
    <span>Sale <b id="bk-sale">${fmtMoney(0)}</b></span>
    <span>Cost <b id="bk-cost">${fmtMoney(0)}</b></span>
    <span>Profit <b class="margin-positive" id="bk-margin">${fmtMoney(0)}</b></span>
    <span class="form-sum-end" id="bk-margin-percent">—</span>
  </div>`;

export function saleRow(item = {}, defaults = {}) {
  return `
    <div class="bk-row" data-bk-line data-type="sale">
      <input class="input bk-desc" placeholder="What the customer is buying" value="${esc(item.description || '')}" autocomplete="off">
      <input class="input bk-qty" type="number" min="0.01" step="any" value="${esc(item.quantity ?? 1)}" aria-label="Quantity">
      <div class="money-input">
        <span>${esc(currencySymbol())}</span>
        <input class="input bk-price" type="number" min="0" step="0.01" value="${esc(centsToInput(item.unit_price_cents || 0))}" aria-label="Unit price">
      </div>
      <select class="input bk-account" aria-label="Revenue account">
        ${optionsHtml(revenueAccounts(), { selected: item.account_id ?? defaults.saleAccountId, placeholder: 'Revenue account…', labelKey: (a) => `${a.code} · ${a.name}` })}
      </select>
      <div class="bk-amount">${fmtMoney(0)}</div>
      <button type="button" class="icon-btn danger" data-remove title="Remove line">${icon('x', 16)}</button>
    </div>
  `;
}

export function costRow(item = {}, defaults = {}) {
  return `
    <div class="bk-row" data-bk-line data-type="cost">
      <input class="input bk-desc" placeholder="Supplier cost description" value="${esc(item.description || '')}" autocomplete="off">
      <input class="input bk-qty" type="number" min="0.01" step="any" value="${esc(item.quantity ?? 1)}" aria-label="Quantity">
      <div class="money-input">
        <span>${esc(currencySymbol())}</span>
        <input class="input bk-price" type="number" min="0" step="0.01" value="${esc(centsToInput(item.unit_price_cents || 0))}" aria-label="Unit cost">
      </div>
      <select class="input bk-account" aria-label="Cost account">
        ${optionsHtml(purchaseAccounts(), { selected: item.account_id ?? defaults.costAccountId, placeholder: 'Cost account…', labelKey: (a) => `${a.code} · ${a.name}` })}
      </select>
      <select class="input bk-vendor" data-add="vendor" aria-label="Supplier">
        ${optionsHtml(activeVendors(), { selected: item.vendor_id, placeholder: 'Supplier…', labelKey: (vendor) => partyLabel('vendor', vendor) })}
      </select>
      <input class="input bk-ref" placeholder="Supplier ref" value="${esc(item.supplier_ref || '')}" autocomplete="off">
      <div class="bk-amount">${fmtMoney(0)}</div>
      <button type="button" class="icon-btn danger" data-remove title="Remove line">${icon('x', 16)}</button>
    </div>
  `;
}

export function mountBookingLines(overlay, defaults = {}) {
  const saleWrap = overlay.querySelector('[data-bk-lines="sale"]');
  const costWrap = overlay.querySelector('[data-bk-lines="cost"]');

  function rows() {
    return Array.from(overlay.querySelectorAll('[data-bk-line]'));
  }

  function recalc() {
    let sale = 0;
    let cost = 0;
    for (const row of rows()) {
      const qty = Number.parseFloat(row.querySelector('.bk-qty').value) || 0;
      const price = toCents(row.querySelector('.bk-price').value);
      const amount = Math.round(qty * price);
      row.querySelector('.bk-amount').textContent = fmtMoney(amount);
      if (row.dataset.type === 'sale') sale += amount;
      else cost += amount;
    }
    const margin = sale - cost;
    const marginEl = overlay.querySelector('#bk-margin');
    marginEl.textContent = fmtMoney(margin);
    marginEl.className = margin >= 0 ? 'margin-positive' : 'margin-negative';
    overlay.querySelector('#bk-sale').textContent = fmtMoney(sale);
    overlay.querySelector('#bk-cost').textContent = fmtMoney(cost);
    overlay.querySelector('#bk-margin-percent').textContent = sale ? `${((margin / sale) * 100).toFixed(1)}% gross margin` : '—';
    return { sale, cost, margin };
  }

  function add(type, item = {}) {
    const holder = document.createElement('div');
    holder.innerHTML = type === 'sale' ? saleRow(item, defaults) : costRow(item, defaults);
    const row = holder.firstElementChild;
    (type === 'sale' ? saleWrap : costWrap).appendChild(row);
    recalc();
    updateRemoveButtons();
  }

  function updateRemoveButtons() {
    for (const type of ['sale', 'cost']) {
      const typed = rows().filter((row) => row.dataset.type === type);
      typed.forEach((row) => {
        const button = row.querySelector('[data-remove]');
        if (button) button.disabled = typed.length <= 1;
        if (button) button.style.opacity = typed.length <= 1 ? '0.35' : '';
      });
    }
  }

  overlay.addEventListener('input', recalc);
  overlay.addEventListener('change', recalc);
  overlay.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove]');
    if (!remove || remove.disabled) return;
    const row = remove.closest('[data-bk-line]');
    const typed = rows().filter((item) => item.dataset.type === row.dataset.type);
    if (typed.length <= 1) return;
    row.remove();
    recalc();
    updateRemoveButtons();
  });

  overlay.querySelector('[data-add-sale]').addEventListener('click', () => add('sale'));
  overlay.querySelector('[data-add-cost]').addEventListener('click', () => add('cost'));

  function getItems() {
    const sale = [];
    const cost = [];
    for (const row of rows()) {
      const item = {
        description: row.querySelector('.bk-desc').value.trim(),
        quantity: Number.parseFloat(row.querySelector('.bk-qty').value) || 0,
        unit_price_cents: toCents(row.querySelector('.bk-price').value),
        account_id: Number(row.querySelector('.bk-account').value),
      };
      if (row.dataset.type === 'sale') {
        sale.push(item);
      } else {
        item.vendor_id = Number(row.querySelector('.bk-vendor').value);
        item.supplier_ref = row.querySelector('.bk-ref').value.trim();
        cost.push(item);
      }
    }
    return { sale, cost };
  }

  recalc();
  updateRemoveButtons();
  return { getItems, recalc, updateRemoveButtons };
}

// correct: an admin correction of a posted booking (its invoice and bills are
// re-posted on the server, payments move across); otherwise new or draft edit.
export function openBookingModal({ booking = null, correct = false, onSaved = () => {} } = {}) {
  const isEdit = Boolean(booking);
  const customers = activeCustomers();
  if (!customers.length) {
    toast('Add a customer before creating a booking.', 'error');
    location.hash = '#/customers?new=1';
    return;
  }

  const issueDate = booking?.booking_date || todayISO();
  // New bookings default to the customer's payment days, like invoices.
  const dueDate = booking?.due_date || dueDateFor(issueDate, booking?.customer_id);
  const travelDate = booking?.travel_date || '';
  const returnDate = booking?.return_date || '';
  const rows = rowsFromItems(booking?.sale_items || [], booking?.cost_items || []);
  const hasMoreDetails = Boolean(booking?.notes);

  const body = `
    <div class="form-grid">
      <div class="field full form-sec-title">Customer</div>
      <div class="field full">
        <label for="bk-customer" class="sr-only">Customer</label>
        <select class="input" id="bk-customer" data-add="customer" name="customer_id" required>
          ${optionsHtml(customers, { selected: booking?.customer_id, placeholder: 'Choose a customer…' })}
        </select>
      </div>

      <div class="field full form-sec-title"><span>Service for <span class="form-sec-note">· leave empty when it is the customer</span></span></div>
      <div class="field full form-row">
        <div class="field">
          <label for="bk-for-name">Name</label>
          <input class="input" id="bk-for-name" name="service_for_name" maxlength="160" autocomplete="off" value="${esc(booking?.service_for_name || '')}" placeholder="Same as customer">
        </div>
        <div class="field">
          <label for="bk-for-phone">Phone</label>
          <input class="input" id="bk-for-phone" name="service_for_phone" maxlength="60" autocomplete="off" data-phone value="${esc(booking?.service_for_phone || '')}" placeholder="Optional">
        </div>
        <div class="field">
          <label for="bk-for-email">Email</label>
          <input class="input" id="bk-for-email" name="service_for_email" type="email" maxlength="200" autocomplete="off" value="${esc(booking?.service_for_email || '')}" placeholder="Optional">
        </div>
      </div>

      <div class="field full form-sec-title">Type</div>
      <div class="field full">
        ${segmentedHtml('booking-type', BOOKING_TYPES, booking?.booking_type || 'ticket')}
        <input type="hidden" name="booking_type" value="${esc(booking?.booking_type || 'ticket')}">
      </div>

      <div class="field full form-sec-title">Trip</div>
      <div class="field full form-row">
        <div class="field">
          <label for="bk-date">Booking date</label>
          <input class="input" id="bk-date" name="booking_date" type="date" value="${esc(issueDate)}" required>
        </div>
        <div class="field">
          <label for="bk-travel">Travel date</label>
          <input class="input" id="bk-travel" name="travel_date" type="date" value="${esc(travelDate)}">
        </div>
        <div class="field">
          <label for="bk-return">Return date</label>
          <input class="input" id="bk-return" name="return_date" type="date" value="${esc(returnDate)}">
        </div>
      </div>
      <div class="field full form-row route">
        <div class="field">
          <label for="bk-destination">Route</label>
          <input class="input" id="bk-destination" name="destination" value="${esc(booking?.destination || '')}"
            placeholder="e.g. Dubai–London return" maxlength="200">
        </div>
        <div class="field">
          <label for="bk-pnr">Booking PNR</label>
          <input class="input" id="bk-pnr" name="pnr" value="${esc(booking?.pnr || '')}" placeholder="Optional" maxlength="60">
        </div>
      </div>

      ${passengerSectionHtml(rows)}

      <div class="field">
        <label for="bk-due">Payment due</label>
        <input class="input" id="bk-due" name="due_date" type="date" value="${esc(dueDate)}" required>
      </div>
      <div class="field">
        <label for="bk-invoice-notes">Note on invoice</label>
        <textarea class="input" id="bk-invoice-notes" name="invoice_notes" rows="1">${esc(booking?.invoice_notes || '')}</textarea>
      </div>

      <details class="field full more-details" ${hasMoreDetails ? 'open' : ''}>
        <summary>Internal notes</summary>
        <textarea class="input" id="bk-notes" name="notes" rows="2" aria-label="Internal notes">${esc(booking?.notes || '')}</textarea>
      </details>
      ${correct ? `<div class="field full">
        <label for="correct-reason">Why</label>
        <input class="input" id="correct-reason" name="correct_reason" maxlength="500" required placeholder="Fare entered wrong">
      </div>` : ''}
      ${summaryBarHtml()}
    </div>
  `;

  const modal = openModal({
    title: correct ? `Correct ${booking.number}` : isEdit ? `Edit ${booking.number}` : 'New booking',
    size: 'modal-xl',
    body,
    submitLabel: correct ? 'Save correction' : isEdit ? 'Save booking' : 'Create booking',
    async onSubmit(form) {
      const editor = modal?.overlay?._bookingEditor;
      const values = new FormData(form);
      const { sale, cost, problems } = editor ? editor.getItems() : { sale: [], cost: [], problems: [] };
      if (problems.length) throw new Error(problems[0]);
      if (!sale.length) throw new Error('Add at least one passenger or item with a sale price');
      const payload = {
        customer_id: Number(values.get('customer_id')),
        booking_date: values.get('booking_date'),
        due_date: values.get('due_date'),
        travel_date: values.get('travel_date') || null,
        return_date: values.get('return_date') || null,
        destination: values.get('destination'),
        pnr: values.get('pnr'),
        notes: values.get('notes'),
        invoice_notes: values.get('invoice_notes'),
        booking_type: values.get('booking_type'),
        service_for_name: values.get('service_for_name'),
        service_for_phone: values.get('service_for_phone'),
        service_for_email: values.get('service_for_email'),
        sale_items: sale,
        cost_items: cost,
      };
      if (correct) {
        const saved = await api.post(`/bookings/${booking.id}/correct`, { remarks: values.get('correct_reason'), values: payload });
        toast(`${saved.number} corrected · invoice ${saved.invoice?.number || ''}`);
        onSaved(saved);
        return;
      }
      const saved = isEdit
        ? await api.put(`/bookings/${booking.id}`, payload)
        : await api.post('/bookings', payload);
      toast(isEdit ? 'Booking updated' : `Booking ${saved.number} created`);
      onSaved(saved);
    },
    onMount(overlay) {
      bindCustomerHint(overlay.querySelector('#bk-customer'));
      if (!isEdit) bindDueDate(overlay.querySelector('#bk-customer'), overlay.querySelector('#bk-date'), overlay.querySelector('#bk-due'));
      overlay._bookingEditor = mountPassengerEditor(overlay);
      overlay.querySelectorAll('[data-seg="booking-type"] [data-seg-value]').forEach((button) => button.addEventListener('click', () => {
        overlay.querySelectorAll('[data-seg="booking-type"] [data-seg-value]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        overlay.querySelector('[name="booking_type"]').value = button.dataset.segValue;
      }));
    },
  });

  return modal;
}

export async function render(container, { query } = {}) {
  const bookings = await api.get('/bookings');

  setHeader({
    title: 'Bookings',
    actions: `<button class="btn btn-primary" data-action="new-booking">${icon('plus', 16)}<span>New booking</span></button>`,
  });

  if (!bookings.length) {
    container.innerHTML = `
      <div class="card">
        ${emptyState({
    iconName: 'invoice',
    title: 'No bookings yet',
    action: '<button class="btn btn-primary" data-action="new-booking">Create your first booking</button>',
  })}
      </div>
    `;
    document.querySelectorAll('[data-action="new-booking"]').forEach((button) => {
      button.addEventListener('click', () => openBookingModal({ onSaved: (booking) => { location.hash = `#/bookings/${booking.id}`; } }));
    });
    maybeOpenNew(query, true);
    return;
  }

  container.innerHTML = `
    <div class="toolbar">
      <div class="search-box">
        ${icon('search', 17)}
        <input class="input" id="booking-search" type="search" placeholder="Search bookings, customers, PNR…" aria-label="Search bookings, customers or PNR" autocomplete="off">
      </div>
      <select class="input" id="booking-status" aria-label="Filter bookings by status" style="max-width:170px">
        <option value="all">All statuses</option>
        <option value="draft">Draft</option>
        <option value="confirmed">Confirmed</option>
        <option value="travelled">Travelled</option>
        <option value="cancelled">Cancelled</option>
      </select>
      <select class="input" id="booking-type" aria-label="Filter bookings by type" style="max-width:170px">
        <option value="all">All types</option>
        ${BOOKING_TYPES.map((option) => `<option value="${option.value}">${esc(option.label)}</option>`).join('')}
      </select>
      ${paidByHtml('booking-paid-by', 'Filter bookings by how they were paid')}
      ${dateRangeHtml({ label: 'Booking date' })}
      <div class="spacer"></div>
      <span class="muted" id="booking-count" style="font-size:12px"></span>
    </div>
    <div class="card">
      <div class="table-wrap" tabindex="0" aria-label="Bookings">
        <table class="data cards-sm"><caption class="sr-only">Bookings</caption>
          <thead>
            <tr>
              <th scope="col">Booking</th>
              <th scope="col">Customer</th>
              <th scope="col">Type</th>
              <th scope="col">Travel</th>
              <th scope="col">Status</th>
              <th scope="col">Payment</th>
              <th scope="col" class="num">Sale</th>
              <th scope="col" class="num">Cost</th>
              <th scope="col" class="num">Gross profit</th>
              <th scope="col"></th>
            </tr>
          </thead>
          <tbody id="booking-body"></tbody>
        </table>
      </div>
      <div id="booking-totals"></div>
      <div id="booking-pagination"></div>
    </div>
  `;

  const searchInput = container.querySelector('#booking-search');
  const statusSelect = container.querySelector('#booking-status');
  const typeSelect = container.querySelector('#booking-type');
  const body = container.querySelector('#booking-body');
  const countEl = container.querySelector('#booking-count');
  const paidBySelect = container.querySelector('#booking-paid-by');
  const paginationEl = container.querySelector('#booking-pagination');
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
      body.innerHTML = `<tr><td colspan="10">${emptyState({
    iconName: 'search',
    title: 'No matching bookings',
  })}</td></tr>`;
    } else {
      body.innerHTML = rows.map(bookingRow).join('');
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
    filtered = bookings.filter((booking) => {
      if (!inDateRange(booking.booking_date, from, to)) return false;
      if (status !== 'all' && booking.status !== status) return false;
      if (typeSelect.value !== 'all' && booking.booking_type !== typeSelect.value) return false;
      if (!paidByMatches(booking.payment_methods, paidBySelect.value)) return false;
      if (!term) return true;
      return [booking.number, booking.customer_name, booking.service_for_name, booking.service_for_phone, booking.destination, booking.pnr, booking.status, booking.passenger_names]
        .some((value) => String(value || '').toLowerCase().includes(term));
    });
    countEl.textContent = `${filtered.length} shown`;
    // Like Invoices: with a payment method chosen, Paid is only the part paid that way.
    const sum = (pick) => filtered.reduce((total, booking) => total + pick(booking), 0);
    const method = paidBySelect.value;
    container.querySelector('#booking-totals').innerHTML = listTotalsHtml([
      { label: `${filtered.length} booking${filtered.length === 1 ? '' : 's'} · sales`, cents: sum(saleOf) },
      { label: method === 'all' ? 'Paid' : `Paid · ${paidBySelect.selectedOptions[0].textContent}`, cents: sum((booking) => paidByAmount(booking.paid_by, method)) },
      { label: 'Balance due', cents: sum((booking) => booking.payment_balance_cents), due: true },
    ]);
    renderPage();
  }

  searchInput.addEventListener('input', applyFilters);
  statusSelect.addEventListener('change', applyFilters);
  typeSelect.addEventListener('change', applyFilters);
  paidBySelect.addEventListener('change', applyFilters);
  body.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-id]');
    if (row) location.hash = `#/bookings/${row.dataset.id}`;
  });

  document.querySelectorAll('[data-action="new-booking"]').forEach((button) => {
    button.addEventListener('click', () => openBookingModal({ onSaved: (booking) => { location.hash = `#/bookings/${booking.id}`; } }));
  });

  applyFilters();
  maybeOpenNew(query, false);
}

function maybeOpenNew(query, alreadyBound) {
  if (query && query.get('new')) {
    history.replaceState(null, '', '#/bookings');
    if (alreadyBound) {
      setTimeout(() => {
        document.querySelector('[data-action="new-booking"]').click();
      }, 40);
    } else {
      openBookingModal({ onSaved: (booking) => { location.hash = `#/bookings/${booking.id}`; } });
    }
  }
}
