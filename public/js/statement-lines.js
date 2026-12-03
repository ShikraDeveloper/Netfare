import { esc, fmtDate, fmtMoney } from './ui.js';

// A statement line is one row per document. Its particulars are two short
// lines: who it was for on top (name and nationality), and below the passport,
// visa type and days, or the PNR and ticket. Customer statements carry the
// passport masked; supplier statements (ours) in full, with the customer.
const shortRef = (number) => String(number || '').replace(/-\d{4}-/, '-');
const titleCase = (value) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : '');

// "INV-0011, 0012": invoice numbers a receipt paid, without repeating the prefix.
function documentList(numbers) {
  return numbers.map((number, i) => (i ? shortRef(number).replace(/^[A-Z]+-/, '') : shortRef(number))).join(', ');
}

// A customer's deposit: received in one go, or each part and what is still due.
function depositPaid(deposit) {
  const { steps, amount_cents: amount, due_cents: due } = deposit;
  const when = (date) => fmtDate(date, { short: true });
  const parts = steps.length === 1 && steps[0].amount_cents === amount
    ? [`received ${when(steps[0].date)}`]
    : steps.map((s) => `${fmtMoney(s.amount_cents)} ${s.method}, ${when(s.date)}`);
  return [...parts, due ? `${fmtMoney(due)} due` : ''].filter(Boolean).join(' · ') || 'not received yet';
}

export function particulars(row, kind) {
  const { booking, visa } = row;
  const customer = kind === 'vendor' ? row.customer_name : '';
  const ref = row.supplier_ref ? `Ref ${row.supplier_ref}` : '';
  if (visa && visa.applicant_name) {
    // A deposit's own bill names its visa; a visa's bill lists its deposit under it.
    if (row.deposit_number) {
      return { top: [`Security deposit ${row.deposit_number}`, visa.applicant_name], sub: [visa.number, customer, ref] };
    }
    // Deposit bills folded into this line (visa + deposit), or deposits paid another way.
    const folded = row.folded_deposits || [];
    const other = (visa.deposits || []).filter((d) => !folded.some((f) => f.number === d.number));
    const list = [
      ...(folded.length ? [{ text: 'Visa', detail: fmtMoney(row.visa_amount_cents) }] : []),
      ...folded.map((d) => ({ text: `+ Security deposit ${d.number}`, detail: `${fmtMoney(d.amount_cents)} · ${fmtDate(d.date, { short: true })}` })),
      ...other.map((d) => ({ text: `Security deposit ${d.number}`, detail: `${fmtMoney(d.amount_cents)} · ${d.steps ? depositPaid(d) : d.bill_number ? `on account, ${d.bill_number}` : d.method || 'paid'}` })),
    ];
    return {
      top: [visa.applicant_name, visa.nationality],
      sub: [kind === 'vendor' ? visa.passport : visa.passport_masked, titleCase(visa.visa_type),
        Number(visa.duration_days) > 0 ? `${visa.duration_days} days` : '', customer, ref],
      list,
      listLabel: folded.length + other.length === 1 ? '1 deposit' : `${folded.length + other.length} deposits`,
    };
  }
  if (booking) {
    const passengers = booking.passengers || [];
    const ticketList = passengers.map((p) => p.ticket).filter(Boolean);
    // Several passengers or tickets: the first +N on the line, each one in the
    // list under it (open on screen, always printed).
    const group = passengers.length > 1 || ticketList.length > 1;
    const tickets = group ? (ticketList.length ? `${ticketList[0]}${ticketList.length > 1 ? ` +${ticketList.length - 1}` : ''}` : '') : ticketList.join(', ');
    const known = booking.pnr || tickets;
    const dates = booking.travel_date ? `${fmtDate(booking.travel_date, { short: true })}${booking.return_date ? ` – ${fmtDate(booking.return_date, { short: true })}` : ''}` : '';
    const ids = kind === 'vendor'
      ? [tickets ? `Ticket ${tickets}` : '', booking.pnr ? `PNR ${booking.pnr}` : '']
      : [booking.pnr ? `PNR ${booking.pnr}` : '', group ? booking.destination : (tickets ? `Ticket ${tickets}` : '')];
    return {
      top: [passengers.length ? `${passengers[0].name}${passengers.length > 1 ? ` +${passengers.length - 1}` : ''}` : booking.destination],
      sub: [...(known ? ids : [passengers.length ? booking.destination : '', dates]), customer, ref],
      list: group ? passengers.map((p) => ({ text: p.name, detail: p.ticket ? `Ticket ${p.ticket}` : '' })) : [],
      listLabel: `${passengers.length} passengers`,
    };
  }
  switch (row.kind) {
    case 'invoice': {
      const items = row.items || [];
      const what = items.length ? `${items[0].description}${items.length > 1 ? ` +${items.length - 1}` : ''}` : 'Invoice';
      // A service for someone else names that person, as the invoice does.
      return row.beneficiary?.name
        ? { top: [row.beneficiary.name, row.beneficiary.nationality], sub: [what, row.related ? `Cancelled by ${row.related}` : ''] }
        : { top: [what], sub: [row.related ? `Cancelled by ${row.related}` : ''] };
    }
    case 'bill': return { top: [row.first_item ? `${row.first_item}${row.item_count > 1 ? ` +${row.item_count - 1}` : ''}` : 'Bill'], sub: [ref] };
    case 'receipt': return { top: [row.method], sub: [documentList(row.allocations.map((share) => share.invoice))] };
    case 'payment': return { top: [kind === 'vendor' ? `Paid · ${row.method}` : row.method], sub: [row.related] };
    case 'credit_note': return { top: [row.status === 'opening' ? 'Opening balance owed to you' : 'Credit note'], sub: [] };
    case 'cancellation': return { top: ['Cancelled'], sub: [`${row.related} reversed`] };
    case 'cancellation_charge': return { top: ['Cancellation charges'], sub: [] };
    case 'refund': return { top: [kind === 'vendor' ? 'Supplier refund' : 'Refund'], sub: [row.method, row.related] };
    case 'deposit': return paidLines(row, kind, 'Top-up', row.method);
    case 'supplier_payment': return paidLines(row, kind, `Paid · ${row.method}`, row.related);
    case 'deposit_return': return { top: ['Withdrawal'], sub: [row.method] };
    case 'supplier_credit': return { ...paidLines(row, kind, 'Supplier credit', row.note_detail || row.related, 'Adjusted'), top: ['Supplier credit', row.note] };
    case 'credit_refund': return { top: ['Refund received'], sub: [row.method] };
    default: return { top: [row.description], sub: [] };
  }
}

// A top-up or one payment for several bills, with the bills it paid (and,
// for a top-up, any withdrawal or visa deposit) listed under it, as a
// receipt lists the invoices it paid.
function paidLines(row, kind, title, first, verb = 'Paid') {
  const paid = row.paid || [];
  const bills = [...new Set(paid.filter((use) => use.kind === 'bill').map((use) => use.number))];
  const list = paid.map((use) => {
    if (use.kind !== 'bill') {
      return { text: use.kind === 'withdrawal' ? `Withdrawal${use.number ? ` ${use.number}` : ''}` : `Visa deposit ${use.number}`, detail: fmtMoney(use.amount_cents) };
    }
    const lines = use.bill ? particulars({ kind: 'bill', ...use.bill }, kind) : { top: [] };
    return {
      text: [shortRef(use.number), lines.top[0], use.bill?.customer_name].filter(Boolean).join(' · '),
      detail: `${fmtMoney(use.amount_cents)}${use.part ? ' · part' : ''}`,
    };
  });
  return {
    top: [title],
    sub: [first, bills.length ? `${verb} ${documentList(bills)}` : ''],
    list,
    listLabel: bills.length === paid.length ? `${bills.length} ${bills.length === 1 ? 'bill' : 'bills'}` : `Paid for ${paid.length}`,
  };
}

// A list under a line (a group booking's passengers, the bills a top-up
// paid), one row each: folded on screen until its button opens it, always
// printed.
export function listToggleHtml(lines, index) {
  return lines.list?.length
    ? ` <button type="button" class="statement-pax-toggle no-print" data-statement-pax="${index}" aria-expanded="false">${esc(lines.listLabel)}</button>`
    : '';
}

export function listRowsHtml(lines, index, colspan = 4) {
  return (lines.list || []).map((item) => `
    <tr class="statement-pax" data-pax-of="${index}" hidden>
      <td></td><td></td>
      <td colspan="${colspan}"><div class="statement-pax-line"><span>${esc(item.text)}</span>${item.detail ? `<span>${esc(item.detail)}</span>` : ''}</div></td>
    </tr>`).join('');
}

export function bindListToggles(container) {
  container.querySelectorAll('[data-statement-pax]').forEach((button) => {
    button.addEventListener('click', () => setListOpen(container, button, button.getAttribute('aria-expanded') !== 'true'));
  });
}

function setListOpen(container, button, open) {
  button.setAttribute('aria-expanded', String(open));
  button.closest('tr').classList.toggle('open', open);
  container.querySelectorAll(`[data-pax-of="${button.dataset.statementPax}"]`).forEach((line) => { line.hidden = !open; });
}

// The Details switch: off, each line is just who it was for; on, the second
// line (passport, visa type, PNR, ticket, customer) and the lists under the
// lines show too, on screen and on paper. The choice is remembered on this computer.
const DETAILS_KEY = 'netfare.statementDetails';

export function detailsSwitchHtml() {
  let on = false;
  try { on = localStorage.getItem(DETAILS_KEY) === '1'; } catch { /* private window */ }
  return `<label class="checkbox-row statement-details-switch no-print"><input type="checkbox" data-statement-details ${on ? 'checked' : ''}><span>Details</span></label>`;
}

export function bindDetailsSwitch(container) {
  const box = container.querySelector('[data-statement-details]');
  if (!box) return;
  // On, every list under a line (bills, passengers, deposits) opens too, as on paper.
  const apply = () => {
    container.querySelectorAll('.statement-table, .stmt-items').forEach((table) => table.classList.toggle('statement-compact', !box.checked));
    container.querySelectorAll('[data-statement-pax]').forEach((button) => setListOpen(container, button, box.checked));
  };
  box.addEventListener('change', () => {
    apply();
    try { localStorage.setItem(DETAILS_KEY, box.checked ? '1' : '0'); } catch { /* private window */ }
  });
  apply();
}
