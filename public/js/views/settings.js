import { api } from '../api.js';
import { applyTheme, getThemeChoice } from '../theme.js';
import { getMenuMode, setMenuMode } from '../menu.js';
import { can, refreshMeta, store } from '../store.js';
import {
  confirmDialog,
  esc,
  icon,
  openModal,
  setHeader,
  slideTile,
  toast,
  todayISO,
} from '../ui.js';
import { bindUsersCard, usersCardHtml } from './account.js';
import { bindNetworkCard, networkCardHtml } from './network.js';
import { bindUpdatesCard, updatesCardHtml } from './updates-card.js';
import { bindRecoveryKeyCard, recoveryKeyCardHtml } from './recovery-key-card.js';
import { backupMirrorCardHtml, bindBackupMirrorCard } from './backup-mirror-card.js';
import { bindHelpQuestionsCard, helpQuestionsCardHtml } from './help-questions-card.js';

// Settings in five groups; the menu on the left shows one group at a time.
const GROUPS = [
  { key: 'company', label: 'Company', icon: 'home' },
  { key: 'invoicing', label: 'Invoicing', icon: 'invoice' },
  { key: 'users', label: 'Users and security', icon: 'shield', admin: true },
  { key: 'backup', label: 'Backup and data', icon: 'archive', admin: true },
  { key: 'system', label: 'App and network', icon: 'settings' },
];
const TAB_KEY = 'netfare.settingsTab';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function syncThemeButtons(theme = getThemeChoice()) {
  document.querySelectorAll('[data-theme-choice]').forEach((button) => {
    const active = button.dataset.themeChoice === theme;
    button.classList.toggle('is-selected', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

window.addEventListener('theme-changed', (event) => {
  if (!document.querySelector('.theme-picker')) return;
  syncThemeButtons(event.detail?.choice || getThemeChoice());
});

export async function render(container, { query = new URLSearchParams() } = {}) {
  const settings = store.settings || await api.get('/settings');
  store.settings = settings;

  setHeader({
    title: 'Settings',
    actions: '',
  });

  const theme = getThemeChoice();
  const menuMode = getMenuMode();

  const groups = GROUPS.filter((group) => !group.admin || store.user?.is_admin);
  let saved = '';
  try { saved = localStorage.getItem(TAB_KEY) || ''; } catch { /* private window */ }
  const wanted = query.get('tab') || saved;
  const tab = groups.some((group) => group.key === wanted) ? wanted : groups[0].key;
  const group = (key) => `data-settings-group="${key}"${key === tab ? '' : ' hidden'}`;

  container.innerHTML = `
    <div class="settings-layout">
      <nav class="settings-nav" aria-label="Settings sections">
        ${groups.map((g) => `<button type="button" class="settings-nav-item" data-settings-tab="${g.key}" aria-current="${g.key === tab}">${icon(g.icon, 16)}<span>${esc(g.label)}</span></button>`).join('')}
      </nav>
      <div class="settings-groups">
      <div ${group('system')}>
        <div class="card appearance-card">
          <div class="card-head">
            <div class="card-title"><h2>Appearance</h2></div>
          </div>
          <div class="card-body">
            <div class="theme-picker" role="group" aria-label="Theme">
              <button type="button" class="theme-option ${theme === 'auto' ? 'is-selected' : ''}" data-theme-choice="auto" aria-pressed="${theme === 'auto'}">
                <span class="theme-swatch theme-swatch-auto" aria-hidden="true">
                  <span class="sw-side"></span>
                  <span class="sw-main">
                    <span class="sw-line money"></span>
                    <span class="sw-card"></span>
                    <span class="sw-line"></span>
                  </span>
                </span>
                <span class="theme-option-copy">
                  <strong>${icon('monitor', 14)} Auto</strong>
                </span>
                <span class="theme-check" aria-hidden="true">${icon('check', 12)}</span>
              </button>
              <button type="button" class="theme-option ${theme === 'light' ? 'is-selected' : ''}" data-theme-choice="light" aria-pressed="${theme === 'light'}">
                <span class="theme-swatch theme-swatch-light" aria-hidden="true">
                  <span class="sw-side"></span>
                  <span class="sw-main">
                    <span class="sw-line money"></span>
                    <span class="sw-card"></span>
                    <span class="sw-line"></span>
                  </span>
                </span>
                <span class="theme-option-copy">
                  <strong>${icon('sun', 14)} Light</strong>
                </span>
                <span class="theme-check" aria-hidden="true">${icon('check', 12)}</span>
              </button>
              <button type="button" class="theme-option ${theme === 'dark' ? 'is-selected' : ''}" data-theme-choice="dark" aria-pressed="${theme === 'dark'}">
                <span class="theme-swatch theme-swatch-dark" aria-hidden="true">
                  <span class="sw-side"></span>
                  <span class="sw-main">
                    <span class="sw-line money"></span>
                    <span class="sw-card"></span>
                    <span class="sw-line"></span>
                  </span>
                </span>
                <span class="theme-option-copy">
                  <strong>${icon('moon', 14)} Dark</strong>
                </span>
                <span class="theme-check" aria-hidden="true">${icon('check', 12)}</span>
              </button>
            </div>
            <div class="menu-picker-label">Menu</div>
            <div class="theme-picker menu-picker" role="group" aria-label="Menu position">
              ${[['side', 'sidebar', 'Side', 'Menu down the left'], ['top', 'topbar', 'Top', 'Menu across the top, more room for pages']].map(([value, iconName, label, hint]) => `
              <button type="button" class="theme-option ${menuMode === value ? 'is-selected' : ''}" data-menu-choice="${value}" aria-pressed="${menuMode === value}">
                <span class="theme-swatch menu-swatch menu-swatch-${value}" aria-hidden="true">
                  <span class="sw-side"></span>
                  <span class="sw-main"><span class="sw-line money"></span><span class="sw-card"></span><span class="sw-line"></span></span>
                </span>
                <span class="theme-option-copy"><strong>${icon(iconName, 14)} ${label}</strong></span>
                <span class="theme-check" aria-hidden="true">${icon('check', 12)}</span>
              </button>`).join('')}
            </div>
          </div>
        </div>

      </div>
      <div ${group('company')}>
        <div class="card settings-wide">
          <div class="card-head">
            <div class="card-title"><h2>Company profile</h2></div>
          </div>
          <form id="company-form" class="settings-form" novalidate>
            <div class="card-body">
              <div class="form-grid cols-3">
                <div class="field full">
                  <label for="company-name">Company name</label>
                  <input class="input" id="company-name" name="company_name" value="${esc(settings.company_name)}" required>
                </div>
                <div class="field">
                  <label for="company-email">Email</label>
                  <input class="input" id="company-email" name="company_email" type="email" value="${esc(settings.company_email)}" placeholder="hello@company.com">
                </div>
                <div class="field">
                  <label for="company-phone">Phone</label>
                  <input class="input" id="company-phone" name="company_phone" data-phone value="${esc(settings.company_phone)}">
                </div>
                <div class="field">
                  <label for="company-logo">Logo on invoices and receipts</label>
                  <div class="logo-field">
                    <img class="logo-preview" data-logo-preview alt="Company logo" ${settings.company_logo ? `src="${esc(settings.company_logo)}"` : 'hidden'}>
                    <input class="input" id="company-logo" type="file" accept="image/png,image/jpeg,image/webp">
                    <button type="button" class="btn btn-ghost btn-sm" data-logo-remove ${settings.company_logo ? '' : 'hidden'}>Remove</button>
                  </div>
                </div>
                <div class="field full">
                  <label for="company-address">Address</label>
                  <textarea class="input" id="company-address" name="company_address" rows="2" placeholder="Street address&#10;City, State ZIP">${esc(settings.company_address)}</textarea>
                </div>
                <div class="field">
                  <label for="bank-name">Bank</label>
                  <input class="input" id="bank-name" name="bank_name" ${store.user?.is_admin ? '' : 'disabled'} value="${esc(settings.bank_name || '')}" placeholder="Emirates NBD" maxlength="120">
                </div>
                <div class="field">
                  <label for="bank-account-name">Account name</label>
                  <input class="input" id="bank-account-name" name="bank_account_name" ${store.user?.is_admin ? '' : 'disabled'} value="${esc(settings.bank_account_name || '')}" placeholder="Skyline Travels LLC" maxlength="160">
                </div>
                <div class="field">
                  <label for="bank-iban">IBAN</label>
                  <input class="input" id="bank-iban" name="bank_iban" ${store.user?.is_admin ? '' : 'disabled'} value="${esc(settings.bank_iban || '')}" placeholder="AE07 0331 2345 6789 0123 456" maxlength="42" autocomplete="off">
                </div>
                <details class="field full settings-more">
                  <summary>Brand colours and terms on documents</summary>
                  <div class="form-grid">
                <div class="field full">
                  <label for="doc-color-dark">Brand line on documents</label>
                  <div class="doc-color-field">
                    <span class="doc-color-preview" data-doc-color-preview aria-hidden="true"></span>
                    <input class="input" type="color" id="doc-color-dark" name="doc_color_dark" value="${esc(settings.doc_color_dark || '#0b1b2e')}" aria-label="Main colour">
                    <input class="input" type="color" id="doc-color-light" name="doc_color_light" value="${esc(settings.doc_color_light || '#4fb3e8')}" aria-label="Second colour">
                    <button type="button" class="btn btn-ghost btn-sm" data-doc-color-reset>Use Netfare colours</button>
                  </div>
                </div>
                <div class="field full">
                  <label for="invoice-terms-ticket">Terms under ticket invoices</label>
                  <textarea class="input" id="invoice-terms-ticket" name="invoice_terms_ticket" rows="2" maxlength="1000" placeholder="Tickets follow the airline's fare rules; changes and refunds carry airline and service charges.">${esc(settings.invoice_terms_ticket || '')}</textarea>
                </div>
                <div class="field full">
                  <label for="invoice-terms-visa">Terms under visa invoices</label>
                  <textarea class="input" id="invoice-terms-visa" name="invoice_terms_visa" rows="2" maxlength="1000" placeholder="Visa approval is decided by the authorities. Visa fees are not refundable once submitted.">${esc(settings.invoice_terms_visa || '')}</textarea>
                </div>
                <div class="field full">
                  <label for="invoice-terms">Default terms</label>
                  <textarea class="input" id="invoice-terms" name="invoice_terms" rows="2" maxlength="1000" placeholder="Services once delivered are not refundable.">${esc(settings.invoice_terms || '')}</textarea>
                </div>
                  </div>
                </details>
              </div>
            </div>
            <div class="settings-actions">
              <button class="btn btn-primary" type="submit">Save profile</button>
            </div>
          </form>
        </div>

      </div>
      <div ${group('invoicing')}>
        <div class="card settings-wide">
          <div class="card-head">
            <div class="card-title"><h2>Invoicing &amp; ledger defaults</h2></div>
          </div>
          <form id="defaults-form" class="settings-form" novalidate>
            <div class="card-body">
              <div class="form-grid cols-3">
                <div class="field">
                  <label>Currency</label>
                  <div class="readonly-box">
                    <strong>AED</strong>
                    <span>UAE dirham</span>
                  </div>
                </div>
                <div class="field">
                  <label for="terms-days">Payment terms (days)</label>
                  <input class="input" id="terms-days" name="payment_terms_days" type="number" min="0" max="365" step="1" value="${esc(settings.payment_terms_days)}">
                </div>
                <div class="field">
                  <label for="fiscal-month">Fiscal year starts</label>
                  <select class="input" id="fiscal-month" name="fiscal_year_start_month">
                    ${MONTHS.map((month, index) => `<option value="${index + 1}" ${Number(settings.fiscal_year_start_month) === index + 1 ? 'selected' : ''}>${month}</option>`).join('')}
                  </select>
                </div>
                ${store.user?.is_admin ? `
                <div class="field">
                  <label for="books-closed">Books closed through</label>
                  <input class="input" id="books-closed" name="books_closed_through" type="date" max="${todayISO()}" value="${esc(settings.books_closed_through || '')}">
                </div>` : ''}
                <div class="field">
                  <label for="invoice-prefix">Invoice prefix</label>
                  <input class="input" id="invoice-prefix" name="invoice_prefix" value="${esc(settings.invoice_prefix)}" maxlength="12">
                </div>
                <div class="field">
                  <label for="bill-prefix">Bill prefix</label>
                  <input class="input" id="bill-prefix" name="bill_prefix" value="${esc(settings.bill_prefix)}" maxlength="12">
                </div>
                <div class="field">
                  <label for="booking-prefix">Booking prefix</label>
                  <input class="input" id="booking-prefix" name="booking_prefix" value="${esc(settings.booking_prefix || 'BK')}" maxlength="12">
                </div>
                <div class="field">
                  <label for="visa-prefix">Visa prefix</label>
                  <input class="input" id="visa-prefix" name="visa_prefix" value="${esc(settings.visa_prefix || 'VIS')}" maxlength="12">
                </div>
                <div class="field">
                  <label for="receipt-prefix">Receipt prefix</label>
                  <input class="input" id="receipt-prefix" name="receipt_prefix" value="${esc(settings.receipt_prefix || 'RCP')}" maxlength="12">
                </div>
                <div class="field full">
                  <label class="checkbox-row">
                    <input type="checkbox" name="print_prepared_by" ${settings.print_prepared_by === 0 ? '' : 'checked'}>
                    <span><strong>Print "Prepared by"</strong> on invoices, receipts, credit notes and refunds: the name of the staff member who made it, small, at the bottom.</span>
                  </label>
                </div>
              </div>
            </div>
            <div class="settings-actions">
              <button class="btn btn-primary" type="submit">Save defaults</button>
            </div>
          </form>
        </div>
      </div>
      ${store.user?.is_admin ? `<div ${group('users')}>${usersCardHtml()}${recoveryKeyCardHtml()}</div>` : ''}
      <div ${group('system')}>${store.user?.is_admin ? networkCardHtml() + updatesCardHtml() + helpQuestionsCardHtml() : ''}</div>
      <div ${group('backup')}>
        <div class="card admin-only">
          <div class="card-head">
            <div class="card-title"><h2>Data &amp; backup</h2></div>
          </div>
          <div class="card-body">
            <div class="danger-row" style="border-color:var(--border)">
              <div>
                <h4>Backup</h4>
                <div class="cell-sub" data-backup-status></div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <a class="btn btn-secondary btn-sm" href="/api/admin/backup/database" download>${icon('download', 15)} Download .db</a>
                <button class="btn btn-secondary btn-sm" id="local-backup">${icon('file', 15)} Save locally</button>
              </div>
            </div>
            <div class="danger-row" style="border-color:var(--border)">
              <div>
                <h4>Restore</h4>
                <p>${window.netfareBooks ? 'Replaces the books with a backup file. The current books are saved first, and Netfare restarts.' : 'In the Netfare desktop app on the computer that keeps the books: Settings → Restore from backup.'}</p>
              </div>
              ${window.netfareBooks ? `<button class="btn btn-secondary btn-sm" id="restore-backup">${icon('refresh', 15)} Restore from backup…</button>` : ''}
            </div>
            <div class="danger-row" style="border-color:var(--border)">
              <div>
                <h4>Export</h4>
              </div>
              <a class="btn btn-ghost btn-sm" href="/api/admin/backup" download>${icon('download', 15)} Export JSON</a>
            </div>
            <div class="danger-row" style="border-color:var(--border)" data-sample-row hidden>
              <div>
                <h4>Sample data</h4>
              </div>
              <button class="btn btn-secondary btn-sm" id="load-demo">${icon('refresh', 15)} Load</button>
            </div>
          </div>
        </div>

        ${store.user?.is_admin ? backupMirrorCardHtml() : ''}

        <details class="card danger-card admin-only settings-advanced">
          <summary class="card-head">
            <div class="card-title"><h2>Advanced</h2></div>
          </summary>
          <div class="card-body">
            <div class="danger-row">
              <div>
                <h4>Clear all data</h4>
              </div>
              <button class="btn btn-danger btn-sm" id="reset-data">${icon('trash', 15)} Clear</button>
            </div>
          </div>
        </details>

      </div>
      <div ${group('system')}>
        <div class="card">
          <div class="card-head">
            <div class="card-title"><h2>About Netfare</h2></div>
          </div>
          <div class="card-body">
            <img class="about-logo about-logo-light" src="/brand/netfare-logo.svg" alt="Netfare — Invoicing &amp; Books" width="276" height="96">
            <img class="about-logo about-logo-dark" src="/brand/netfare-logo-white.svg" alt="" width="276" height="96">
            <div class="about-list">
              <div><span>Version</span><strong>${esc(store.version || '')}</strong></div>
              <div><span>Storage</span><strong>Local SQLite</strong></div>
              <div><span>Accounting</span><strong>Double-entry</strong></div>
              <div><span>Currency</span><strong>AED</strong></div>
              <div><span>Server</span><strong>127.0.0.1</strong></div>
              <div><span>Website</span><strong><a href="https://shikragroup.com/netfare/" target="_blank" rel="noopener">shikragroup.com/netfare</a></strong></div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  `;

  // The menu shows one group; the choice is remembered on this computer.
  const settingsNav = container.querySelector('.settings-nav');
  slideTile(settingsNav, settingsNav.querySelector('[aria-current="true"]'), { animate: false });
  container.querySelectorAll('[data-settings-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.settingsTab;
      container.querySelectorAll('[data-settings-tab]').forEach((b) => b.setAttribute('aria-current', String(b === button)));
      slideTile(settingsNav, button);
      container.querySelectorAll('[data-settings-group]').forEach((el) => { el.hidden = el.dataset.settingsGroup !== key; });
      try { localStorage.setItem(TAB_KEY, key); } catch { /* private window */ }
    });
  });

  const companyForm = container.querySelector('#company-form');
  // The logo is made small (at most 480 px wide) before it is saved.
  let logo = settings.company_logo || '';
  const preview = companyForm.querySelector('[data-logo-preview]');
  const removeLogo = companyForm.querySelector('[data-logo-remove]');
  const showLogo = () => {
    preview.hidden = !logo;
    removeLogo.hidden = !logo;
    if (logo) preview.src = logo; else preview.removeAttribute('src');
  };
  companyForm.querySelector('#company-logo').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      logo = await shrinkImage(file, 1200);
      showLogo();
    } catch {
      toast('That picture could not be read. Use a PNG or JPG.', 'error');
    }
  });
  removeLogo.addEventListener('click', () => { logo = ''; companyForm.querySelector('#company-logo').value = ''; showLogo(); });

  const colorInputs = ['#doc-color-dark', '#doc-color-light'].map((id) => companyForm.querySelector(id));
  const showColors = () => {
    companyForm.querySelector('[data-doc-color-preview]').style.background = `linear-gradient(90deg, ${colorInputs[0].value} 0 70%, ${colorInputs[1].value} 70% 100%)`;
  };
  colorInputs.forEach((input) => input.addEventListener('input', showColors));
  companyForm.querySelector('[data-doc-color-reset]').addEventListener('click', () => {
    [colorInputs[0].value, colorInputs[1].value] = ['#0b1b2e', '#4fb3e8'];
    showColors();
  });
  showColors();

  companyForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = companyForm.querySelector('button[type="submit"]');
    const values = new FormData(companyForm);
    button.disabled = true;
    try {
      const updated = await api.put('/settings', {
        company_name: values.get('company_name'),
        company_email: values.get('company_email'),
        company_phone: values.get('company_phone'),
        company_address: values.get('company_address'),
        company_logo: logo,
        // Netfare's own colours are kept as empty, so a later change of default follows.
        doc_color_dark: values.get('doc_color_dark') === '#0b1b2e' ? '' : values.get('doc_color_dark'),
        doc_color_light: values.get('doc_color_light') === '#4fb3e8' ? '' : values.get('doc_color_light'),
        bank_name: values.get('bank_name'),
        bank_account_name: values.get('bank_account_name'),
        bank_iban: values.get('bank_iban'),
        invoice_terms: values.get('invoice_terms'),
        invoice_terms_ticket: values.get('invoice_terms_ticket'),
        invoice_terms_visa: values.get('invoice_terms_visa'),
      });
      store.settings = updated;
      window.dispatchEvent(new Event('meta-changed'));
      toast('Company profile saved');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });

  const defaultsForm = container.querySelector('#defaults-form');
  defaultsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = defaultsForm.querySelector('button[type="submit"]');
    const values = new FormData(defaultsForm);
    button.disabled = true;
    try {
      const updated = await api.put('/settings', {
        payment_terms_days: Number(values.get('payment_terms_days')) || 0,
        fiscal_year_start_month: Number(values.get('fiscal_year_start_month')) || 1,
        invoice_prefix: values.get('invoice_prefix'),
        bill_prefix: values.get('bill_prefix'),
        booking_prefix: values.get('booking_prefix'),
        visa_prefix: values.get('visa_prefix'),
        receipt_prefix: values.get('receipt_prefix'),
        print_prepared_by: values.get('print_prepared_by') === 'on',
        ...(store.user?.is_admin ? { books_closed_through: values.get('books_closed_through') || '' } : {}),
      });
      store.settings = updated;
      window.dispatchEvent(new Event('meta-changed'));
      toast('Defaults saved');
      render(container);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });

  if (store.user?.is_admin) {
    bindUsersCard(container);
    bindRecoveryKeyCard(container);
    bindNetworkCard(container);
    bindUpdatesCard(container);
    bindBackupMirrorCard(container);
    bindHelpQuestionsCard(container);
  }
  // Without Edit rights for company settings the forms are read-only.
  if (!can('settings', 'edit')) {
    container.querySelectorAll('#company-form, #defaults-form').forEach((form) => {
      form.querySelectorAll('input, select, textarea, button[type="submit"]').forEach((field) => { field.disabled = true; });
    });
  }

  // When the last backup was made; red when it failed or is two days old.
  api.get('/admin/backups/status').then((status) => {
    const line = container.querySelector('[data-backup-status]');
    if (!line) return;
    const days = status.latest_at ? Math.floor((Date.now() - Date.parse(status.latest_at)) / 86_400_000) : null;
    const late = status.enabled && (status.failure || days == null || days >= 2);
    line.textContent = status.failure ? `Automatic backup failed: ${status.failure.message}`
      : status.latest_at ? `Last backup ${new Date(status.latest_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`
        : 'No backup yet';
    line.classList.toggle('amount-due', Boolean(late));
  }).catch(() => { /* staff cannot read backups */ });

  // The desktop app asks for the file and confirms; on an office computer it says to use the main one.
  container.querySelector('#restore-backup')?.addEventListener('click', () => window.netfareBooks.restore());
  container.querySelector('#local-backup').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const backup = await api.post('/admin/backup', {});
      toast(`Backup saved: ${backup.name}`);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });

  // Sample data is offered only to empty books (the server refuses it otherwise).
  if (store.user?.is_admin) {
    api.get('/admin/demo').then(({ allowed }) => {
      const row = container.querySelector('[data-sample-row]');
      if (row) row.hidden = !allowed;
    }).catch(() => {});
  }

  container.querySelector('#load-demo').addEventListener('click', async () => {
    const confirmed = await confirmDialog({
      title: 'Load sample data?',
      message: 'This fills an empty ledger with a demo studio, invoices, bills and payments. It cannot be loaded if you already have transactions.',
      confirmLabel: 'Load sample data',
      danger: false,
    });
    if (!confirmed) return;
    try {
      await api.post('/admin/demo', {});
      await refreshMeta();
      window.dispatchEvent(new Event('meta-changed'));
      toast('Sample data loaded');
      location.hash = '#/dashboard';
    } catch (error) {
      toast(error.message, 'error');
    }
  });

  container.querySelectorAll('[data-theme-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.themeChoice;
      applyTheme(next);
      toast({ auto: 'Auto: follows your computer', dark: 'Dark mode on', light: 'Light mode on' }[next]);
    });
  });

  container.querySelectorAll('[data-menu-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = setMenuMode(button.dataset.menuChoice);
      container.querySelectorAll('[data-menu-choice]').forEach((choice) => {
        const active = choice.dataset.menuChoice === next;
        choice.classList.toggle('is-selected', active);
        choice.setAttribute('aria-pressed', String(active));
      });
      toast(next === 'top' ? 'Menu moved to the top' : 'Menu moved to the side');
    });
  });

  container.querySelector('#reset-data').addEventListener('click', () => {
    openModal({
      title: 'Clear all data?',
      subtitle: 'This permanently removes your transactions.',
      size: 'modal-sm',
      danger: true,
      submitLabel: 'Clear all data',
      body: `
        <p class="confirm-text">Every customer, supplier, invoice, bill, payment and journal entry will be deleted. Your chart of accounts and settings stay in place.</p>
        <div class="field" style="margin-top:16px">
          <label for="reset-confirm">Type <strong>RESET</strong> to confirm</label>
          <input class="input" id="reset-confirm" name="confirm" autocomplete="off" placeholder="RESET">
        </div>
      `,
      async onSubmit(form) {
        const values = new FormData(form);
        if (values.get('confirm') !== 'RESET') throw new Error('Type RESET exactly to confirm');
        await api.post('/admin/reset', { confirm: 'RESET' });
        await refreshMeta();
        window.dispatchEvent(new Event('meta-changed'));
        toast('All transaction data cleared');
        location.hash = '#/dashboard';
      },
    });
  });

  return () => {};
}

// The part of a logo that is not empty: clear or white edges around it are
// cut off, so the logo starts on the same edge as the address under it.
function inkBox(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  let left = width; let right = -1; let top = height; let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const empty = data[i + 3] < 16 || (data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245);
      if (empty) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? { x: 0, y: 0, w: width, h: height } : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

// The logo prints about 2.3 inches wide, so up to 1,200 pixels keeps it
// sharp on paper and in a zoomed PDF. A PNG that is too large for the books
// is made narrower first (it keeps a clear background); JPG is the last step.
function shrinkImage(file, maxWidth) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const box = inkBox(image);
      const draw = (width) => {
        const scale = Math.min(1, width / box.w);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(box.w * scale));
        canvas.height = Math.max(1, Math.round(box.h * scale));
        const context = canvas.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, box.x, box.y, box.w, box.h, 0, 0, canvas.width, canvas.height);
        return canvas;
      };
      let canvas;
      for (const width of [maxWidth, 900, 600]) {
        canvas = draw(width);
        const png = canvas.toDataURL('image/png');
        if (png.length < 390_000) {
          URL.revokeObjectURL(image.src);
          return resolve(png);
        }
      }
      URL.revokeObjectURL(image.src);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    image.onerror = reject;
    image.src = URL.createObjectURL(file);
  });
}
