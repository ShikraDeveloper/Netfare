import { api } from '../api.js';
import { centsToInput, esc, fmtMoney, openModal, optionsHtml, todayISO, toast, toCents } from '../ui.js';
import { billRowsHtml, openBills } from './pay-supplier.js';

// Set off: a customer who is also a supplier. What they owe us (invoices,
// deposits already with the supplier) and what we owe them (bills) cancel
// out for the same amount. No cash or bank moves (services/set-offs.js).
export async function openSetOff(customer, invoices, onDone) {
  const [vendors, dueDeposits] = await Promise.all([
    api.get('/vendors'),
    api.get('/visa-deposits', { customer_id: customer.id, status: 'due' }).catch((error) => {
      toast(`Deposits are not listed: ${error.message}`, 'error');
      return [];
    }),
  ]);
  // Only a deposit already with the supplier (owed) can be set off.
  const owed = dueDeposits.filter((deposit) => deposit.owed_cents > 0);
  const theirRows = [
    ...invoices.map((invoice) => `
      <tr>
        <td><div class="cell-main">${esc(invoice.number)}</div><div class="cell-sub">${esc([invoice.visa_number, invoice.applicant_name, invoice.booking_number].filter(Boolean).join(' · ') || invoice.issue_date)}</div></td>
        <td class="num">${fmtMoney(invoice.balance_cents)}</td>
        <td class="num" style="width:150px"><input class="input" type="number" min="0" step="0.01" inputmode="decimal"
          data-invoice="${invoice.id}" data-due="${invoice.balance_cents}" value="${centsToInput(invoice.balance_cents)}" aria-label="Amount for ${esc(invoice.number)}"></td>
      </tr>`),
    ...owed.map((deposit) => `
      <tr>
        <td><div class="cell-main">${esc(deposit.number)} · Deposit due</div><div class="cell-sub">${esc([deposit.visa_number, deposit.applicant_name].filter(Boolean).join(' · '))}</div></td>
        <td class="num">${fmtMoney(deposit.owed_cents)}</td>
        <td class="num" style="width:150px"><input class="input" type="number" min="0" step="0.01" inputmode="decimal"
          data-deposit="${deposit.id}" data-due="${deposit.owed_cents}" value="${centsToInput(deposit.owed_cents)}" aria-label="Amount for ${esc(deposit.number)}"></td>
      </tr>`),
  ].join('');
  if (!theirRows) {
    toast(`${customer.name} owes nothing to set off`);
    return;
  }
  openModal({
    title: 'Set off with supplier',
    size: 'modal-md',
    body: `<div class="form-grid">
      <div class="field"><label for="so-vendor">Supplier</label>
        <select class="input" id="so-vendor" required>${optionsHtml(vendors.filter((v) => v.is_active !== 0), { placeholder: 'Choose the supplier…', labelKey: (v) => v.name })}</select></div>
      <div class="field"><label for="so-date">Date</label><input class="input" id="so-date" type="date" value="${todayISO()}" required></div>
      <div class="field full">
        <label>What ${esc(customer.name)} owes us</label>
        <div class="table-wrap"><table class="data compact">
          <thead><tr><th scope="col">Invoice</th><th scope="col" class="num">Due</th><th scope="col" class="num">Set off</th></tr></thead>
          <tbody>${theirRows}</tbody>
        </table></div>
      </div>
      <div class="field full"><label>What we owe the supplier</label><div id="so-bills"></div></div>
      <div class="field full" id="so-total" aria-live="polite" style="font-size:13px"></div>
    </div>`,
    submitLabel: 'Set off',
    onMount(overlay) {
      const vendorSelect = overlay.querySelector('#so-vendor');
      const billsBox = overlay.querySelector('#so-bills');
      const total = overlay.querySelector('#so-total');
      const theirs = () => [...overlay.querySelectorAll('[data-invoice], [data-deposit]')].reduce((sum, input) => sum + toCents(input.value || 0), 0);
      const ours = () => [...overlay.querySelectorAll('[data-bill-share]')].reduce((sum, input) => sum + toCents(input.value || 0), 0);
      const owedTo = () => [...overlay.querySelectorAll('[data-bill-share]')].reduce((sum, input) => sum + Number(input.dataset.due), 0);
      const sync = () => {
        const [a, b] = [theirs(), ours()];
        total.innerHTML = a === b && a > 0
          ? `<strong>Set off ${fmtMoney(a)}</strong> · ${esc(customer.name)} still owes ${fmtMoney(invoices.reduce((s, i) => s + i.balance_cents, 0) + owed.reduce((s, d) => s + d.owed_cents, 0) - a)} · we still owe ${fmtMoney(owedTo() - b)}`
          : `<span style="color:var(--red)">Their side ${fmtMoney(a)} and the bills ${fmtMoney(b)} must be the same.</span>`;
      };
      // The bills take the customer's side, oldest first.
      const shareOut = () => {
        let rest = theirs();
        for (const input of overlay.querySelectorAll('[data-bill-share]')) {
          const share = Math.max(0, Math.min(rest, Number(input.dataset.due)));
          input.value = share ? centsToInput(share) : '';
          rest -= share;
        }
        sync();
      };
      vendorSelect.addEventListener('change', async () => {
        billsBox.innerHTML = vendorSelect.value ? billRowsHtml(await openBills(vendorSelect.value)) : '';
        billsBox.querySelectorAll('[data-bill-share]').forEach((input) => input.addEventListener('input', sync));
        // Their side cut to what we owe: invoices first, then deposits (a part of one is fine).
        let room = owedTo();
        for (const input of overlay.querySelectorAll('[data-invoice], [data-deposit]')) {
          const take = Math.min(room, Number(input.dataset.due));
          input.value = take > 0 ? centsToInput(take) : '';
          room -= Math.max(0, take);
        }
        shareOut();
      });
      overlay.querySelectorAll('[data-invoice], [data-deposit]').forEach((input) => input.addEventListener('input', shareOut));
      sync();
    },
    async onSubmit(form) {
      const pick = (selector, key) => [...form.querySelectorAll(selector)]
        .map((input) => ({ [key]: Number(input.dataset[key === 'bill_id' ? 'billShare' : 'invoice']), amount_cents: toCents(input.value || 0) }))
        .filter((row) => row.amount_cents > 0);
      const invoiceRows = pick('[data-invoice]', 'invoice_id');
      const billRows = pick('[data-bill-share]', 'bill_id');
      // A deposit may be set off in part; the rest stays owed.
      const deposits = [...form.querySelectorAll('[data-deposit]')]
        .map((input) => ({ deposit_id: Number(input.dataset.deposit), amount_cents: toCents(input.value || 0) }))
        .filter((row) => row.amount_cents > 0);
      const amount = billRows.reduce((sum, row) => sum + row.amount_cents, 0);
      if (!form.querySelector('#so-vendor').value) throw new Error('Choose the supplier');
      if (!amount) throw new Error('Choose the bills to set off');
      const result = await api.post('/advances/set-off', {
        customer_id: customer.id,
        vendor_id: Number(form.querySelector('#so-vendor').value),
        date: form.querySelector('#so-date').value,
        amount_cents: amount,
        invoices: invoiceRows,
        deposits,
        bills: billRows,
      });
      toast(`Set off ${fmtMoney(amount)} · ${[result.receipt.number, result.supplier_payment.number].filter(Boolean).join(' and ')}`);
      onDone(result);
    },
  });
}
