import { api } from '../api.js';
import { can, cashAccounts } from '../store.js';
import {
  centsToInput,
  emptyState,
  esc,
  fmtDate,
  fmtMoney,
  icon,
  openModal,
  optionsHtml,
  setHeader,
  statusBadge,
  todayISO,
  toast,
  toCents,
} from '../ui.js';

// Equipment bought on a bill (account 1500 with a life). Depreciation posts
// itself at each month end (server/services/fixed-assets.js).

const years = (months) => `${Number((months / 12).toFixed(2))} year${months === 12 ? '' : 's'}`;
const monthLabel = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function assetRow(asset) {
  return `
    <tr class="clickable" data-id="${asset.id}" tabindex="0">
      <td><div class="cell-main"><a href="#/fixed-assets/${asset.id}">${esc(asset.number)}</a></div><div class="cell-sub">${esc(fmtDate(asset.bill_date))}</div></td>
      <td>${esc(asset.name)}<div class="cell-sub">${esc(asset.serial || '')}</div></td>
      <td>${esc(asset.holder || '—')}</td>
      <td class="num">${fmtMoney(asset.cost_cents)}</td>
      <td class="num">${fmtMoney(asset.book_value_cents)}</td>
      <td>${statusBadge(asset.status_display)}</td>
    </tr>
  `;
}

async function renderList(container) {
  // shortcut: no paging or search; an office has a handful of assets, add them past ~100.
  const assets = await api.get('/fixed-assets');
  setHeader({ title: 'Fixed assets' });
  if (!assets.length) {
    container.innerHTML = `<div class="card">${emptyState({
      iconName: 'bill',
      title: 'No fixed assets yet',
      message: 'On a bill, choose 1500 Equipment for a line and give it a life. It shows here and depreciates each month by itself.',
    })}</div>`;
    return;
  }
  container.innerHTML = `
    <div class="toolbar">
      <select class="input" id="asset-status" aria-label="Filter fixed assets" style="max-width:220px">
        <option value="all">All assets</option>
        <option value="in_use">In use</option>
        <option value="fully_depreciated">Fully depreciated</option>
        <option value="disposed">Disposed</option>
      </select>
      <div class="spacer"></div>
      <span class="muted" id="asset-count" style="font-size:12px"></span>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table class="data"><caption class="sr-only">Fixed assets</caption>
          <thead><tr><th scope="col">Asset</th><th scope="col">Item</th><th scope="col">With</th><th scope="col" class="num">Cost</th><th scope="col" class="num">Book value</th><th scope="col">Status</th></tr></thead>
          <tbody id="asset-body"></tbody>
        </table>
      </div>
    </div>
  `;
  const body = container.querySelector('#asset-body');
  const status = container.querySelector('#asset-status');
  const show = () => {
    const rows = assets.filter((asset) => status.value === 'all' || asset.status_display === status.value);
    body.innerHTML = rows.map(assetRow).join('') || `<tr><td colspan="6">${emptyState({ iconName: 'search', title: 'No assets here' })}</td></tr>`;
    container.querySelector('#asset-count').textContent = `${rows.length} asset${rows.length === 1 ? '' : 's'}`;
  };
  status.addEventListener('change', show);
  body.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-id]');
    if (row && !event.target.closest('a')) location.hash = `#/fixed-assets/${row.dataset.id}`;
  });
  body.addEventListener('keydown', (event) => {
    const row = event.target.closest('tr[data-id]');
    if (row && event.key === 'Enter') location.hash = `#/fixed-assets/${row.dataset.id}`;
  });
  show();
}

function scheduleHtml(asset) {
  const rows = [
    ...asset.depreciation.map((row) => ({ ...row, posted: true })),
    ...asset.upcoming,
  ];
  let value = asset.cost_cents;
  return `<div class="table-wrap">
    <table class="data"><caption class="sr-only">Depreciation schedule</caption>
      <thead><tr><th scope="col">Month</th><th scope="col" class="num">Depreciation</th><th scope="col" class="num">Book value</th><th scope="col">Status</th></tr></thead>
      <tbody>${rows.map((row) => {
        value -= row.amount_cents;
        return `<tr><td>${esc(monthLabel(row.month))}</td><td class="num">${fmtMoney(row.amount_cents)}</td><td class="num">${fmtMoney(value)}</td>
          <td>${row.posted ? (row.journal_entry_id ? `<a href="#/journal?focus=${row.journal_entry_id}">Posted</a>` : 'Posted') : `<span class="muted">On ${esc(fmtDate(row.date))}</span>`}</td></tr>`;
      }).join('')}</tbody>
    </table>
  </div>`;
}

const ACTION_LABELS = { create: 'Bought', update: 'Changed', dispose: 'Disposed', void: 'Voided with its bill' };

async function renderDetail(container, id) {
  const asset = await api.get(`/fixed-assets/${id}`);
  const editable = asset.status === 'in_use' && can('books', 'edit');
  setHeader({
    title: asset.number,
    subtitle: asset.name,
    actions: editable ? `
      <button class="btn btn-secondary" data-action="holder">${icon('user', 15)}<span>Give to another staff</span></button>
      <button class="btn btn-secondary" data-action="edit">${icon('edit', 15)}<span>Edit</span></button>
      <button class="btn btn-secondary" data-action="dispose"><span>Sold or broken</span></button>` : '',
  });
  container.innerHTML = `
    <div class="card">
      <div class="card-head"><div class="card-title"><h2>${esc(asset.name)}</h2></div>${statusBadge(asset.status_display)}</div>
      <div class="card-body">
        <div class="detail-list">
          <div><span>With</span><strong>${esc(asset.holder || '—')}</strong></div>
          <div><span>Serial / IMEI</span><strong>${esc(asset.serial || '—')}</strong></div>
          <div><span>Bill</span><strong><a href="#/bills/${asset.bill_id}">${esc(asset.bill_number)}</a> · ${esc(asset.vendor_name)} · ${esc(fmtDate(asset.bill_date))}</strong></div>
          <div><span>Cost</span><strong>${fmtMoney(asset.cost_cents)}</strong></div>
          <div><span>Depreciated</span><strong>${fmtMoney(asset.depreciated_cents)} · ${asset.months_posted} of ${asset.life_months} months</strong></div>
          <div><span>Book value</span><strong>${fmtMoney(asset.book_value_cents)}</strong></div>
          <div><span>Life</span><strong>${years(asset.life_months)} · ${esc(monthLabel(asset.start_month))} to ${esc(monthLabel(asset.end_month))}</strong></div>
          ${asset.status === 'disposed' ? `<div><span>Disposed</span><strong>${esc(fmtDate(asset.disposed_date))} · ${asset.disposal_cents ? `sold for ${fmtMoney(asset.disposal_cents)}` : 'written off'} · ${esc(asset.disposal_notes)}${asset.disposal_entry_id ? ` · <a href="#/journal?focus=${asset.disposal_entry_id}">Entry</a>` : ''}</strong></div>` : ''}
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title"><h2>Depreciation</h2></div><span class="muted" style="font-size:12px">Auto · month end</span></div>
      <div class="card-body">${scheduleHtml(asset)}</div>
    </div>
    <div class="card">
      <div class="card-head"><div class="card-title"><h2>History</h2></div></div>
      <div class="card-body">
        <div class="table-wrap"><table class="data"><caption class="sr-only">Asset history</caption>
          <thead><tr><th scope="col">When</th><th scope="col">What</th><th scope="col">By</th></tr></thead>
          <tbody>${asset.history.map((row) => `<tr><td>${esc(fmtDate(row.created_at.slice(0, 10)))}</td><td><strong>${esc(ACTION_LABELS[row.action] || row.action)}</strong><div class="cell-sub">${esc(row.remarks || '')}</div></td><td>${esc(row.user_name || '—')}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>
  `;
  if (!editable) return;

  const reload = () => renderDetail(container, id);
  const save = async (payload, message) => {
    await api.put(`/fixed-assets/${id}`, payload);
    toast(message);
    reload();
  };
  document.querySelector('[data-action="holder"]').addEventListener('click', () => openModal({
    title: 'Give to another staff',
    size: 'modal-sm',
    body: `<div class="field"><label for="asset-holder">With</label><input class="input" id="asset-holder" name="holder" maxlength="120" required value="${esc(asset.holder)}" autocomplete="off"></div>`,
    submitLabel: 'Save',
    onSubmit: (form) => save({ holder: new FormData(form).get('holder') }, 'Asset given to another staff'),
  }));
  document.querySelector('[data-action="edit"]').addEventListener('click', () => openModal({
    title: `Edit ${asset.number}`,
    size: 'modal-sm',
    body: `<div class="form-grid">
      <div class="field full"><label for="asset-name">Item</label><input class="input" id="asset-name" name="name" maxlength="300" required value="${esc(asset.name)}"></div>
      <div class="field full"><label for="asset-serial">Serial / IMEI</label><input class="input" id="asset-serial" name="serial" maxlength="120" value="${esc(asset.serial)}" autocomplete="off"></div>
      <div class="field full"><label for="asset-life">Life (years)</label><input class="input" id="asset-life" name="life" type="number" min="0.1" max="50" step="any" required value="${esc(asset.life_months / 12)}"></div>
    </div>`,
    submitLabel: 'Save',
    onSubmit: (form) => {
      const values = new FormData(form);
      return save({ name: values.get('name'), serial: values.get('serial'), life_months: Math.round(Number(values.get('life')) * 12) }, 'Asset saved');
    },
  }));
  document.querySelector('[data-action="dispose"]').addEventListener('click', () => {
    const accounts = cashAccounts();
    openModal({
      title: `Sold or broken · ${asset.number}`,
      body: `<div class="form-grid">
        <div class="field"><label for="dispose-date">Date</label><input class="input" id="dispose-date" name="date" type="date" required max="${esc(todayISO())}" value="${esc(todayISO())}"></div>
        <div class="field"><label for="dispose-amount">Money received</label><input class="input" id="dispose-amount" name="amount" type="number" min="0" step="0.01" value="${esc(centsToInput(0))}"></div>
        <div class="field full" id="dispose-account-field" hidden><label for="dispose-account">Received into</label><select class="input" id="dispose-account" name="account_id">${optionsHtml(accounts, { selected: accounts.find((account) => account.code === '1000')?.id, placeholder: '', labelKey: (account) => `${account.code} · ${account.name}` })}</select></div>
        <div class="field full"><label for="dispose-notes">Reason</label><input class="input" id="dispose-notes" name="notes" maxlength="500" required placeholder="Screen broke / sold to …"></div>
        <div class="field full"><label>Book value</label><strong>${fmtMoney(asset.book_value_cents)}</strong></div>
      </div>`,
      submitLabel: 'Take off the books',
      onMount(overlay) {
        const amount = overlay.querySelector('#dispose-amount');
        const sync = () => { overlay.querySelector('#dispose-account-field').hidden = !(toCents(amount.value) > 0); };
        amount.addEventListener('input', sync);
      },
      async onSubmit(form) {
        const values = new FormData(form);
        const received = toCents(values.get('amount'));
        await api.post(`/fixed-assets/${id}/dispose`, {
          date: values.get('date'),
          amount_cents: received,
          account_id: received ? Number(values.get('account_id')) : null,
          notes: values.get('notes'),
        });
        toast(`${asset.number} taken off the books`);
        reload();
      },
    });
  });
}

export function render(container, { params = [] } = {}) {
  return params[0] ? renderDetail(container, params[0]) : renderList(container);
}
