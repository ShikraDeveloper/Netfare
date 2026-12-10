# Ledgerly change log

This is the running record of changes made to Ledgerly. Start each new session here, read the latest entry, and append a new entry for every future change.

## How to use this file

- Keep entries in date order, newest date at the bottom.
- Record the commit hash, time, what changed, key files, and verification.
- Do not rewrite old entries; add a correction note if something changes later.
- Never point tests or the review server at the live `data/accounting.db`. Use a disposable `LEDGERLY_DATA_DIR`.
- Run `npm run check`, `npm test`, and `npm run test:e2e` before committing.

---

## 2026-10-22

### End-of-day status

- **HEAD:** `84a516d Show visa applicant and items on customer statements`
- **Working tree:** clean
- **Checks:** `npm run check` passed 138 files; `npm test` passed 66 tests; `npm run test:e2e` passed 14 tests
- **Live database:** `data/accounting.db` untouched (size `417792`, mtime `2026-10-21 13:09:49`)
- **Visual checks:** customer statement at 846px, 390px mobile, and print; vendor statement checked with no applicant/item artifacts

### Today's commits

| Time | Commit | Change |
| --- | --- | --- |
| 14:51 | `ca00c5b` | Distinguish customer and visitor visa applicants |
| 16:03 | `150de02` | Add cascading void workflows and audit log |
| 16:20 | `0e87806` | Add Visa Agent supplier portal type with safe migration |
| 16:41 | `02428d9` | Show visitor visa applicant details on invoices |
| 16:50 | `ebb1a33` | Add visa duration in days |
| 17:12 | `c9ab6fc` | Show visa applicant on portal statements |
| 17:41 | `a1a1e2e` | Polish customer statements |
| 18:24 | `84a516d` | Show visa applicant and items on customer statements |

### 1. Customer vs visitor visa applicants — `ca00c5b` (14:51)

- Added `visa_applications.applicant_is_customer` with a migration that classifies legacy rows once.
- Visa editor now has **This visa is for someone else**:
  - Off: applicant name follows the selected customer and is read-only.
  - On: visitor name becomes required, with passport and nationality details.
- Server normalizes the flag and still supports older callers that do not send it.
- Customer invoice still belongs to the paying customer; the visitor is stored as the applicant.
- Added unit, hardening, and browser coverage.

Key files: `server/schema.js`, `server/migrations.js`, `server/services/visas.js`, `public/js/views/visas.js`.

### 2. Cascading void workflows and audit log — `150de02` (16:03)

- Every financial void now requires remarks and retains the original record.
- Voiding a document cascades through linked payments, refunds, credit applications, supplier credits, advances, and journal entries.
- Portal top-ups, refunds, and credits can be voided, with historical wallet-balance checks.
- Added a searchable **System → Audit log** page with entity, amount, remarks, action, and timestamp.
- Added void actions/routes across invoices, bills, credits, supplier credits, advances, openings, reconciliations, cheques, journals, and portals.
- Added `audit_logs` table, void metadata columns, indexes, and route/API coverage.

Key files: `server/services/audit.js`, `server/routes/audit-logs.js`, `public/js/views/audit-logs.js`, plus the void service/route changes.

### 3. Visa Agent supplier portal type — `0e87806` (16:20)

- Added `visa_agent` to allowed supplier portal types.
- Added a safe migration that rebuilds the `supplier_portals` table while preserving IDs and wallet references.
- Updated portal UI labels, dashboard/report labels, and README wording.
- Added migration and browser coverage.

Key files: `server/migrations.js`, `server/schema.js`, `server/services/portals/common.js`, `public/js/views/portals.js`.

### 4. Visitor applicant details on invoices — `02428d9` (16:41)

- Invoice detail API now attaches linked visa fields when `visa_id` exists.
- Visitor visa invoices show a separate **Visa applicant** panel with:
  - applicant name
  - nationality
  - passport number and expiry
  - date of birth when present
  - visa number, destination/type, and embassy reference
- The invoice **Bill To** remains the paying customer.
- Added responsive and print styles, plus unit and browser tests.

Key files: `server/services/invoices.js`, `public/js/views/invoice-detail.js`, `public/css/styles.css`.

### 5. Visa duration in days — `ebb1a33` (16:50)

- Added optional `visa_applications.duration_days`.
- Duration accepts whole days from 1 to 3650; blank/0 means not fixed.
- Duration appears in the visa list, visa detail, invoice terms, and applicant panel.
- Added migration, server validation, demo data, and tests.

Key files: `server/schema.js`, `server/migrations.js`, `server/services/visas.js`, `public/js/views/visas.js`, `public/js/views/visa-detail.js`.

### 6. Visa applicant on portal statements — `c9ab6fc` (17:12)

- Portal lifecycle now joins the linked visa applicant onto wallet settlements and open bills.
- Portal detail shows `Visa ... · Applicant: ... · nationality · passport` for visa-linked rows.
- Added unit and browser coverage.

Key files: `server/services/portals/lifecycle.js`, `public/js/views/portal-detail.js`.

### 7. Customer statement polish — `a1a1e2e` (17:41)

- Added statement KPI cards: opening balance, invoiced, received, and amount due.
- Added **This month**, **This year**, and **All time** presets with active state.
- Added clean transaction titles, coloured status dots, due/method detail lines, and zero-value dashes.
- Added settled/payment-due/credit status badge and improved statement footer.
- Added explicit table columns, responsive rules, and print styling.
- Added browser coverage for summary cards, presets, and clean ledger rows.

Key files: `public/js/views/statement.js`, `public/css/styles.css`.

### 8. Invoice items + visa applicant on customer statements — `84a516d` (18:24)

- Customer statement service now enriches invoice rows with:
  - `items`: invoice line descriptions, quantity, unit price, and amount
  - `visa`: linked applicant and visa details when the invoice came from a visa
- Customer statement invoice rows now show:
  - up to 3 item lines, then `+N more item(s)`
  - a separate **Visa applicant** card with Visitor/Customer tag, name, nationality, passport, expiry, DOB when present, and visa number/type/destination/duration/reference
- Bill To remains the paying customer.
- Vendor statement rows are unchanged and show no applicant/item artifacts.
- Tightened statement table spacing and kept print/light/mobile behaviour intact.
- Added unit coverage for statement enrichment and browser coverage for applicant/item display.

Key files: `server/services/statements.js`, `public/js/views/statement.js`, `public/css/styles.css`, `test/visas.test.js`, `test/e2e/browser.test.js`.

---

## Next session

1. Start from `84a516d`.
2. Read the latest entry above and run the full check suite.
3. Use a disposable database for review; never modify live `data/accounting.db`.
4. Append the next change under a new date heading in this file before committing.

---

## 2026-10-24

### Phase 1 — Settlements hub and cross-document clarity — code commit `49b3f93`

- Grouped Cancellations, Refunds, and Credit notes under a new **Settlements** navigation group. The three accounting documents remain separate.
- Added clearer page titles, settlement/status badges, and source badges:
  - Cancellations: **Cancellations & settlements**, refund-due count, settlement column.
  - Refunds: **Customer & supplier refunds**, source badge and source link, payment-refund-only warning.
  - Credit notes: **Credit notes & customer credits**, cancellation/standalone source badge and filter, issued/partially applied/fully applied status badges.
- Added cross-links:
  - Credit detail → source cancellation, plus a plain-language accounting explanation.
  - Cancellation detail → original invoice.
  - Invoice detail → source cancellation, using a read-only lookup in `getInvoice`.
  - Refund list → source cancellation, invoice, bill, or supplier credit where a detail route exists.
- Added a live cancellation settlement preview: money held, charges, refund due, shortfall invoice, supplier credits, retained supplier cost, and an explanatory note.
- Added a credit-note warning when the selected customer has an open cancellation refund, plus a standalone-credit accounting note.
- Added a refund warning that the form only handles invoice/bill payment refunds; cancellation and advance refunds stay on their source screens.
- No changes to cancellation/refund/credit-note tables, posting rules, or the AED-only, no-VAT setup.

Key files: `public/js/app.js`, `public/js/views/cancellation-modal.js`, `public/js/views/cancellations.js`, `public/js/views/refunds.js`, `public/js/views/refund-modal.js`, `public/js/views/credits.js`, `public/js/views/credit-detail.js`, `public/js/views/cancellation-detail.js`, `public/js/views/invoice-detail.js`, `server/services/invoices.js`, `public/css/styles.css`, `public/css/theme.css`, `README.md`.

Verification:

- `npm run check`: 138 JavaScript files syntax OK.
- `npm test`: 66 tests passed.
- `npm run test:e2e`: 14 tests passed.
- Manual disposable-DB pass on `127.0.0.1:4180`: created cancellation `CNC-2026-0001`, cancellation credit `CR-2026-0001`, and cancellation refund `REF-2026-0001`; verified the Settlements nav, cancellation preview, source badges/links/filters, credit warning, refund warning, invoice cancellation action, and the live recovered data at `127.0.0.1:4173`.
- Live `data/accounting.db` was not modified.

### Backup warning — code commit `f7f7195`

- **Why:** The user asked how to make the app more stable and faster, and said "Haan, dono karo" to the plan. Speed was measured first: every screen answers in under 20 ms, even on a 2-year book, so nothing was changed for speed. Automatic backup failures were only written to the log, so a broken backup went unnoticed.
- **What:** Settings shows "Last backup <date and time>", "Automatic backup failed: <reason>" or "No backup yet" under Backup, in red when the backup failed, there is none yet, or the last one is 2 or more days old (only when automatic backups are on). The admin's Today box gets a red Backups line for the same three cases, linking to Settings; staff do not see it. New route `GET /api/admin/backups/status`; a working backup clears the remembered failure.
- **Checked:** `test/backup-status.test.js` (no backup, fresh, 3 days old, staff, failure then recovery); `test/pending.test.js` turns automatic backups off, since its empty-books case now would show "No backup yet". The demo shows "Last backup" in Settings. `npm test` 365, `npm run test:e2e` 44 passed.

### Large photos made smaller before upload — code commit `6533670`

- **Why:** Same request. Attachments are stored inside the database: on the user's books 7 files were 5.3 MB of the 6.2 MB file, and every backup copies them again.
- **What:** a JPEG, PNG or WebP photo over 1600 px or 500 KB is redrawn in the browser at most 1600 px on its longest side as a JPG (quality 0.85, white background) before upload; the name becomes `.jpg`. PDFs and other files are unchanged, and the original is kept if the result would not be smaller.
- **Not done:** attachments already in the books are not shrunk.
- **Checked:** a new browser test uploads a 2000 × 1500 photo-like PNG of several MB and finds a `.jpg` under a third of the size. Tests as above.
- **Not pushed or released.**

### Desktop app: a message instead of vanishing on an unexpected error — code commit `324fecd`

- **Why:** Item 4 of the stability plan; the user said "3 and 4". Inside the desktop app the server's `uncaughtException` handler closes the books and exits within 1.5 s, so the app just disappeared.
- **What:** `desktop/main.js` registers its own handler before the server starts, so "Netfare ran into a problem and will close" shows first (books are safe; the error to send to support); after OK the server closes the books as before. A crashed window (`render-process-gone`) says "The Netfare window stopped and will reload" and reloads instead of staying blank.
- **Checked:** the dev desktop app with throwaway books on port 4398: a thrown error showed the message with the error, then the app exited with code 1; a forced window crash showed its message and the login screen came back after the reload. Not added to the release smoke test (it would close the app mid-test).
- **Item 3 (the stuck `v1.0.18` tag):** not done; deleting the remote tag was blocked by the permission check. Its run 43097815041 has been queued since 2026-11-11 with no release; the user can delete the tag themselves.
- **Not pushed or released.**

### Dashboard: the Cash card shows what it is made of — code commit `20c1488`

- **Why:** On the user's books the Cash card showed 1,589.09 while the bank page showed 889.09 and Cash 0; the difference was 700 of card / payment-link money in 1030 not yet settled into the bank. The user asked that clicking the card shows the details.
- **What:** clicking Cash opens a box with each money account and its balance (Cash 1000, banks, Petty Cash, Card & Payment Link Clearing 1030) and the total, which equals the card. Under 1030, "Not yet in the bank" and each waiting payment (date, customer, payment number, amount). Bank and cash lines link to Banking, 1030 to Card settlements; a link closes the box. Without the script the card still opens Banking. The dashboard API adds `cash_accounts` and `card_waiting`; `cash_cents`, `cash_only_cents` and `bank_cents` are the same as before, now added up from one query.
- **Checked:** a new test in `test/card-settlements.test.js` (the accounts add up to the card; every waiting payment listed). On the demo with a 700 payment-link payment: the box showed it under 1030 and the total matched; the 1030 link opened Card settlements and closed the box; fits at phone width. `npm test` 366, `npm run test:e2e` 44 passed.
- **Not pushed or released.**

### Desktop crash message: the app also closes on a connected computer — code commit `bfc617a`

- **Why:** Finding 2 of the whole-repo audit (2026-11-14); the user said "ok do this fix". The crash message says "will close", but only the server's handler closed the app, and a connected computer or the setup screen has no server inside the app, so it stayed open in an unknown state.
- **What:** after the message, `app.exit(1)` when no server runs in the app (`desktop/main.js`). On the main computer the server still closes the books and the app as before.
- **Checked:** the dev desktop app with throwaway folders on port 4398: setup screen → message, then exit code 1 (before the fix it stayed open); main computer → message, then exit code 1. Not in the release smoke test yet (audit finding 3).
- **Not pushed or released.**

### Release smoke test checks the crash message and the window reload — code commit `ef4aa76`

- **Why:** Finding 3 of the whole-repo audit (2026-11-14); the user said "ok do this". Both were only checked once by a temporary script, so a later change could break them unnoticed.
- **What:** at the end of `scripts/smoke-desktop.js` (run on the Mac and Windows builds of every release): the main window's page is crashed and must come back to the login screen after the "window stopped" message; then an error is thrown in the app and the "will close" message must show and the app exit with code 1. The message boxes are replaced in the test so nobody has to press OK. The app's own code is unchanged.
- **Checked:** built the Mac app here (`build-desktop.js dist mac`, with a temporary npm cache because the sandbox cannot write `~/.npm`) and ran the smoke test three times: all passed.
- **Not pushed or released.**

### Dashboard data: two unused fields removed — code commit `67c65fc`

- **Why:** Finding 4 of the whole-repo audit (2026-11-14); the user said "ok do this also".
- **What:** `cash_only_cents` and `bank_cents` are no longer sent by `GET /api/reports/dashboard`. Nothing in the screens, tests, scripts, desktop app or docs read them; the Cash card uses `cash_cents` and `cash_accounts`. `bank_cents` also held petty cash and card money, so its name was wrong.
- **Checked:** `npm run check`; `npm test` 366; `npm run test:e2e` 44 (one run had a timing failure in the unrelated sign-in test, "the admin adds a staff user", which passed on the next two runs).
- **Not pushed or released.**

### Petty cash count checked against the books on its own date — code commit `fb484fd`

- **Why:** Finding M1 of the OpenCode audit (written for 1.0.20, checked on today's code); the user said "Haan, M1 fix karo". The count window compared the cash counted with today's balance (`balance_cents`), but the server posts against the balance on the count date. Proved on a throwaway database: float 1,000, top-ups on 2 Oct (1,000) and 20 Oct (500), 45 spent on 3 Oct; a count dated 5 Oct of 1,455 said "Matches the books. Nothing is posted." and the server posted a 500.00 overage (Dr 1020 / Cr 6900).
- **What:** the window loads the balance for the chosen count date (`GET /api/petty-cash?to=<date>`, its `closing_cents`, the same figure the server uses) and shows "In the books on <date>: <amount>." before the difference. It loads again when the date changes. The tile "In the box (books)" still shows today's balance. No server change.
- **Checked:** the browser test now also opens a count dated yesterday (before the test's top-up), types 490 and expects the books on that date and "Over by", not "Matches the books"; it failed on the old code and passes now. On the demo: count date Nov 10 with 485 typed shows "In the books on Nov 10, 2026: AED 0.00. Over by AED 485.00." `npm test` 366, `npm run test:e2e` 44 passed.
- **Still open from the OpenCode audit:** S1 and S3 (fixed below). S2 is the known aging shortcut; N1–N3 are minor.
- **Not pushed or released.**

### DSR: a visa deposit taken and used in the same period is counted once — code commit `91c66d0`

- **Why:** Finding S1 of the OpenCode audit; the user said "Haan, S1 aur S3". Proved on a throwaway database: a 350 visa, a 2,000 cash deposit and 350 of it used for the visa's invoice on the same day showed Cash 2,000 + Advance / credit 350 = 2,350 "paid" on the row and in the settlement total, though 2,000 came in.
- **What:** `server/services/reports/dsr-sections.js`: a payment made from a deposit that was received in the report's period is no longer added to any paid-by column (the deposit is already counted on its visa's row or under Money collected); it only keeps the invoice off "On credit". A deposit received before the period and used in it still shows as Advance / credit. The deposit query moved above the payments loop to know which deposits came in during the period.
- **Checked:** a new test in `test/visa-deposits.test.js` (row split cash 2,000, other 0, credit 0; settlement other 0); it failed on the old code.

### Payments, receipts and credits cannot be dated after today — code commit `2ded53f`

- **Why:** Finding S3 of the OpenCode audit. Proved: today 2026-11-14, a 1,000 invoice paid with date 2026-12-31 showed paid, aging 0 and "To collect" 0, while the ledger still had 1,000 in 1100 and the bank had nothing; the ledger checks did not catch it. Supplier bills took a future date the same way.
- **What:** `notFuture(date, field)` in `server/util.js` ("… cannot be in the future", the rule petty cash counts already had). Used for invoice payments, bill payments, Receive payment, an advance used for an invoice, credit notes and supplier credits applied, a visa deposit used for an invoice, portal bill settlements and portal top-ups (a credit-account top-up pays bills on its date). A compliance bank debit made before its date says "The bank takes this on <date>. Record it on or after that date."; automatic bills already wait for the due date. All payment date fields in the app start at today.
- **Tests:** new `test/future-payments.test.js` (tomorrow refused, today fine; invoice and bill stay unpaid); it failed on the old code. Tests that used dates after today now use earlier ones: `bank-debit`, `cancellation-history`, `dsr-sections`, `portal-topups`, `receipt-entry`, `visa-deposits`. `npm test` 368, `npm run test:e2e` 44 passed. On the demo a payment dated tomorrow is refused with "Payment date cannot be in the future".
- **Not done:** future-dated refunds, which the audit also mentioned, were not changed; invoices and bills themselves may still be dated ahead.
- **Not pushed or released.**

### Refunds cannot be dated after today — code commit `0bbaf7e`

- **Why:** The user said "correct kero" after being told that refunds have the same problem as S3: a refund of a customer payment lowers the invoice's paid amount at once (`refunds.js`), so the invoice shows due again now, while the ledger entry counts only from the refund date.
- **What:** `notFuture` on every refund date: customer and supplier refunds, advance refunds, credit note and supplier credit refunds, cancellation refunds, visa deposit refunds and portal wallet refunds.
- **Checked:** `test/future-payments.test.js` now also refunds a payment with tomorrow's date (refused; the invoice keeps its paid amount). Four tests moved their refund dates before today (`visa-deposits`, `visa-rejection`). `npm test` 368, `npm run test:e2e` 44 passed.
- **Invoices and bills dated after today:** decided below (refused when posted).
- **Not pushed or released.**

### Invoices and bills cannot be posted with a date after today — code commit `ef2315d`

- **Why:** The user said "Nahi, rok do" when asked whether the office ever makes invoices or bills dated ahead (their books have none). A posted invoice or bill counts in aging and "To collect" / "To pay" at once, while its ledger entry counts only from its date.
- **What:** `notFuture` when an invoice is created as sent or a bill as received, and when a draft is finalized (`invoices.js`, `bills.js`). A draft may still carry a later date and be finalized on or after it. Bookings and visas (which post through `jobs.js`) say "The booking date cannot be in the future" / "The visa application date cannot be in the future". Correct, cancellations and compliance bills go through the same functions.
- **Checked:** `test/future-payments.test.js` has a new test (sent invoice and received bill dated tomorrow refused; drafts saved; finalizing them refused; a visa dated tomorrow cannot be submitted). Tests that posted documents after today moved to earlier dates (`cancellation-history`, `customer-receipts`); `audit-fixes` F8 dropped its future-dated invoice half, since one can no longer be made. On the demo: a sent invoice dated tomorrow is refused, a draft is saved and cannot be finalized. `npm test` 369, `npm run test:e2e` 44 passed.
- **Not pushed or released.**

### Old `v1.0.18` tag deleted

- **Why:** Its release run (43097815041) has been queued at GitHub since 2026-11-11 and cannot be cancelled; if it ever started it could publish 1.0.18 as the latest release. The user agreed ("3 and 4"); the delete was blocked for me by the permission check, so the user ran it.
- **Done:** the tag is gone from GitHub (deleted by the user; a later delete call answered "Reference does not exist") and from this checkout (`git tag -d v1.0.18`, was `05317c1`). 21 version tags remain.
- **Checked:** the run is still "queued", but without its tag it cannot fetch the code, so it cannot publish anything. Releases: 1.0.21 (latest), 1.0.20, 1.0.19, 1.0.17, 1.0.16.

### Things pending: the closed bar says what is waiting — code commit `4533578`

- **Why:** The user selected the bar ("27 things pending · 9 older than 30 days · oldest 183 days") and asked for improvements; approved the mockup of points 1–3 ("Haan, bana do"). The bar did not say what was waiting, its red count mixed today's items with late ones, and "oldest 183 days" came from a bank account never reconciled, not from an invoice.
- **What:**
  - **Badge:** "9 late" in red (items over 30 days), or the count in amber when nothing is late.
  - **Line:** "27 things pending" and under it "8 to collect · 12 to pay · 7 other · oldest: bank to reconcile, 183 days" (the oldest group named).
  - **Bank group:** named by its items: "Bank to reconcile", "Cheques to clear", or "Cheques and bank"; its Open link goes to bank reconciliation when it only holds reconciling.
  - Not done: point 4 (remembering the bar open or closed).
- **Checked:** a new test in `test/pending.test.js` (a never-reconciled bank reads "Bank to reconcile" and opens reconciliation); the browser test checks the closed bar says what is waiting and the oldest. On the demo the bar shows exactly the mockup, the groups are unchanged except "Bank to reconcile", and it fits at phone width. `npm test` 370, `npm run test:e2e` 44 passed.
- **Not pushed or released.**

### Long dropdowns become a box you type into — code commit `7ac28b4`

- **Why:** The user selected the visa form's customer dropdown: "Need to improve dropdown list this where ever is used ziada list ho to mushkil". Shown two options as mockups; chose B (one box: type and choose).
- **What:** new `public/js/picker.js`, started once from `app.js` (`watchSelects`). Every `<select>` with more than 10 choices, on any screen or form and also ones added later, gets a box: click (or start typing) and it lists only the choices containing the text, matching anywhere in the name; a customer's or supplier's number (`data-search` added by `optionsHtml`) matches too. Arrow keys and Enter choose without submitting the form; Escape closes only the list; "No match" when nothing fits. The real select stays in the form (visually hidden, `.picker-native`) and keeps the value; the box follows `change`, a code-set `.value`, new options, disabled and `aria-invalid`. A label click or a form check focusing the select lands on the box. Short lists (status, method, page size) are unchanged.
- **Checked:** a new browser test on the journal entry form (typing "bank" lists 1010 and 6700; Down + Enter chooses 6700 without submitting; "No match"; Escape keeps the form open; `selectOption` on the real select shows in the box; axe clean). The other 44 browser tests, which pick from these dropdowns with `selectOption`, pass unchanged. On the demo: picked by typing and keys; no sideways scroll at phone width. `npm test` 370, `npm run test:e2e` 45 passed twice.
- **Not pushed or released.**

### A calendar for every date field; visa applicants on two lines — code commit `d2950ee`

- **Why:** The user selected the visa applicant row ("ye b improve kero khas ker jaha jaha date wala calander ho vo b improve kero"). The row was 884px wide in a 759px form (sideways scroll; "Applicant nar", "Passport n" cut off), and the passport expiry date spilled 28px over Sale: a global `min-width: 140px` on date fields beat the row's own sizing. Mockups of the row and of a calendar were approved ("Haan, dono banao").
- **What:**
  - **Calendar:** new `public/js/datepicker.js`, started from `app.js` (`watchDates`), for every `<input type="date">` on computers (phones keep their own picker). A box shows dd/mm/yyyy and opens a calendar on any click: short month and year lists, Mo–Su weeks, today ringed, the chosen day filled, and quick buttons (Today; Today and Yesterday where the date cannot be ahead; +6 months, +1 year, +5 years for a passport expiry). Days outside the field's min/max are crossed out; money dates the server refuses after today (a list of field ids and names in `datepicker.js`, matching `notFuture`) get today as their max. Typing works (12/3/2029, 12-03-29, 12.03.2029, 2029-03-12); arrows, Page Up/Down, Enter and Escape (closes only the calendar) work from the box. The real date input stays in the form (hidden) and keeps the value; code or tests setting it show in the box. Date filters still apply on Enter.
  - **Date width:** `input[type="date"].input` has no 140px minimum any more, so a date fits its column.
  - **Visa applicants:** each applicant is two lines with a label on every box: name, passport no., passport expiry / sale, cost, security deposit, supplier (four lines on a phone). The column header row is gone.
  - New icons `calendar` and `chevronLeft` in `ui.js`.
- **Checked:** a new browser test (month and year lists then a day; typed d/m/yyyy with Enter; a non-date goes back; a code-set value shows; Escape keeps the form; axe clean; a petty cash count has tomorrow closed and offers Today and Yesterday). A bug found by the old tests was fixed first: a date set by code while the box had focus was overwritten by the box's old text on blur; the box now only takes its own text when someone typed. On the demo: the applicant row fits (759 of 759px), the expiry calendar offers +6 months / +1 year / +5 years and stays on screen, light and dark themes. `npm test` 370, `npm run test:e2e` 46 passed twice.
- **Not done:** booking passenger rows keep their one-line layout.
- **Not pushed or released.**

### Invoices, bills and refunds filter by how they were paid — code commit `3963678`

- **Why:** The user selected the Invoices list: "need to add payment method sorted by cash card etc where ever the these kinds of list".
- **What:** a shared "All payment methods" filter (`paidByHtml` / `paidByMatches` in `public/js/payment-methods.js`) next to the status filter on Invoices, Bills and Refunds. Choices: Cash; Card (Credit card); Payment link; Bank transfer (and Bank debit); Cheque; Advance or credit (Advance applied, Deposit applied, a credit note or supplier credit used); Portal wallet; Other; Not paid yet. Each list shows only the choices that can happen on it (refunds have no "Not paid yet" or "Advance or credit"). The server adds `payment_methods` to every invoice and bill row (posted payments only, plus "Credit note" / "Supplier credit" when one was applied); an invoice paid two ways appears under both.
- **Checked:** a new browser test compares the count for Cash, Bank transfer, Not paid yet and All with the API's rows, and Not paid yet on Bills. On the demo: 15 invoices; Cash 1, Card 1, Payment link 2, Bank transfer 11, Advance or credit 1, Not paid yet 2. `npm test` 370, `npm run test:e2e` 47 passed.
- **Not done:** Bookings and Visas lists (their invoices carry the payments) and the customer Receipts list (it already shows the method) have no such filter.
- **Not pushed or released.**

### Totals at the end of the Invoices, Bills and Refunds lists — code commit `e1a178a`

- **Why:** The user asked for totals at the end of the list for a day, all time, or the chosen payment method; approved the mockup ("Haan, bana do").
- **What:** a totals line above the pagination (`listTotalsHtml` in `ui.js`), for every row the filters match, not only the page shown: Invoices "N invoices · total", "Received", "Balance due" (red when not zero); Bills "N bills", "Paid", "To pay"; Refunds "N refunds paid". Drafts and voids are not counted. With a payment method chosen the label reads "Received · Cash" and counts only the part paid that way (`paidByAmount`), so an invoice paid 600 cash + 400 bank adds 600 to the cash total. The server now adds `paid_by` (cents per method, net of refunds, with "Credit note" / "Supplier credit" for credits applied) to invoice and bill list rows, from one grouped query per list (`paidByMethod`); `payment_methods` is its keys. The earlier per-row sub-queries are gone.
- **Checked:** the browser test compares the totals line with the API rows (count, received, balance due, and Bank transfer showing only the bank part). On the demo: 14 invoices (the void one left out), received 42,085, balance due 35,515 = the dashboard's To collect; Cash shows 3,000; bills to pay 52,630 = the dashboard's To pay; for every invoice the per-method amounts add up to its stored paid amount. `npm test` 370, `npm run test:e2e` 47 passed.
- **Not pushed or released.**

### Audit fixes: two-digit years, "Paid" on invoice totals, one page watcher — code commit `b030546`

- **Why:** `/ponytail-audit` of everything since the previous audit (2026-11-14) found three things; the user said "Teeno karo".
  1. **Must fix:** the calendar box read a typed two-digit year as 20yy, so a date of birth "01/05/85" saved as 2085-05-01 with no warning.
  2. **Should fix:** the invoice list totals called credit notes and advances "Received" (on the demo INV-2026-0002 counted a 2,000 advance applied).
  3. **Nice to have:** `picker.js` and `datepicker.js` had the same 8-line page watcher.
- **What:**
  1. `parseDate` reads a two-digit year more than 20 years ahead as the 1900s ("85" → 1985, "29" → 2029); date-of-birth fields (id, name or class with "birth" or "dob") get today as their maximum, so future days are crossed out.
  2. The invoice totals say "Paid" (and "Paid · Cash" with a method chosen), like Bills.
  3. One `watchPage(scan)` in `ui.js`, used by both.
- **Checked:** the calendar browser test now checks `parseDate` ("01/05/85" → 1985-05-01, a year three ahead stays 20xx, 31/02/2026 refused, 2029-03-12 read as is); the list test reads "Paid · Bank transfer". On the demo the visa date-of-birth field has today as its maximum. `npm test` 370, `npm run test:e2e` 47 passed.
- **Not pushed or released.**

### Release 1.0.22 — `0daf9e8`, tag `v1.0.22`

- **Why:** The user said "Push aur release" after the audit fixes.
- **Checked first:** a clean worktree of the committed code passed `npm run check`, `npm test` (370) and `npm run test:e2e` (47).
- **Version:** 1.0.22 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`; commit `0daf9e8 Version 1.0.22`; eight tag notes: searchable dropdowns; the calendar and two-line visa applicants; the paid-by filter and list totals; the pending bar and Cash card breakdown; no future dates on money and posted documents; the petty cash count and DSR deposit fixes; the backup warning and smaller photos; the desktop crash message and window reload.
- **Pushed:** `main` and `v1.0.22`. Run 43596103052 passed (Build mac, Build win, Publish release). The smoke test printed "reloads a crashed window and closes with a message on an error" on both Mac and Windows, the first run of those checks on Windows.
- **Checked:** public release with both Mac `.dmg`s, the Windows `.exe` and `latest.json`; `releases/latest` is v1.0.22 and `latest.json` says 1.0.22. Six releases were then on GitHub; v1.0.16 was deleted next.

### Old GitHub release v1.0.16 deleted

- **Why:** After 1.0.22 there were six releases; the user keeps five and said "Haan, delete karo".
- **Deleted:** the v1.0.16 release page, notes and installers. Its tag stays, so it can be rebuilt.
- **Kept:** v1.0.22 (latest), v1.0.21, v1.0.20, v1.0.19, v1.0.17. `latest.json` still says 1.0.22.

### Add a new customer or supplier from inside any form's list — code commit `a0d848e`

- **Why:** The user selected the booking form's customer list: "where every these list if someone is not in list udr hi option anna chaiye add new ka"; approved the mockup ("Haan, bana do").
- **What:**
  - The 13 customer and supplier lists in forms carry `data-add="customer"` or `data-add="vendor"` (booking, visa, visa group, invoice, credit note; booking and passenger suppliers, visa applicant supplier, bill, supplier credit, quick expense, compliance, visa deposit). They always get the type-to-search box, however short.
  - For people allowed to create customers or suppliers (`can(area, 'edit')`), the list ends with "Add new customer", or "Add “name” as a new customer" when nothing matched (after "No match"). Mouse and keyboard reach it like any row.
  - New `public/js/quick-add.js`: a small form on top (name prefilled from what was typed, phone, email) that saves through `POST /api/customers` or `/api/vendors`. The saved one is added to every list of its kind on the page (other passenger rows too) and to `store`, then chosen; the form below keeps everything typed.
  - `openModal`: with a form on top of a form, only the top one answers Escape and Tab, and closing it no longer unlocks the page while the form below is open.
- **Checked:** a new browser test on the booking form: the short customer list has the picker and "Add new customer"; Escape in the small form leaves the booking form; typing a new name gives "No match" and the add row, Enter opens the small form with the name, Save creates the customer (found in the API) and it is chosen in the booking. On the demo the list and the small form look like the mockup. `npm test` 370, `npm run test:e2e` 48 passed.
- **Not pushed or released.**

### Quick add: no second record with the same name; a supplier can get its portal — code commit `ac8a5e2`

- **Why:** The user asked whether adding a supplier from a list could clash with suppliers, portals and wallets. A portal is linked to one supplier record (`vendor_id`), and supplier names are not unique: a second "Emirates Consolidator" made by mistake would not be linked to the portal, so its bills would not be paid from the wallet and the supplier's balance would be split. The user said "ye fix banao" and asked for a portal checkbox.
- **What (`public/js/quick-add.js`):**
  - The small form refuses a name that already exists among customers or suppliers (ignoring case and extra spaces): "Emirates Consolidator — wallet (SUP-0001) already exists. Choose it from the list." Two different people with one name can still be added on the Customers page.
  - For people allowed to edit portals, the supplier form has "This supplier has a portal (wallet or credit account)" with Portal type and How you settle (Prepaid wallet / Credit account). Ticked, it creates the supplier and then the portal linked to it (`POST /api/portals`, portal name = supplier name). If the portal fails, the supplier stays and a message says to add the portal on the Portals page. A credit limit is set later on the Portals page.
  - New suppliers show in lists as "Name — wallet" / "Name — credit" (`partyLabel`), like the others.
- **Which suppliers lists show:** booking, passenger and visa supplier lists show every active supplier, with "— wallet" or "— credit" when a portal is linked.
- **Checked:** a new browser test (an existing supplier's name in capitals with spaces is refused; a new supplier with the portal ticked creates a prepaid consolidator portal linked to it, and the list shows "— wallet"). On the demo the duplicate message names SUP-0001 and its wallet. `npm test` 370, `npm run test:e2e` 49 passed.
- **Not pushed or released.**

### Quick add: the same-name check uses the server's list; one supplier label — code commit `77de451`

- **Why:** Audit finding 1: the same-name check looked at the list loaded at sign-in. A supplier a colleague added later on another computer was not in it, so quick add saved a second one (proved on the demo: SUP-0007 and SUP-0008, both archived afterwards). Finding 2: "Name — wallet" was written in four places. The user said "Haan, dono".
- **What:**
  - `public/js/quick-add.js`: before the check, the form fetches the current customers or suppliers (`GET /api/customers` or `/api/vendors`, active only) and keeps it in `store`, so later lists also have the colleague's new record.
  - `bookings.js`, `booking-passengers.js`, `visa-group-form.js`: their `vendorLabel` copies are gone; supplier lists use `partyLabel('vendor', …)` from `quick-add.js`.
- **Checked:** the duplicate browser test now adds the supplier through the API after the page signed in; it fails without the fix and passes with it. `npm test` 370, `npm run test:e2e` 49 passed.
- **Not pushed or released.**

### Help panel: a ? button that answers for the screen in front of you — code commit `1854c02`

- **Why:** The user asked for an assistant in the corner to ask when something is not clear, and agreed to start light: no AI, no internet, help for the first five areas, and save the questions that find no answer so the next help is written from real questions.
- **What:**
  - `public/js/help.js`: a round **?** button bottom right on every screen (above the phone tab bar on phones). The panel says where you are ("You're on: INV-2026-0012" or the open form's title) and lists the questions for that screen or form. Typing searches the questions and their words, English and Roman Urdu ("isko refund kesay karun" finds "How do I refund this invoice?"); answers for this screen win, weaker ones from other screens are left out. **Show me on this page** closes the panel, opens a folded section if needed (Payments), scrolls to the button, focuses it and marks it for a moment. Escape closes the help only, not a form under it. Staff see only topics for areas they may open.
  - `public/js/help-topics.js`: 29 topics for Bookings, Visas, Invoices (and advances), Bills, Portals & wallets, and Refunds/Cancellations/Settlements, written from the screens' own button names. The invoice refund answer also covers a payment from an advance (no ↑ button there).
  - Unanswered questions: **Ask** with no answer saves the question with the screen and who asked (`help_questions` table, `POST /api/help-questions`, open to every signed-in user). The admin sees them in **Settings → Help questions** and clears each with **Done** (`GET`/`DELETE`, admin only).
  - Toasts moved up (80px) so they do not cover the button. README feature list has a Help panel line.
- **Checked:** `test/help.test.js` (staff may send, only the admin reads and deletes; empty or over-long questions refused; every Show me selector is a button some screen draws). A browser test: answers on a paid invoice, Roman Urdu search, Show me opens Payments and marks the refund button, Escape leaves a form open, an unanswered question reaches Settings and is cleared. On the demo: invoice, New booking form, phone size; no console errors. `npm test` 372, `npm run test:e2e` 50 passed.
- **Not checked:** the desktop app build; dark theme by eye.
- **Not pushed or released.**

### Help panel search: English only — code commit `12d9965`

- **Why:** The user said "roman nai rakho english only" and chose the help panel search (not replies) when asked.
- **What:** `public/js/help.js` keeps only English filler words (how, do, I, the…); the Roman Urdu ones (kesay, karun, isko…) are gone. `public/js/help-topics.js` word lists lost their Roman Urdu words (wapas, paisa, khatam, jama…). A Roman Urdu question now finds an answer only through its English words (e.g. "refund"), and usually goes to the admin as unanswered. README says "in English".
- **Checked:** the browser test now asks "how can I give this money back" on a paid invoice and gets the refund answer. `npm test` 372, `npm run test:e2e` 50 passed.
- **Not pushed or released.**

### Help panel audit fixes — code commit `0849b35`

- **Why:** The audit of the help panel found three things; the user said "Haan, teeno".
- **What:**
  1. Phones (`styles.css`): with a form open, the **?** button sits above the form's Save bar (it was 3px from **Create booking** and over the bottom of the form), the panel moves up with it, and form bodies get 60px room at the bottom. Measured on the demo at 375×812: the button ends 10px above the Save bar.
  2. `help.js`: after a screen or form change, the panel searches what is typed again (it used to keep the old screen's answers). **Show me** appears only on answers for the screen in front of you; on a bill, the invoice payment answer no longer offers to mark the bill's own Record payment button. "record" added to the bill payment words.
  3. `help-questions-card.js`: the time a question was asked shows in local time, "16 Nov, 17:14" (it showed the UTC date).
- **Checked:** the browser test also asks "pay this bill" on an invoice: the bill answer shows, with no Show me. `npm test` 372, `npm run test:e2e` 50 passed.
- **Not pushed or released.**

### Release 1.0.23 — `77ff011`, tag `v1.0.23`

- **Why:** The user said "release" after the help panel was pushed.
- **What's in it:** the help panel (? button, answers for the screen or form in front of you, Show me, unanswered questions in Settings → Help questions, English-only search); add a new customer or supplier from inside any form's list, with the same-name check against the server's list; a portal (prepaid wallet or credit account) for a new supplier in the same step.
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 372 and `npm run test:e2e` 50. GitHub run 43877235416: Build (mac), Build (win) and Publish release succeeded; the smoke test passed on both ("Netfare 1.0.23 runs its own server…"). The release has the two Mac .dmg files, the Windows .exe and latest.json (version 1.0.23, with the notes); releases/latest is v1.0.23.
- **Old release deleted:** v1.0.17 (its tag stays), keeping five releases: 1.0.19 to 1.0.23.

### Restore from backup button in Settings — code commit `397ab02`

- **Why:** The user could not find a way to restore a backup ("retore from backup ka botton hi nai hy"). Restore existed only in the desktop app's menu (Netfare → Restore from backup…); Settings showed that path as text, and on Windows the menu bar is hidden until Alt is pressed. The user said "Haan, laga do".
- **What:**
  - `desktop/preload.js` exposes `netfareBooks.restore()`; `desktop/main.js` answers it (`books:restore`, only from Netfare in the main window) with the same `restoreFromBackup` as the menu: choose the .db file, confirm, the current books are saved first, Netfare restarts. On an office computer it says to restore at the main computer.
  - `settings.js`: in the desktop app, **Data & backup → Restore** has a **Restore from backup…** button. In a browser there is no button; the row says to use the desktop app on the computer that keeps the books. The menu item stays.
  - README restore line names the button.
- **Checked:** built the Mac app and ran `scripts/smoke-desktop.js` (now also presses the button's bridge, answers the file dialog with Cancel, and checks the dialog opened): passed. The browser test checks there is no button and the text is shown. `npm test` 372, `npm run test:e2e` 50 passed.
- **Not pushed or released.**

### New invoice: "Booking / supplier" instead of "Booking" — code commit `0c6fef3`

- **Why:** The user asked whether a Service invoice should have a supplier, since a service is sometimes bought from someone. A Service invoice is for income with no supplier cost; something bought from a supplier is a booking (**Add other item**: sale, cost, supplier), which makes the invoice, the supplier bill and the profit. A hint line was agreed first, but DESIGN.md forbids new hints and the user had no preference between the two, so the label says it instead.
- **What:** `invoices.js`: the switch at the top of New invoice reads **Service · Booking / supplier · Visa** (it opens the booking form as before). `help-topics.js`: "How do I make a new invoice?" says to use Service for your own fee and Booking / supplier for things bought from a supplier.
- **Checked:** looked at the form on the demo. `npm run check` (helper text still 46), `npm test` 372, `npm run test:e2e` 50 passed.
- **Not pushed or released.**

### Type checking for util, invoices and bills — code commit `8ad001e`

- **Why:** The user asked about type checking, saw the mockups and said "ok laga do". Start with 2–3 money files and see what it finds.
- **What:**
  - `typescript` and `@types/node` as devDependencies only. `tsconfig.json` checks server files that start with `// @ts-check`; nothing is compiled. The desktop build installs the server with `npm ci --omit=dev`, so neither ships.
  - `// @ts-check` on `server/util.js`, `server/services/invoices.js`, `server/services/bills.js`.
  - `scripts/check.js`: `npm run check` ends with "Types: 0 errors (3 files checked: …)" or fails listing each error.
  - JSDoc types on `accounting.reverseEntry`, `audit.record`, `util.num`, `listInvoices`, `listBills` and `voidInvoiceForCancellation`.
- **What it found:** 20 reports, all from TypeScript not knowing option names that have no default value (e.g. `entry_date` and `memo` in `reverseEntry`, `entity_type` in `audit.record`). No real bug in these three files. Writing the option types removed all 20.
- **Checked:** planted `entryDate` instead of `entry_date` in a `reverseEntry` call: `npm run check` failed with "Did you mean to write 'entry_date'?" (exit 1); restored. `npm test` 372, `npm run test:e2e` 50 passed.
- **Not yet:** database rows are untyped (`any`), so a misspelled column such as `invoice.balance_cent` is not caught yet; that needs a type for each row (Invoice, Bill) next. More files can join one at a time.
- **Not pushed or released.**

### Row types for invoices and bills — code commit `7af6960`

- **Why:** Type checking did not see database columns (rows were `any`), so `invoice.balance_cent`-style typos were not caught. The user said "Haan, karo".
- **What:**
  - `invoices.js` / `bills.js`: `InvoiceRow` and `BillRow` (JSDoc typedefs, one property per column, ids and cents as numbers, nullable links as `number|null`).
  - `invoiceRow(db, id)` and `billRow(db, id)` return those types; they replace the 10 and 8 copies of `db.prepare('SELECT * FROM … WHERE id = ?').get(…)`.
  - `test/row-types.test.js`: each type must list exactly its table's columns (PRAGMA table_info), so a new column without its type fails the tests.
- **What it found:** nothing: every column these two files read from a row exists.
- **Checked:** planted `fresh.amount_paid_cent`: `npm run check` failed with "Property 'amount_paid_cent' does not exist on type 'InvoiceRow'. Did you mean 'amount_paid_cents'?"; restored. `npm test` 374, `npm run test:e2e` 50 passed.
- **Not yet:** `getInvoice` / `getBill` (the full document with lines, payments and balance) are still untyped, and only three files are checked.
- **Not pushed or released.**

### Phones: bottom room only on bigger forms — code commit `c816346`

- **Why:** Audit finding 1 (nice to have): the 60px room at the bottom of forms, added so long forms scroll clear of the ? button on phones, also hit the 10 small forms, which just got a blank strip. The user said "Nice to have do".
- **What:** `styles.css` (phone block): `.modal:not(.modal-sm) .modal-body { padding-bottom: 60px; }`, so default, medium and large forms keep it and small ones do not.
- **Checked:** on the demo at 375×812: New booking 60px, the quick-add form (modal-sm) 16px. `npm run check`, `npm run test:e2e` 50 passed.
- **Not pushed or released.**

### Type checking: refunds, cancellations, advances, portals; full invoice and bill — code commit `46cccec`

- **Why:** The user picked "Type checking aage" from the pending list: more money files, and types for the full invoice and bill.
- **What:**
  - `// @ts-check` on `refunds.js`, `cancellations.js`, `advances.js`, `portals.js` and the four files in `portals/`. `npm run check` now checks 11 files.
  - 33 reports, all option names with no default value that TypeScript cannot see (list filters, `cancelSource`'s payload, `jobs.recordStatus`'s `to`). JSDoc on `listAdvances`, `listCancellations`, `listPortals`, `listRefunds`, `cancelSource` and `jobs.recordStatus` removes them. No real bug found.
  - `getInvoice` returns `Invoice` and `getBill` returns `Bill`: the row plus `balance_cents`, `status_display`, `allowed_actions` and the lists (items, payments, credits…). The lists inside stay loosely typed.
- **Checked:** a probe reading `getInvoice(…).balance_cent` and `getBill(…).amount_paid_cent` (the bill through `require('./bills')`) failed with "Did you mean 'balance_cents'?" and "Did you mean 'amount_paid_cents'?"; removed. `npm test` 374, `npm run test:e2e` 50 passed.
- **Not yet:** items and payments inside a document are loosely typed; bookings, visas, jobs, credits, supplier credits and the routes are not checked.
- **Not pushed or released.**

### Bookings and Visas: paid-by filter and totals — code commit `cd8eb27`

- **Why:** From the pending list the user chose "'Paid by' (cash/card/bank) ka filter Bookings aur Visas lists pe bhi, jaise Invoices pe hai".
- **What:**
  - Server: the paid-by query moved out of `listInvoices` into `invoicePaidBy(db)` in `invoices.js` (money per method per invoice, net of refunds, credit notes included). `listBookings` and `listVisas` add `paid_by` and `payment_methods` from each job's `invoice_id`.
  - Screens (`bookings.js`, `visas.js`): **All payment methods** next to the status filter (cash, card, payment link, bank, cheque, advance or credit, other, not paid yet). A totals line at the end: "N bookings · sales", **Paid** (with a method chosen, only that part: "Paid · Cash") and **Balance due**. It replaces the "Sales" figure in the toolbar. The unused sale-total and confirmed/issued counts went.
  - A draft (not invoiced) counts as "Not paid yet", like a draft invoice. An advance taken on a draft booking is not in Paid until the booking is confirmed and the advance applied.
- **Checked:** the browser test records a 10.00 cash payment on a booking's and a visa's invoice, then checks the count and "Paid · Cash" total against the API, and "Not paid yet". On the demo (fresh sample books, after the scratchpad was cleared): bookings Paid 12,200 equals the API; BK-2026-0002 shows under "Advance or credit" with 2,000 advance and 1,175 bank; visas Bank transfer 4 of 6. `npm test` 374, `npm run test:e2e` 50 passed.
- **Not pushed or released.**

### Supplier credit: Apply to bill shows overdue bills — code commit `53726aa`

- **Why:** The user recorded an old security deposit (paid before the books started) as SCN-2026-0002, HolidaySpace, 970.00, and wanted it on HolidaySpace's bills. Apply to bill said "This supplier has no open bills to apply the credit to", though HolidaySpace had 11 unpaid bills (read-only copy of the user's books, deleted after).
- **Cause:** `supplier-credit-detail.js` fetched `/bills?status=received`, which means "not yet due and nothing paid". All 11 bills were past their due date (overdue) and one was part paid. The server accepts overdue bills; only the screen left them out. The customer credit, advance and visa deposit screens already ask for `outstanding`.
- **Fix:** `status: 'outstanding'` (every bill with money still to pay, not draft, void or paid).
- **Checked:** a new browser test makes a bill dated 20 days ago (overdue), a 300.00 supplier credit, and applies it through the screen: the bill balance drops to 150.00. It fails without the fix. `npm test` 374, `npm run test:e2e` 51 passed.
- **The user's books:** the user also posted a journal entry (1 Nov, ref SCN-2026-0002): Dr 1200 Prepayments 970 / Cr 3900 Opening Balance Equity 970, so the credit note's Cr 1200 no longer leaves Prepayments at −970. Checked on a read-only copy: 1200 = 0, 1450 = 970 waiting to be applied. Applying it needs this fix in the desktop app (a release).
- **Not pushed or released** (the user said "Sirf fix").

### New supplier credit: used on open bills straight away — code commit `cf0468e`

- **Why:** The user's credit SCN-2026-0002 went to the supplier statement but stayed Open with "Apply to bills". The user said "han auto apply ho agar koi b open bills ho to agar nai hy to balance portal balance ya supplier balance show".
- **What:**
  - `supplier-credits.js` (form): **Use it on this supplier's open bills now**, ticked by default; the form sends `auto_apply: true`.
  - `services/supplier-credits.js` `useOnOpenBills`: inside the same transaction, the credit pays the supplier's open bills (received, money still to pay; overdue and part-paid included): the bill chosen on the form first, then the oldest. Each application is dated the later of the credit date and the bill date. What is left goes to the supplier's prepaid wallet (`recordPortalCredit`) when it has an active one; otherwise it stays open as supplier credit (shown on the supplier statement). A credit dated after today is not applied.
  - Unticked (or through the API without `auto_apply`), nothing changes: the credit stays open, for a supplier who will pay cash back. Cancellation credits are untouched.
  - The saved message says where the money went: "AED 970.00 on bills · AED 150.00 to the wallet · … open".
- **Checked:** `test/supplier-credit-auto-apply.test.js` (oldest first and the rest open without a wallet; the chosen bill first and the rest to the prepaid wallet, whose balance rises; unticked stays open). On the demo: a 970.00 credit for Dubai Visa Services (credit account) through the form paid BILL-2026-0004 (350, oldest) and 620 of BILL-2026-0013; the credit shows Used. `npm test` 377, `npm run test:e2e` 51 passed (on the second run; the sign-in staff test failed once in the first full run and passed alone and in the rerun).
- **The user's SCN-2026-0002** was made before this, so it stays open; after the next release, Apply to bill (now listing overdue bills) puts it on the HolidaySpace bills.
- **Not pushed or released.**

### Release 1.0.24 — `b58d0ed`, tag `v1.0.24`

- **Why:** The user said "Push aur release".
- **What's in it:** a new supplier credit is used on the supplier's open bills straight away (rest to the prepaid wallet or open); Apply to bill lists overdue and part-paid bills; Bookings and Visas paid-by filter and totals; Settings → Restore from backup button; New invoice "Booking / supplier"; the help button clear of forms on phones; type checking (developer side only).
- **Checked:** a clean copy of main passed `npm run check` (0 type errors, 11 files), `npm test` 377 and `npm run test:e2e` 51. GitHub run 44079718364: Build (mac), Build (win), Publish release succeeded; the smoke test passed on both, including "opens Restore from backup". Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.24 with the notes); releases/latest is v1.0.24.
- **Old release deleted:** v1.0.19 (tag kept); five releases remain, 1.0.20 to 1.0.24.
- **Next for the user:** update the office app, then SCN-2026-0002 → Apply to bill (BILL-2026-0046 150, 0043 450, 0044 370).

### Statements of account to standard — code commit `9226340`

- **Why:** The statement audit (grade C+: right numbers, missing money, below-standard layout) and the user's report that one Receive payment of 1,000 showed as many payment lines. The user saw mockups with real data (Mohsan Ashraf, HolidaySpace) and said "ok sab bana do".
- **Customer statement (`server/services/statements.js`):**
  - `groupReceipts`: the payments a receipt (RCP-…) made on several invoices become one line "Receipt RCP-… · method", credit = the part used on invoices; `allocations` (invoice, amount, PMT number) go under Details. The part left as advance stays in "Advances held for you". Payments made on an invoice directly are unchanged.
  - Credit notes count when issued (`credit_note`, credit); an opening balance owed to the customer reads "Opening balance owed to you". Applying a credit note is no longer a line; a cash refund of a credit note is a debit line. A credit note made from a cancellation refund has no line (the money already shows as owed back). The "Unapplied credits" note went.
  - The customer statements now add up to receivables less refunds owed back less credit notes (1100 − 2500 − 2450).
- **Supplier statement:** wallet top-ups (`portal_topups` of the supplier's portals, opening wallet balances included) are "Deposit sent" (debit); withdrawals (`portal_refunds`) are "Deposit returned" (credit). Bill payments from the wallet (account 1400) are not lines; each bill's Details lists them ("Paid from deposit … BPMT-…"). Supplier credits count in full when issued (moving one into the wallet keeps it with the supplier). `deposit_held_cents` shows as "Held in your deposit with the supplier". The supplier statements add up to payables less supplier credits less wallets (2000 − 1450 − 1400).
- **Both:** `ageing` (current, 1–30, 31–60, 61–90, over 90 days, and "Credits and other" so the row adds up to the closing balance) for a statement ending today or later (shortcut: balances are today's). Customer statements print the customer's TRN (when saved) and a **Pay by bank** block from Settings with the balance due.
- **Tests:** new `test/statements.test.js` (receipt as one line with its allocations and the advance left; credit note issued, part applied, part refunded; cancellation kept as credit with no extra line; prepaid supplier deposits, withdrawal and a wallet-paid bill; all statements tie to 1100/2500/2450 and 2000/1450/1400; ageing adds up and is absent for an older end date). Three older tests updated to the new rule (cancellation-history, credit-refunds, visa-rejection). `npm test` 382, `npm run test:e2e` 51 passed.
- **Checked on the user's books (read-only copy, deleted):** customers 8,010.00 = ledger, suppliers 0.00 = ledger. Mohsan Ashraf: RCP-2026-0001 (640) and RCP-2026-0014 (970) are one line each, closing 1,060.00, ageing 430 current and 630 at 1–30 days, as in the mockup. HolidaySpace: 41 bills, 5 deposits (15,030), 2 supplier credits (1,420), closing 0. On the demo: a receipt over two invoices is one line with both in Details; ageing, Pay by bank and the TRN show; Emirates Consolidator shows its 12,000 deposit and "Held in your deposit with the supplier: AED 2,250.00" (= the wallet).
- **Not pushed or released.**

### Statement lines say what they were for; Supplier ref on bills — code commit `98d09e9`

- **Why:** The user asked how invoice and bill details should show on statements, saw mockups with real data (Mohsan Ashraf's visas, HolidaySpace's bills, Mohammad Repon's and Sheraz's bookings) and said "supplier statement pay full passport anna chaiye na or bana do ye sub". Before, every visa invoice read "Invoice raised · Tourist visa · UAE" (Mohsan's 8 lines looked alike) and every bill only "Supplier bill".
- **What:**
  - `statements.js`: `bookingDetails` (number, destination, PNR, travel and return dates, passengers with tickets: the supplier_ref on the passenger's cost line, with stray direction marks removed; on a supplier statement only that supplier's passengers). Customer invoice rows carry `booking`; supplier bill rows carry `booking`, `visa` (full passport), `customer_name`, `first_item`, `item_count` and `supplier_ref`.
  - `statement.js`: the line's title names the booking ("BK-… · route · PNR …") or the visa ("VIS-… · applicant"); under it travel dates, passengers and tickets, or visa type, country, days, nationality and passport (masked •••• last four on customer statements, full on supplier statements), and "for <customer>" on supplier statements. A plain bill shows its first line. New column: **Due** (customer) or **Supplier ref** (supplier). The visa block under Details went (it is on the line now).
  - Bills: `supplier_ref` column (migration), field **Supplier ref** on the bill form, and on the bill page a pencil to set it on a posted bill (`POST /api/bills/:id/supplier-ref`; changes no amount; not on a void bill). The supplier statement shows it, else the booking's ticket numbers.
- **Checked:** new test in `test/statements.test.js` (booking line with PNR, travel date, passenger and ticket on both statements; visa line with the passport masked on the customer side and never present in full in its data, full on the supplier side; supplier ref set on a posted bill shows and leaves the amount). Three browser tests updated for the new line (summary line, visa applicant now on the line with the due column, cancelled sale). On a read-only copy of the user's books (deleted): Mohsan's visas with applicants and masked passports; Sheraz's BK-2026-0009 with PNR YUWPZW, 16 Nov – 6 Dec, Mr. SHAHZEB AHMED, ticket 0652405195218 (direction marks removed) and BK-2026-0010 with Attiq Ur Rehman; HolidaySpace bills with full passport and customer; Akbar Travel Online's BILL-2026-0064 with ticket 7792155284228 as supplier ref. On the demo: set JHG-INV-7781 on BILL-2026-0006 from the bill page; the supplier statement shows it in the Supplier ref column with the booking line. `npm test` 383, `npm run test:e2e` 51 passed.
- **Not pushed or released.**

### Compact statements: one row per document, details underneath — code commit `4b32a84`

- **Why:** The user asked to make statements compact by the standard, saw two mockups (compact rows, and Show details on) with real data and said "ok do this".
- **What (`public/js/views/statement.js`, `styles.css`):**
  - Each document is one row: short date ("Nov 12", the year is in the period), document number, one-line particulars (cut with "…" when long, full text on hover), Due (customer, kept on one line) or Ref · Passport (supplier), Debit, Credit, Balance. No entry times, coloured dots or type labels: the document number says what it is. Particulars: "VIS-0027 · Muhammad Amin · Tourist UAE", "BK-0009 · DXBJED, RUH/DXB · PNR YUWPZW · Nov 16", "Bank transfer · INV-0038, 0039, 0049, 0050", supplier "VIS-0040 · applicant · for customer" or "BK-0012 · route · PNR · first passenger · for customer".
  - A details row under each line: visa type, country, days, nationality and passport (masked on customer statements, full on supplier statements); travel dates and each passenger with ticket and amount; invoice items or bill lines; a receipt's invoices with PMT numbers; bills paid from deposit; "Used on …" for credit notes and supplier credits (and what moved into the wallet); "Into … wallet from …" for deposits; "Service for …". **Show details** opens all; a row's small arrow opens one. Printing follows the switch only.
  - Advances and deposits tables: short dates, no entry times. 24 unused CSS rules (dots, sub line, old visa block) removed.
- **Server (`statements.js`):** passengers carry their amount (sale on the customer side, that supplier's cost on the supplier side); credit notes and supplier credits carry `used_on`; supplier credits `moved_to_wallet_cents`; deposits `from_account`; bills their `lines`.
- **Checked:** on the demo, Corporate Travel Co compact and with details (visa, group booking, receipt RCP-2026-0001 over INV-0005 and INV-0011), Emirates Consolidator with a deposit row opened. Three browser tests updated (one row of 7 cells with one particulars line and no entry times; visa applicant on the line, nationality and masked passport in the details row; the cancelled sale's lines). `npm test` 383, `npm run test:e2e` 51 passed.
- **Not pushed or released.**

### Statements: Due and Ref columns removed — code commit `c952d58`

- **Why:** The user asked why the customer statement had a Due column and the supplier statement a Ref · Passport column, heard the reason (standard practice, matching the supplier's statement) and said "remove kero colum because details me hy to already".
- **What:** the table is back to six columns (Date, Reference, Particulars, Debit, Credit, Balance). The details row now starts with "Due <date>" for invoices and bills and "Supplier ref …" when the bill has one; passport and ticket numbers were already in it. `supplierRef` and the `.statement-side` styles went.
- **Checked:** on the demo, Jumeirah Hotel Group's BILL-2026-0006 shows its details as "Due Sep 23, 2026 · Supplier ref JHG-INV-7781 · Travel …". Browser tests updated (6 cells; the due date in the visa row's details). `npm test` 383, `npm run test:e2e` 51 passed.
- **Not pushed or released.**

### Statements: two short lines per document, no details — code commit `658b082`

- **Why:** The user found the statements too full ("boht ziada info hy"), settled on name, nationality, passport, visa type and days for a visa and name with PNR or ticket for a booking, asked for shorter lines ("itni lambi line mat kero", "name or nationality upr or nichay passport number or visa type and duration"), saw the two-line mockup and said "Haan, bana do".
- **What (`statement.js`, `styles.css`):** the particulars cell has two lines. Visa: "applicant · nationality" on top, "passport · Tourist · 30 days" below (masked on customer statements, full on supplier statements, which add the customer and the bill's Ref). Booking: the passenger (+N) on top; below "PNR … · Ticket …" (supplier: "Ticket … · PNR …", then the customer); with no PNR or ticket, the destination and travel dates. A service invoice for someone else names that person over the item. Receipt: the method over "INV-0038, 0039…". Cancellation: "Cancelled" over "INV-… reversed". Missing parts drop out. The details row, its arrow, the Show details switch and their styles went.
- **Server (`statements.js`):** the fields only the details row used went (passenger amounts, used on, moved to wallet, deposit account, bill lines, paid from deposit).
- **Checked:** on the demo, Corporate Travel Co shows "Group — 3 delegates · Mixed / •••• S-03 · Business · 365 days", "Multiple — group booking / PNR GROUP-118" and the receipt "Bank transfer / INV-0005, 0011"; no console errors. Tests updated (unit: passengers are name and ticket; browser: the visa applicant and nationality on top, masked passport below, no switch; the cancelled sale's lines). `npm test` 383, `npm run test:e2e` 51 passed.
- **Not pushed or released.**

### Demo data: passengers, tickets and a real visa applicant — code commit `1178651`

- **Why:** The user said the demo customer statements "bilkul b sai nai hy". The numbers were right; the sample data was old: no booking had a passenger or ticket (lines showed the city instead of a name) and the US group visa had applicant "Group — 3 delegates", nationality "Mixed", passport "GROUP-US-03". The user said "Haan, demo naya karo".
- **What (`server/services/demo.js`):** sale and cost lines take an optional passenger (and ticket on the cost line); a passenger's lines share a line group. Passengers: Rahul Menon (ticket 176-2381045571), Aisha Khan (141-7712093318), Omar Haddad (176-3345120987), Fatima Al Zaabi, and on the safari, visa booking and Singapore hotel. The group booking is four passengers (James Carter, Linda Moore, Arjun Rao, Mei Lin) at the same 150 / 130 each with tickets 176-1180223401…04, destination London, United Kingdom. The US visa applicant is Daniel Brooks, American, passport 584930217. All amounts and counts are unchanged (5 customers, 5 suppliers, 8 bookings, 6 visas, 3 portals).
- **Checked:** `npm test` 383 and `npm run test:e2e` 51 passed on the new data. Reloaded the scratchpad demo (fresh temporary books): Corporate Travel Co reads "Daniel Brooks · American / •••• 0217 · Business · 365 days" and "James Carter +3 / PNR GROUP-118 · Ticket 176-1180223401, …"; Aisha Khan, Rahul Menon and Gulf Tech (Omar Haddad) show names, PNRs and tickets.
- **Not pushed or released.**

### Statements: passenger list for group bookings — code commit `8ad4ff8`

- **Why:** The user asked for a details option on bookings with several people or tickets, saw the mockup and chose "Print mein hamesha" (on screen folded, in print always).
- **What (`statement.js`, `styles.css`):** a booking with more than one passenger or ticket reads "James Carter +3" over "PNR GROUP-118 · London, United Kingdom" (supplier statement: "Ticket 176-1180223401 +3 · PNR …"); a small **4 passengers ▸** button opens one row per passenger with their ticket under the line. The rows are `hidden` on screen until opened and always shown in print. A single-passenger booking is unchanged (name, PNR and ticket on the line).
- **Checked:** new browser test on the demo group booking (line "James Carter +3" without every ticket; 4 passenger rows folded, opened by the button, Mei Lin with 176-1180223404; shown under print media while folded). On the demo, Corporate Travel Co opened as in the mockup. `npm test` 383, `npm run test:e2e` 52 passed.
- **Not pushed or released.**

### Portal statements: same lines as the supplier statement — code commit `6f3eb17`

- **Why:** The user asked about portal statements; the wallet statement still read "BILL-… · Emirates Consolidator / Booking cost settled from wallet" with entry times. The user noted the wallet is linked to the supplier, saw two options (keep a wallet statement with the shared lines, or link to the supplier statement) and chose "Option 1".
- **What:**
  - `public/js/statement-lines.js` (new): `particulars`, the group passenger button and rows, and their binding, moved out of `statement.js` and shared with the portal page. Nothing new was written for the lines themselves.
  - `server/services/statements.js`: `billDetails(db, billId)` (booking with this supplier's passengers and tickets, or visa with the full passport; customer; first line; supplier ref) replaces the bill-info query in `vendorTransactions` and is exported. `portals/lifecycle.js` attaches it to each wallet settlement, `portals/ledger.js` to each credit-account bill row.
  - `portal-detail.js`: the statement rows use the shared lines: reference = the bill number; "Rahul Menon / Ticket 176-2381045571 · PNR EK-2381 · Rahul Menon"; a group "James Carter +3 · 4 passengers" with the list (always printed); a visa "applicant · nationality / passport · type · days · customer"; "Top-up / Bank transfer · Bank Account · TOP-EC-021". Short dates on one line, no entry times. The totals box is unchanged.
- **Checked:** on the demo, Emirates Consolidator's wallet statement and Dubai Visa Services (credit account) read as above; no console errors. The portal statement browser test now checks "Portal Visitor · Pakistani" over "AX9999999 · Tourist · 30 days" and the customer. `npm test` 383, `npm run test:e2e` 52 passed.
- **Not pushed or released.**

### Phone numbers: country list with flags, one saved form — code commit `51f43c4`

- **Why:** The user asked for a country list with flags and codes where a phone is typed, and one format however it is typed, fixed on save; saw the mockup and said "Haan, purane bhi" (convert the existing numbers too). On a read-only copy (deleted) the books had 27 numbers in four shapes ("+971 50 806 7050", "+971508067050", "0508067050", and two with invisible marks) and the company phone as "052 331 9696".
- **What:**
  - `public/js/countries.json`: 198 countries: ISO code, name, dial code, digits allowed after the code. Shared by the field and the server.
  - `server/phone.js`: `normalizePhone` saves "+<code> <digits grouped from the end>" ("+971 50 806 7050", "+92 300 123 4567", "+1 242 357 1234"); + or 00 gives the country, otherwise the field's country (UAE by default); a typed code without + is understood when the number is too long to be local; a leading 0 and invisible marks are dropped; letters or a wrong length are refused ("a United Arab Emirates number has 8 to 9 digits after +971"). Used on customer and supplier create/edit (also quick add) and the company phone.
  - `server/migrations.js`: on start, customers', suppliers' and the company phone are tidied; a number that cannot be read is left as it was.
  - `public/js/phone-field.js`: `input[data-phone]` (customer/supplier form, quick add, Settings company phone) gets a country list (flag and +code, the name to search by; UAE, Pakistan, India, Bangladesh, Saudi Arabia, the Gulf and a few more first, then A–Z; it becomes the searchable picker) and a number box; the original input stays hidden in the form with "+code number". A number typed or pasted with + or 00 switches the country. Opening a saved number shows its country and grouped digits.
- **Checked:** `test/phone.test.js` (the mockup's examples, refusals, tidying on start with an unreadable number kept); browser tests (choose Pakistan by search and type 0300 1234567 → "+92 300 123 4567"; edit shows +92 and "300 123 4567"; pasting +880 switches to Bangladesh; quick add saves "+971 50 000 0000"). On the read-only copy: all 28 numbers end in the new form with their digits kept. On the demo: the edit form shows the flag list and the number. `npm test` 386, `npm run test:e2e` 53 passed.
- **Note:** Windows shows the two letters (AE, PK) where a Mac shows the flag; the codes and names are the same.
- **Not pushed or released.**

### Searchable lists float over the form — code commit `30286e7`

- **Why:** The user showed the New visa application form: opening the Supplier list in an applicant row pushed Sale, Cost and Security deposit far down and left a large blank space ("need to fix this also").
- **Cause:** the picker's list sat in the page flow, so it made its row taller; and the applicant row's container scrolls sideways (`overflow: auto`), so a list placed inside it would be cut off.
- **Fix:** `picker.js` places the list against the window (`position: fixed`, like the calendar): under the box, or above it when there is more room above, at least 240px wide, kept inside the window, and moved on scroll or resize while open. `styles.css`: the list floats with a shadow above the form.
- **Checked:** on the demo the visa row keeps its height (152px before and after) and the full supplier list shows. New browser test (row height unchanged, list taller than 100px) fails without the fix and passes with it. `npm run test:e2e` 54 passed.
- **Not pushed or released.**

### Phone audit fixes — code commit `bfd1284`

- **Why:** The audit found (1) real numbers refused, e.g. a Dhaka landline "+880 2 9661234" and a UAE toll-free "+971 800 4277", which blocks saving the customer or supplier; (2) the phone controls on Settings unlocked for staff without Edit rights; (3) the grouping rule written in both `server/phone.js` and `phone-field.js`. The user said "do fix and nice to have also".
- **What:**
  1. `server/phone.js`: lengths now live here: the UAE 7 to 9 digits (800 numbers, landlines, mobiles), every other country 6 to 12. `countries.json` keeps ISO code, name and dial code only.
  2. `phone-field.js`: the country list and number box take the hidden input's locked state.
  3. `phone-field.js`: `group` and `shownCode` went; opening a saved number shows the text after its code as saved ("50 806 7050"); the server alone groups. The +1 area-code countries list as "+1242".
- **Checked:** `test/phone.test.js` adds the Dhaka landline and the UAE 800 number (saved) and the new messages ("7 to 9", "6 to 12"); the staff sign-in browser test checks the company phone box is locked. `npm test` 386, `npm run test:e2e` 54 passed.
- **Not pushed or released.**

### Release 1.0.25 — `1e61116`, tag `v1.0.25`

- **Why:** The user said "Push aur release".
- **What's in it:** statements of account to standard (one line per Receive payment receipt, credit notes when issued, supplier deposits, ageing, Pay by bank, customer TRN; tied to the ledger by a test); two-line statement lines (applicant, nationality, passport, visa type and days, or passenger with PNR and ticket; group bookings list their passengers, always printed), also on portal statements; Supplier ref on bills; phone numbers with a country list and one saved form (existing numbers tidied once; UAE 7 to 9 digits, others 6 to 12); floating searchable lists; demo data with passengers, tickets and real-looking visas; the phone audit fixes.
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 386 and `npm run test:e2e` 54. GitHub run 44187270873: Build (mac), Build (win), Publish release succeeded; the smoke test passed on both. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.25 with the notes); releases/latest is v1.0.25.
- **Old release deleted:** v1.0.20 (tag kept); five releases remain, 1.0.21 to 1.0.25.
- **On update in the office:** the 27 customer and supplier phone numbers and the company phone are tidied to "+971 50 806 7050" on the first start (checked on a copy: all 28, digits kept).

### Supplier statement: top-ups list the bills they paid; long lines keep the amounts in view

- **Why:** The user saw top-up amounts missing from the supplier statement, wanted a limit on long names so the screen does not break, said print preview did not come, and asked for a top-up to show the bills it paid, the way a customer receipt shows its invoices ("Statement (abhi wali baat). ye sub ker do bilkul clean").
- **Cause:** The line under a statement row (ticket, PNR, customer) did not wrap, and the table had no fixed column widths. A long customer name such as "AL AQSA BUSINESSMEN SERVICES" widened Particulars and pushed Debit, Credit and Balance off the screen and off the printed page. The top-up amount sits in Debit, so it was the one that went missing.
- **Width:** The statement tables (supplier and customer statement, portal statement) keep fixed column widths (`table-layout: fixed`). On screen a long line ends in "…" (the full text is in the tooltip); in print it wraps, so nothing is cut. Money columns are wider (14/14/15%), amounts never wrap, and the opening balance date is short ("Nov 13"). In a narrow window the table scrolls inside its box (at least 720px) instead of squeezing the reference into the name. The portal statement box scrolls the same way.
- **Top-up:** A top-up line reads "Top-up · Bank transfer · Paid BILL-0030, 0031, …" (it was "Deposit"); a wallet withdrawal reads "Withdrawal". A "N bills" button opens the bills the top-up paid, one row each with the bill, applicant or passenger, customer and amount, "part" when a bill was paid from two top-ups. Folded on screen, always printed. The same list shows under top-ups on the portal statement.
- **How it is matched:** A wallet payment does not record which top-up it came from, so `topupUses()` in `server/services/statements.js` reads the wallet first in, first out: money in (top-ups, supplier credits added to the wallet, visa deposits returned) is used by money out (bills, withdrawals, visa deposits paid) in the order entered. On the real books (read-only copy) every HolidaySpace and Akbar Travel top-up matched its bills exactly.
- **Shared code:** `public/js/statement-lines.js` now has one list-under-a-line helper (`listToggleHtml`, `listRowsHtml`, `bindListToggles`) for a group booking's passengers and a top-up's bills; `particulars()` returns `list` and `listLabel`.
- **Print preview:** Checked in the desktop app (Electron, current code, a copy of the real books on a spare port): Print on the HolidaySpace statement opened the preview window in 0.4 s with all six columns and the bills under each top-up. No change was needed in the preview itself; what looked broken was the cut-off table.
- **Checked:** `npm run check`; `npm test` 387 (new: a bill over two top-ups is a part of each, oldest money first); `npm run test:e2e` 55 (new: top-up line, its bills open, the table fits its box). Screen at 1280 and 1000 px wide and the print PDF checked on a read-only copy of the real books (deleted after).

### Customers: Individual or Company, a contact person, their own payment days

- **Why:** The user asked how to record company customers ("customers me companies b hoti hy … need improvement"), saw the mockup and said "Haan, bana do".
- **Form:** The customer form starts with Individual / Company. A person has Nationality. A company has TRN, Contact person and Contact phone instead, and the name field reads "Company name". Only the chosen kind's fields are saved: a person keeps no TRN or contact, a company keeps no nationality. TRN stays optional (not every company is VAT registered).
- **Pays within:** Every customer has "Pays within": Usual terms (Settings), Due now, 7, 15, 30, 45, 60 or 90 days. A new invoice, booking, visa or group visa gets its due date from the customer's days, and changes it when the customer or the date changes, until the due date is typed by hand. Editing an existing document never moves its due date. The server does the same for a booking or visa saved without a due date (`jobs.defaultDueDate(db, date, customerId)`).
- **Shown:** The invoice's Bill to and the customer statement print "Attn: contact person" under the TRN. The customer list shows "Company" and the days under the name; the line under a customer picker shows the days when set.
- **Data:** New columns `customers.kind` ('person' or 'company'), `contact_name`, `contact_phone`, `payment_days` (empty: the usual terms). On first start, customers saved with a TRN become companies; on the real books (read-only copy) none has a TRN, so all 24 stay Individual and AL AQSA BUSINESSMEN SERVICES and other companies are switched by hand. Staff without the Customers right also get `payment_days` in the picker list, for the due date.
- **Demo:** Gulf Tech FZE and Corporate Travel Co are companies on 30 days with a contact person.
- **Checked:** `npm run check`; `npm test` 389 (new `test/customer-kind.test.js`: TRN customers become companies once; due date from the customer's days, due now, else Settings); `npm run test:e2e` 56 (new: the company form and a 15-day customer's invoice due date; the phone test now names the main phone box, as the form has two).

### Statement: no ageing box when nothing is open

- **Why:** The user asked to check the customer statement in print ("customer statement b dekho print ker k"). On a read-only copy of the real books the Mohsan Ashraf, AL AQSA and Priya Gulati statements printed well, but a settled statement still printed a row of AED 0.00 ageing boxes, and on Priya Gulati's it went alone onto a second page. The user said "Haan, chhupa do".
- **Change:** `ageingHtml()` in `public/js/views/statement.js` returns nothing when every bucket (and credits and other) is zero. A statement with anything open, or a credit, still shows it.
- **Checked:** `npm run check`; `npm test` 389; `npm run test:e2e` 57 (new: a settled customer's statement has no ageing box, one that owes has it).

### Type checking for bookings, visas and credits

- **Why:** The user asked for the pending item "Bookings, visas aur credits ke code mein type checking".
- **What:** `// @ts-check` at the top of `server/services/bookings.js`, `visas.js` and `credits.js`, so `npm run check` now checks 14 server files (was 11). TypeScript found 12 problems, all one kind: the list filters `{ status, search, from, to } = {}` had no type, so it read them as an empty object. Each list function (`listBookings`, `listVisas`, `listCredits`) now says its filters are query-string values, the same JSDoc `listPortals` uses. Comments only: the app runs the same code.
- **Checked:** `npm run check` (Types: 0 errors, 14 files); `npm test` 389.

### Settings in five groups, one at a time

- **Why:** The user said the Settings page was too long ("setiing page compact kero ziada lamba hy"), saw the mockup and said "Haan, bana do". On the demo it was 2,796px tall at 1440px wide: 12 cards in two columns.
- **What:** A menu on the left (`public/js/views/settings.js`, `GROUPS`) with five groups; only the chosen one shows:
  - **Company:** the company profile in three columns (email, phone, logo / address / bank, account name, IBAN). The brand colours and the three terms sit under "Brand colours and terms on documents" (a fold), as they rarely change.
  - **Invoicing:** the defaults and the five number prefixes in three columns.
  - **Users and security:** users and the recovery key (admin only).
  - **Backup and data:** data and backup, the second copy, the danger zone (admin only).
  - **App and network:** appearance, office network, updates, help questions, about.
  
  No setting was removed or added; the cards and their forms are the same. The last group opened is remembered on that computer (`localStorage`, with a fallback when it is blocked); `#/settings?tab=backup` opens a group directly. Staff see only Company, Invoicing and App and network. On a phone the menu is one row that scrolls sideways.
- **Height now:** Company, Invoicing, Users and Backup each fit one 900px screen; App and network is 1,334px (five cards).
- **Bug found on the way:** the select hidden behind every searchable list was full width (`select.input` beat `.picker-native`), so the page scrolled sideways to 2,235px on Settings. It is 1px again everywhere (`styles.css`).
- **Checked:** `npm run check`; `npm test` 389; `npm run test:e2e` 57 (the Settings tests open their group; new checks: one group at a time, the group is remembered, no sideways scroll, staff see three groups; the axe audit passes). Demo at 1440px and phone width.

### Settings: sample data only for empty books; Clear all data behind a closed fold

- **Why:** The user worried Danger zone and Load sample data could be clicked by mistake. Both were already guarded (Clear needs RESET typed, checked by the server too, and makes a pre-reset backup; sample data is refused by the server on books with data, after a pre-demo backup), but they sat in plain view. The user agreed to hide them ("do this").
- **Sample data:** The row shows only when the books are empty. New `GET /api/admin/demo` returns `{ allowed }` from `ledgerIsEmpty()` in `server/services/demo.js` (no customers, invoices, bills, bookings or visas), the same rule `assertLedgerEmpty()` uses for loading.
- **Clear all data:** The Danger zone card is now a closed fold "▸ Advanced" at the bottom of Backup and data. Opening it shows Clear all data; RESET and the backup before clearing are unchanged.
- **Checked:** `npm run check`; `npm test` 389; `npm run test:e2e` 57 (new checks: on the demo books `/api/admin/demo` says not allowed and the Load button is hidden; Clear is hidden until the fold is opened). Demo screenshot of Backup and data.

### Release 1.0.26 — `4fd12b7`, tag `v1.0.26`

- **Why:** The user said "Push aur release".
- **What's in it:** statements with fixed column widths (long names no longer push Debit, Credit or Balance off screen or paper, as on Hassan Babar's statement in 1.0.25) and no all-zero ageing row on a settled statement; a supplier top-up lists the bills it paid, also on the portal statement; customers as Individual or Company with a contact person and their own payment days for due dates; Settings in five groups, sample data only for empty books, Clear all data behind a closed Advanced fold; type checking for bookings, visas and credits; the hidden select behind searchable lists back to 1px.
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 389 and `npm run test:e2e` 57. The first push failed: this Mac's DNS did not answer (github.com could not be resolved while 1.1.1.1 was reachable); it was pushed once DNS came back. GitHub run 44296776863: Build (mac), Build (win), Publish release succeeded; the smoke test passed on both. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.26 with the notes); releases/latest is v1.0.26.
- **Old release deleted:** v1.0.21 (tag kept); five releases remain, 1.0.22 to 1.0.26.
- **After the update in the office:** customers with a TRN become companies (none on the real books, so all stay Individual); the user switches company customers by hand and sets their payment days.

### Share on the Mac: WhatsApp opens the customer's chat, Email a new email, the PDF ready to paste

- **Why:** The user said WhatsApp did nothing in Share ("when we share incoice and click in whats app its not work"), then asked for Email too ("dekho email ka b sai kero"). In the desktop app on a Mac, WhatsApp and Email both opened the Mac's general share menu with the PDF; the customer's number and email were not used, so it looked as if nothing happened. Windows already opened the chat or email.
- **Now (`desktop/main.js`, `docs:share`):** on every computer the PDF is saved to Downloads (never over a file already there) and shown in Finder / Explorer, then the customer's WhatsApp chat or a new email opens with the message. On the Mac:
  - WhatsApp opens in its app (`whatsapp://send?phone=…&text=…`, from `config.whatsappAppUrl`), and WhatsApp Web when the app is not installed;
  - the PDF is put on the clipboard as a file, as Finder copies it (`osascript`, the path passed as an argument), so ⌘V attaches it in the chat or the email.
  
  The message says "INV-….pdf is copied: press ⌘V in the chat (the email), or drag it from Downloads". The share menu path is gone (nothing else used it). Electron 44 has no clipboard call for files, hence `osascript`.
- **Checked:** `npm run check`; `npm test` 390 (new: the WhatsApp app link keeps the number and message; no number lets WhatsApp ask; email stays email); `npm run test:e2e` 57. In the desktop app on a demo copy (WhatsApp and Finder not really opened, PDFs saved to a temp folder): WhatsApp → `whatsapp://send?phone=971505550110&text=Dear Rahul Menon…`, Email → `mailto:rahul.menon@example.com?subject=…`, both with the PDF shown and on the clipboard. Not checked: pasting into the real WhatsApp app, and a Mac without WhatsApp installed. One demo PDF from the first try landed in the user's Downloads; it was moved to the Trash.

### Credit account statement (HolidaySpace): top-ups, not one payment per bill

- **Why:** The user said "Holiday space still show payment instead of top ups". 1.0.26 fixed the supplier statement, but HolidaySpace is a credit account, and its portal page builds its statement from `creditPortalLedger()` (`server/services/portals/ledger.js`), which listed every bill paid from a top-up as its own "Payment · …" line (BPMT-…) and no top-up at all.
- **Now:** on a credit account's statement and Ledger, each top-up is one line ("Top-up · Bank transfer", with the "N bills" list of what it paid, from the same `topupUses()` as the supplier statement), and the wallet payments it made are not repeated. Withdrawals from the account show as "Withdrawal" lines. Payments made from the bank straight to a bill still show as payments. The closing balance is what is owed less money paid in and not used yet, and the "matches" check uses the same figure.
- **Checked:** `npm run check`; `npm test` 390 (the credit account test now checks two top-up lines and no payment lines, the first top-up's bills, and the closing balance); `npm run test:e2e` 57. On a read-only copy of the real books (deleted after): HolidaySpace 12–17 Nov shows TOP-2026-0009 (13 bills), TOP-2026-0012 (11 bills), TOP-2026-0014 (11 bills) and closes at AED 0.00.

### Statements: a Details switch

- **Why:** The user asked for a details button ("details wala button rakho details dekhnay k liye") and chose one switch on the statements.
- **What:** Supplier, customer and portal statements have a "Details" switch beside the period. Off: each line shows only its first line (who it was for, or what it was); on: the second line too (passport, visa type and days, PNR, ticket, customer, supplier ref). Print follows the switch. The "N passengers" / "N bills" lists work either way. The choice is remembered on that computer (`localStorage` `netfare.statementDetails`, off by default); helpers `detailsSwitchHtml` / `bindDetailsSwitch` in `public/js/statement-lines.js`, the class `statement-compact` on the statement table.
- **Checked:** `npm run check`; `npm test` 390; `npm run test:e2e` 58 (new: off hides the second line on screen and in print, the choice is remembered, on shows it; the browser tests start with Details on so they can read the second lines; the old "no switch" check now expects one). Demo supplier statement in the browser pane.

### Pay supplier: one transfer for several bills, with bank charges

- **Why:** The user had to pay a supplier AED 1,400 for two visas in one bank transfer. A plain supplier (no portal) could only be paid bill by bill. The user agreed to a "Pay supplier" like the customer's Receive payment ("han ye sai hy") and asked for a bank charges field ("with bank charges field b rakho").
- **What:**
  - **Pay supplier** on the Bills page (choose the supplier) and on a supplier's statement (when something is payable). Amount paid, date, method (no cheques: those stay on each bill so they can be matched), paid from, reference, bank charges, and the supplier's open bills, each named as on the statement. The amount is shared out oldest first and each bill's share can be changed. The whole amount must go on bills.
  - **Books:** new `supplier_payments` table (`SPAY-2026-0001`, `server/services/supplier-payments.js`), one journal entry for the transfer (Dr Trade Payables per bill, Cr bank once, plus 6700 bank charges), and each bill's share as a `bill_payments` row with `supplier_payment_id`, in that entry. Routes `POST /api/bills/supplier-payments`, `GET …/:id`, `POST …/:id/void` (admin).
  - **Statement:** one line "Paid · Bank transfer" with the reference and "N bills ▸" listing each bill and its share (the same list as top-ups), instead of one line per bill.
  - **Voids:** a single share voided on its bill (or by voiding the bill) gives back only that share; "Void SPAY-…" on any of its bills voids the rest and the bank charges. A share cannot be corrected (void and pay again). The bill page says "Part of SPAY-…, one payment for N bills".
- **Checked:** `npm run check`; `npm test` 393 (new `test/supplier-payments.test.js`: refuses an amount not all on bills, more than a bill owes, and cheques; 1,400 + 10.50 charges pays two bills in one entry; the statement line and its bills; one share voided alone, then the rest with the charges; the statement still ties to the ledger); `npm run test:e2e` 59 (new: Pay supplier from the statement shares 700 + 700, saves with charges, both bills paid, one "2 bills" line). Demo Bills page in the browser pane.

### Release 1.0.27 — `3407144`, tag `v1.0.27`

- **Why:** The user said "Push aur release".
- **What's in it:** Pay supplier (one transfer with bank charges for several bills, one statement line with the bills under it); Share on the Mac opening the customer's WhatsApp chat or a new email with the PDF copied for ⌘V; credit account statements (HolidaySpace) showing top-ups with their bills instead of one payment per bill; the statements' Details switch.
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 393 and `npm run test:e2e` 59. GitHub run 45167060537: Build (mac), Build (win), Publish release succeeded; the smoke test passed on both. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.27 with the notes); releases/latest is v1.0.27.
- **Old release deleted:** v1.0.22 (tag kept); five releases remain, 1.0.23 to 1.0.27.
- **To try in the office:** WhatsApp from an invoice's Share (⌘V the PDF into the chat, not checked in the real WhatsApp app yet), Pay supplier for the two visas, HolidaySpace's portal statement.

### Audit fixes after Pay supplier

- **Why:** `/ponytail-audit` found six points in the newest money paths; the user said "do".
- **1. Credit account statement:** a Pay supplier transfer to a credit-account supplier (HolidaySpace) showed as one "Payment" per bill on the portal page while the supplier statement showed one line. `creditPortalLedger` now shows one "Paid · …" line with its bills (shared helper `supplierPaymentShares()` in `statements.js`), also in the page's payments card.
- **2. Void SPAY reachable:** the "Void SPAY-…" button on a bill stays while the transfer is posted, also after that bill's share was voided, so its bank charges can always be undone.
- **3. Smoke test for Share:** `scripts/smoke-desktop.js` now shares a PDF to a WhatsApp link (opening nothing, into a throwaway Downloads) and checks the PDF and the chat link (`whatsapp://…` on the Mac, wa.me on Windows). The same check passed in the dev desktop app.
- **4. Bank & card fees report:** a Pay supplier charge is named as the transfer ("SPAY-… · 2 bills", linking to the supplier statement), not as its first bill.
- **5. Pay supplier button:** on every supplier statement for staff who can edit suppliers, also when the supplier holds money of ours (the net balance hid it).
- **6. Lean:** the Share message text is no longer sent to the desktop app (it travels in the link).
- **Checked:** `npm run check`; `npm test` 394 (new: a credit account shows one transfer line with two bills; the fees report names the transfer); `npm run test:e2e` 59; the Share smoke check in the dev desktop app.

### Release 1.0.28 — `66cf2a9`, tag `v1.0.28`

- **Why:** The user said "Push aur release".
- **What's in it:** the audit fixes after Pay supplier: a transfer to a credit-account supplier is one line on the portal page; Void SPAY stays on its bills until the transfer is void; the fees report names the transfer; Pay supplier on every supplier statement; the Share message no longer sent twice; the release check tests Share to WhatsApp.
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 394 and `npm run test:e2e` 59. GitHub run 45170133005: Build (mac), Build (win), Publish release succeeded; the smoke test, now with "shares to the WhatsApp chat", passed on both. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.28); releases/latest is v1.0.28.
- **Old release deleted:** v1.0.23 (tag kept); five releases remain, 1.0.24 to 1.0.28.

### Invoice: no customer number under Bill to

- **Why:** The user said the invoice should not print "CUS-0026" ("INVOICE PAY CUS-0026 AYSA NAI anna chaiye right ?", then "Haan, invoice se hatao"). It sat unlabelled before the address, means nothing to the customer, shows how many customers there are, and a UAE tax invoice does not need it.
- **What:** `public/js/views/invoice-detail.js` Bill to starts with the address. The customer number stays on the statement ("Customer no. …"), in the customer list and search, and beside the name on the customer's page.
- **Checked:** `npm run check`; `npm run test:e2e` 59 (the visa invoice test now checks the Bill to has no CUS number).

### Company logo kept sharp for print and PDF

- **Why:** The user sent INV-2026-0070.pdf and asked why the logo is not clear in the PDF and in print ("LOGO ITNA CLEAR Q NAI HY PDF ME OR PRINT ME ?"), then said "Haan, theek karo".
- **Cause:** Settings shrank every logo to 480 pixels wide on upload. The Shikra logo in the books is 480 × 83 pixels; it prints about 2.3 inches wide (220 CSS px), where sharp print needs about 700 pixels, and a zoomed PDF more.
- **What:** `shrinkImage()` in `public/js/views/settings.js` keeps a logo up to 1,200 pixels wide with high-quality smoothing. A PNG too large for the books (the 300 KB limit is unchanged) is first made narrower (900, then 600 pixels), keeping its clear background; JPG is the last step.
- **Note:** the logo already saved stays 480 pixels. The user uploads the original logo file again in Settings → Company after the update.
- **Checked:** `npm run check`; `npm run test:e2e` 60 (new: a 2,400-pixel logo becomes a 1,200-pixel PNG). The PDF itself could not be opened as a picture here (no PDF renderer on this Mac); the cause was confirmed from the saved logo's size.

### Invoice: company details lined up under the logo

- **Why:** On the printed INV-2026-0070 the logo started a little to the right of the address under it, and the four detail lines sat loose and far below it. The user wanted only that adjusted, keeping the four lines ("jesa print me hy na mene just nichay company ki details adjustment ka bola hy", "4 lines rehne do").
- **What:**
  - `public/js/views/settings.js`: on upload, the logo's clear or white edges are cut off (`inkBox()`), so its ink starts on the same edge as the address. The saved Shikra logo had about 5 pixels of empty space on its left.
  - `public/css/styles.css`: with a logo, the details sit 6px under it (was 10px) at line height 1.45 (was 1.6). Still four lines; nothing else on the invoice changed.
- **Note:** the saved logo is trimmed when it is uploaded again (needed anyway for the sharper logo).
- **Checked:** `npm run check`; `npm run test:e2e` 60 (the logo test now checks that clear margins are cut: a 2,100 × 210 logo inside margins becomes 1,200 × 120). On a copy of the real books (deleted after), uploading the saved logo again gave 462 × 67 and the printed header lines up.

### Release 1.0.29 — `e90eb68`, tag `v1.0.29`

- **Why:** The user said "Push aur release".
- **What's in it:** the company logo kept up to 1,200 pixels with smooth shrinking; empty edges cut off a logo on upload, with the details under it closer and lined up; invoices without the internal customer number under Bill to.
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 394 and `npm run test:e2e` 60. GitHub run 45207139148 (8m40s): Build (mac), Build (win), Publish release succeeded; the smoke test passed on both. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.29); releases/latest is v1.0.29.
- **Old release deleted:** v1.0.24 (tag kept); five releases remain, 1.0.25 to 1.0.29.
- **After the update in the office:** upload the logo again in Settings → Company (the original, largest file if there is one).

### Reminders: suggestions, WhatsApp, quick times, snooze choices, given to a person, late count

- **Why:** The user asked to improve Reminders, saw a mockup of six ideas and said "Sab bana do". On the real books reminders are mostly about collecting money and booking work ("Payment Reminder", "Installments", "Issue Flight G9").
- **What:**
  1. **Invoice and customer links, WhatsApp:** a reminder can be linked to an invoice or a customer too ("Add reminder" in the More menu of an invoice and of a customer's page). A reminder whose customer has a phone shows **WhatsApp**: the customer's chat opens with a message (for an invoice: its number, what is still due and when it was due; for a customer: what is due on the account).
  2. **Suggested:** the Reminders page lists what the books suggest: invoices past their due date, bookings travelling today or tomorrow with a passenger's ticket number missing, and visas submitted 10 or more days ago with no result. **Remind** makes the reminder (tomorrow 10:00, linked); **Ignore** keeps it away (`reminder_dismissals`). One already linked to an open reminder is left out, and each kind only shows to staff who may see invoices, bookings or visas. Five show; the rest wait behind "N more".
  3. **Quick times and snooze:** the form has Today, Tomorrow 10:00, Next week and, from a booking, 1 day before travel. Snooze offers 10 minutes, 1 hour or tomorrow 9:00, also before a reminder is late.
  4. **Given to a person:** "For" lists Me, Everyone and each active user. The person it is for and the one who made it both see and can change it (`made_by_user_id`).
  5. **Late count on the menu:** a red number beside Reminders.
  6. **Dock:** the desktop app shows the late count on its icon (Mac; `netfareApp.setBadge`, IPC `app:badge`).
- **Data:** the `reminders` table is copied once into a new shape (SQLite cannot change its CHECK) to allow invoice and customer links and add `made_by_user_id`; existing reminders keep their ids and makers. New table `reminder_dismissals`.
- **Fixed on the way:** two refreshes of the Reminders page at once bound "New reminder" twice, so one click opened two forms. The button is now bound before the page waits for data.
- **Checked:** `npm run check`; `npm test` 397 (new: giving a reminder to someone, an invoice link with the customer's phone and what is due, suggestions skip what is reminded or ignored and follow rights, the table migration keeps old reminders); `npm run test:e2e` 61 (new: Remind on a suggested invoice, its WhatsApp message, snooze 1 hour, quick time Tomorrow 10:00, the For list, the late count). The Dock number checked in the dev desktop app, and added to the release smoke test. On a read-only copy of the real books the Suggested list would show 5 invoices and 20 visas (visas stay "submitted" until marked approved or issued in Netfare).

### Audit fixes after the Reminders work

- **Why:** `/ponytail-audit` found five points in the new Reminders code; the user said "fix all and nice to have aslo".
- **1. WhatsApp from a reminder opens the app:** in the desktop app on a Mac, a wa.me link (a reminder's WhatsApp button) now opens `whatsapp://…` like Share does, falling back to WhatsApp Web (`desktop/main.js`, window open handler). The release smoke test checks it.
- **2. Ignore lasts a week:** an ignored suggestion comes back after 7 days if it is still open (an overdue invoice cannot drop out of sight for good after one wrong click); ignoring again starts a new week.
- **3. Late count cleared on sign-out:** when the check for due reminders fails (signed out, session ended), the menu and Dock counts go to zero.
- **4. Visa suggestion wording:** "Open since …" instead of "Submitted …", as the date is the visa invoice's date.
- **5. Menu count after a redraw:** the red number is put back as soon as the menu is drawn again (side or top menu), not after the next 20-second check; it only touches the page when the number changes.
- **Checked:** `npm run check`; `npm test` 397 (the suggestions test now checks a week-old Ignore comes back and ignoring again resets it); `npm run test:e2e` 61 (the count comes back right after it is removed); in the dev desktop app a wa.me link opened `whatsapp://send?phone=…&text=…`.

### DSR in the counter format: Cash, Card, Bank and Credit columns, cash in hand, supplier and wallet balances

- **Why:** The user sent a counter DSR (Cozmo, 9 Jan 2019) and asked to improve Netfare's Daily Sales Report to that format ("i need to improve daily sale report , according to givem format"), then to add suppliers and portal wallets with a balance, only those not at zero ("supplier or portal wallet ki b summary jis me balance ho ya minus bus wohi dikhay baki nai"). Mockups from the 12 Nov books were approved ("Haan, bana do").
- **What (`public/js/views/reports/daily-sales.js`):**
  - Ticket, visa and service lists show how each sale was settled in its own columns, **Cash, Card, Bank, Credit** (Credit = still unpaid), each totalled, instead of "Paid by" chips and Due. An **Adv.** column (advance or credit note used) shows only when a sale used one. Tickets also show **Fare** and **S.Fee** in their own columns.
  - Money received for older invoices has Cash, Card and Bank columns.
  - **Summary · cash in hand:** opening cash, sales paid in cash, received for older invoices, other cash in (when any), paid out and deposited, and cash in hand (the cash closing).
  - **Suppliers and portal wallets** at the end of the period: only those with a balance, with their kind (Supplier, Wallet, Credit account); plus is what we owe, minus is money of ours with them. The figure is each supplier's statement closing (`partyBalances()` in `server/services/reports/daily-sales.js`, `sections.parties`).
- **Checked:** `npm run check`; `npm test` 398 (new: a supplier at 0.00 is left out, a topped-up wallet is a minus, every balance equals the supplier statement); `npm run test:e2e` 61 (the DSR test now reads the Cash, Card, Bank, Credit columns, the cash in hand against the cash closing, and the supplier box). The 12 Nov DSR printed from a read-only copy of the real books (deleted after): visas 7,235.36 = cash 1,150.00 + card 2,895.36 + bank 2,050.00 + credit 1,140.00; cash in hand 0.00; HolidaySpace 3,200.00 owed, the four wallets at 0.00 not listed.

### DSR audit fixes: one page number, no leftover chip styles, a clear cash line

- **Why:** `/ponytail-audit` after the counter-format DSR; the user said "do fix and nice to have".
- **1. One page number:** the printed DSR had "Page 1 of 3" twice (its own at the bottom centre and the general one at the bottom right). `@page dsr` now turns the bottom-right one off. Checked on the 12 Nov DSR from a read-only copy of the real books (deleted after): one page number per page.
- **2. Leftover styles:** the `.dsr-pay` rules for the old "Paid by" chips are gone (nothing used them).
- **3. Cash line:** when sales paid in cash went to an account outside the cash figures (for example Petty Cash), the summary showed "Other cash in" with a minus. That case now reads "Paid in cash, kept outside the cash account"; "Other cash in" shows only when it is more than zero.
- **Checked:** `npm run check`; `npm run test:e2e` 61.

### DSR laid out like the approved mockup: list tables, then the closing boxes

- **Why:** The DSR still had the old layout (tiles, folds, sections) with the new columns inside; the user sent the mockup image and said "jesa mockup dekhaya aysa to bilkul nai hy dsr dekho".
- **What (`public/js/views/reports/daily-sales.js`, rewritten; `public/css/styles.css`):**
  - Header: report name, company, date and currency on the left; printed time and by whom on the right. Staff picker and Show profit sit under it.
  - Titled list tables: **Ticket Sales List**, **Visa Sales List**, Service Sales List (only with rows), **Cancellations & Refunds** (only with rows), **Received for older invoices**. Short numbers (INV-0022), the ticket/PNR or visa number under the invoice, the payer under the applicant, blank cells for zero, a total row.
  - Closing boxes in a grid: **Payments** (money out by kind, refunds, total), **Summary · cash in hand** (its lines always add up to cash in hand; anything the shown lines miss goes on "Other cash in" or "Paid in cash, kept outside the cash account"), **By how it was paid · sales** (with Cancellations and Net sales when there are any), **Bank Account**, **Suppliers and portal wallets**, and By staff when more than one.
  - The old tile, card, bar, fold and section styles and the fold click handler (`reports.js`) are gone.
- **Checked:** `npm run check`; `npm test` 398; `npm run test:e2e` 61 (the DSR test reads the list titles and columns, checks the modes box adds to Total sales and the cash box lines add to Cash in hand). The 12 Nov DSR printed from a read-only copy of the real books (deleted after): 2 pages, figures unchanged (visas 7,235.36; cash in hand 0.00; bank closing 1,489.20; HolidaySpace 3,200.00 owed).

### DSR mockup audit fixes: refunds counted once, tests that can fail, full-width empty rows

- **Why:** `/ponytail-audit` of the mockup DSR; the user said "Fix all three".
- **1. Refunds counted once:** the Payments box added a "Refunds paid" line on top of the money-out lines, which already hold the refund (as "Customer refunds" and the like), so a refund was counted twice in the total. The extra line is gone; refunds still show in full under Cancellations & Refunds.
- **2. Tests that can fail:** the DSR e2e test now checks that Total sales equals the Total columns of the ticket, visa and service lists, and that the Payments total (and its lines) equals cash out plus bank out. Run against the old code it failed (-300.00 against -200.00), as it should.
- **3. Empty rows:** "No ticket sales" and "No visa sales" span the whole table also with Show profit and the Adv. column on.
- **Checked:** `npm run check`; `npm run test:e2e` 61.

### DSR: right net sales with a sale cancelled before payment, a plain "Cancelled" note, boxes on one page

- **Why:** The user sent a demo DSR print (Claude11.pdf, 1–25 Nov) and said "see the pdf"; three problems were found and the user said "Haan, teeno fix karo".
- **1. Net sales:** a ticket of 490.00 sold unpaid and then cancelled had no amount in any column, so "Total sales" read 1,000.00 and Net sales 510.00 (the 490.00 taken off twice). Total sales is now the lists' total (1,490.00), and the box shows what no column holds: "Cancelled before payment", "Security deposits (not sales)" (deposit money in a visa row's columns) and "Paid from a security deposit". Then Cancellations −490.00 and Net sales 1,000.00. The server gives each sale `unpaid_cancelled_cents` and `from_deposit_cents` (`server/services/reports/dsr-sections.js`).
- **2. Cancelled note:** the struck-through "Cancelled" pill made the ticket row wide; it is now a short red line "Cancelled · CNC-0001".
- **3. One page:** the closing boxes print smaller, so the suppliers box no longer goes alone to page 2 (each box still never splits across pages).
- **Checked:** `npm run check`; `npm test` 399 (new: a ticket cancelled with 1,000.00 unpaid shows it as `unpaid_cancelled_cents`, and on every sale the columns − deposit + from deposit + unpaid cancelled = the total); `npm run test:e2e` 61. The same demo DSR printed from a copy (deleted after): 1 page, Total sales 1,490.00, Net sales 1,000.00.

### DSR closing boxes: no gap under a short box

- **Why:** The user selected the boxes on the DSR page and asked "why gap bro ?": the boxes sat in a grid of rows, so the short Payments box left an empty space beside the tall cash box.
- **What:** the boxes now stand in two columns that stack on their own (`.dsr-col`): Payments, By how it was paid and Suppliers on the left; Summary · cash in hand, Bank and By staff on the right. On a phone they are one column as before.
- **Checked:** `npm run check`; `npm run test:e2e` 61; on the demo (1–25 Nov) at desktop width each box starts right under the one above it, and at phone width they stack in one column. The demo server had been running the old server code, so "Cancelled before payment" was missing in the user's screenshot; after a restart it shows.

### DSR deposit audit fixes: a test with a deposit, deposit cash on its own line

- **Why:** `/ponytail-audit` of the last two DSR changes; the user said "Fix both".
- **1. Test with a deposit:** the "every sale adds up" check had no visa with a security deposit, and the e2e DSR test runs before the deposit test. A new unit test takes a 1,000.00 cash deposit with a 500.00 visa, pays 200.00 of the invoice from the deposit and 100.00 in cash, and checks every sale still adds up to its total.
- **2. Deposit cash on its own line:** deposit cash sits in the visa row's Cash column, so the cash box showed it as "Visa sales (cash)". The server now gives each visa row `deposit_cash_cents` (`server/services/reports/dsr-sections.js`), and the cash box shows "Security deposits (cash)" on its own line, with visa sales without it. Cash in hand is unchanged.
- **Checked:** `npm run check`; `npm test` 400; `npm run test:e2e` 61.

### Release 1.0.30 — `cff3ae3`, tag `v1.0.30`

- **Why:** The user said "Push aur release".
- **What's in it:** Reminders (suggestions for overdue invoices, travel without a ticket and visas open 10 days or more; WhatsApp; quick times and snooze choices; given to a staff member; late count on the menu and the Dock) with their audit fixes; the Daily Sales Report in the counter format laid out like the approved mockup (Ticket and Visa Sales lists with Cash, Card, Bank and Credit columns; boxes for payments, cash in hand, sales by how they were paid, the bank, and suppliers and wallets), with its audit fixes (refunds counted once, right net sales after a cancellation before payment, deposit cash on its own line, one page number, no gaps between boxes).
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 400 and `npm run test:e2e` 61. GitHub run 45593839049 (2m40s) succeeded; the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.30); releases/latest is v1.0.30.
- **Old release deleted:** v1.0.25 (tag kept); five releases remain, 1.0.26 to 1.0.30.

### DSR: money moved to petty cash or the bank is a move, not a payment; a Petty cash box

- **Why:** The user moved 20.00 from Cash to Petty Cash and asked how the DSR shows it ("mene petty cash me 20 cash add kiya to dsr me kesay show ho raha hy"). It showed as "Cash deposited / transferred −20" under Payments and inside "Refunds and payments (cash)", and petty cash was not in the DSR at all. A mockup was approved ("Haan, bana do").
- **What:**
  - Server (`server/services/reports/dsr-sections.js`): petty cash (1020) is counted with its own position (`summary.position.petty`), and the period's cash deposits and transfers come as `sections.transfers` (number, from and to account, amount, void ones too).
  - Payments: a move between our own accounts is no longer in the money-out lines or the Total; it is listed under "Moved between our accounts" (for example "Cash to Petty Cash · DEP-0004 20.00").
  - Summary · cash in hand: "Moved to Petty Cash −20.00" (or "Moved to …" / "Moved from …" for the bank) on its own line; "Refunds and payments (cash)" is only what was paid out. Cash in hand is unchanged.
  - A **Petty Cash** box (opening, in, spent, closing) when petty cash had a balance or a movement.
- **Checked:** `npm run check`; `npm test` 401 (new: a move of 20.00 from cash to petty cash is listed, its flow is 20.00 out of cash and into petty cash, and both positions close right); `npm run test:e2e` 61 (the DSR test moves 20.00 to petty cash: it is listed under the moves, not in the payments total, the cash box still adds up, the petty cash box shows it). Today's DSR (25 Nov) printed from a read-only copy of the real books (deleted after): Payments 0.00, Cash to Petty Cash · DEP-0004 20.00, cash in hand 1,850.00, Petty Cash closing 20.00, one page.

### DSR suppliers and wallets: our money a green plus, what we owe a black minus

- **Why:** The user said the supplier and wallet balances read the wrong way round: money of ours in a wallet should show without a minus in green, and money we owe a supplier with a minus in black ("agar kisi me balance ho to - nai just green show ho or agar kisi ka paisa dena ho humne to - me ho black color").
- **What:** the box shows each balance the other way round from the supplier statement (`-balance_cents`): Akbar Travel Online Wallet 24.60 in green, HolidaySpace −1,780.00 in black; the Net (or "We owe in all") follows the same rule and is green only when it is in our favour. The server figures are unchanged.
- **Checked:** `npm run check`; `npm run test:e2e` 61; today's DSR from a read-only copy of the real books (deleted after): Akbar Travel 24.60 green, HolidaySpace −1,780.00 black, Net −1,755.40 black.

### Release 1.0.31 — `0fd0e62`, tag `v1.0.31`

- **Why:** The user said "Push aur release".
- **What's in it:** in the Daily Sales Report, money moved between our own accounts (cash to petty cash or the bank) is a move, not a payment, with its own line in cash in hand and a Petty Cash box; in Suppliers and portal wallets, our money in a wallet is a green plus and money we owe a black minus.
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 401 and `npm run test:e2e` 61. GitHub run 45598883194 (3m45s) succeeded; the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.31); releases/latest is v1.0.31.
- **Old release deleted:** v1.0.26 (tag kept); five releases remain, 1.0.27 to 1.0.31.

### DSR petty cash audit fixes: moves apart from spending, a voided move is a move back, wallet signs tested, petty-only days shown

- **Why:** `/ponytail-audit` of the petty cash and wallet sign changes; the user said "Fix all four".
- **1. Moves apart from spending:** the Petty Cash box called all money out "Spent", so 20.00 moved back to Cash read as spending. It now shows "From Cash", "Back to Cash" (and "Other in" when there is any) from the list of moves, and Spent is only what left petty cash for anything else.
- **2. A voided move is a move back:** the void of a cash deposit was counted as a general reversal, so on the void day petty cash showed "Spent" and cash "Other cash in". The ledger query now counts a cash deposit's void entry as a move (`server/services/reports/dsr-sections.js`), and the list of moves shows it on its own date as "Void of DEP-… · Petty Cash to Cash"; the original shows "(voided)".
- **3. Wallet signs tested:** the DSR e2e test tops up a wallet today and checks it shows 100.00 (no minus) in green.
- **4. Petty-only days:** a day with only a move or petty cash spending now shows the report, not "No sales in this period".
- **Also:** the supplier statement e2e test now opens the wallet whose top-up paid bills by name (it took the first wallet, which became the DSR test's new one).
- **Checked:** `npm run check`; `npm test` 402 (new: a move voided the next day is a move back that day, not a reversal); `npm run test:e2e` 61 (the DSR test also moves 5.00 back to cash: "Back to Cash −5.00", and the petty cash lines add up to its closing).

### DSR suppliers and wallets: no Net line

- **Why:** The user asked "suppliers k nichay net total nai anna chaiye right ?" and then "bana do": adding our money in wallets to what we owe suppliers gives a figure that is neither (today −1,755.40).
- **What:** the Suppliers and portal wallets box lists each supplier and wallet with its own balance and no total line.
- **Checked:** `npm run check`; `npm run test:e2e` 61.

### Release 1.0.32 — `a3fdacb`, tag `v1.0.32`

- **Why:** The user said "Push aur release".
- **What's in it:** the DSR petty cash audit fixes (moves in and back shown apart from spending, a voided move shown as a move back, petty-only days shown, wallet signs tested) and no Net line under suppliers and wallets.
- **Checked:** a clean copy of main passed `npm run check`, `npm test` 402 and `npm run test:e2e` 61. The first push failed (github.com could not be resolved; the Mac was offline for a while) and went through once the network was back. GitHub run 45601380731 (3m11s) succeeded; the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.32); releases/latest is v1.0.32.
- **Old release deleted:** v1.0.27 (tag kept); five releases remain, 1.0.28 to 1.0.32.

### DSR moves: a corrected move reads as one move, one net line per account

- **Why:** `/ponytail-audit` of the petty cash fixes; the user said "Fix both".
- **1. Corrected moves:** a correction voids the old move on its own date and posts a new one, so the DSR listed three moves (the old one, its void, the new one) and the cash box showed "Moved to Petty Cash −45" and "Moved from Petty Cash +20" for a move corrected from 20.00 to 25.00. Now a move and its void that both fall in the period are left out of the list, and the cash and petty cash boxes show one net line per other account ("Moved to Petty Cash −25", "From Cash 25"). The background totals still use every move, so the boxes add up.
- **2. Old comment:** a stale comment over the moves helper is gone.
- **Checked:** `npm run check`; `npm test` 402; `npm run test:e2e` 61 (the DSR test moves 20.00 to petty cash, 5.00 back, and corrects a 10.00 move to 15.00: the list shows the 20.00, 5.00 and 15.00 moves and no void, the cash box one line "Moved to Petty Cash −30.00", the petty cash box "From Cash 30.00" and Spent 0.00, and every box adds up).
- **Noticed:** `npm run check` (`node --check`) does not catch a duplicate name in the browser files (an `import` file is read as a script); the e2e tests do.

### `npm run check` checks the browser files too

- **Why:** `/ponytail-audit` found that `node --check` passes any file with `import`/`export` without parsing it (Node 22), so the 104 browser modules in `public/js` were never checked; the user said "Haan, fix 1".
- **What (`scripts/check.js`):** a file with an `import` or `export` line is checked as a module (`node --input-type=module --check`, the source on stdin); other files as before.
- **Checked:** `npm run check` passes on the repo; with a broken line added to `public/js/views/reports/daily-sales.js` it failed with "Syntax error: public/js/views/reports/daily-sales.js" (file restored after).

### DSR moves: four one-use lists folded into their totals

- **Why:** the "nice to have" from `/ponytail-audit`; the user asked what it meant and said "ok do".
- **What:** in `closingBoxes` the move lists `movedOut`, `movedIn`, `pettyIn` and `pettyOut` were only used for their totals since the net lines; the totals now call `movedBy` directly (−4 lines). Nothing on the page changes.
- **Checked:** `npm run check`; `npm run test:e2e` 61.

### Release 1.0.33 — `613e992`, tag `v1.0.33`

- **Why:** The user checked the DSR on the demo server and said "Push aur release".
- **What's in it:** a move corrected or voided in the same period is no longer listed with its void, and cash in hand and petty cash show one net line per account; `npm run check` checks the browser files too; four one-use move lists folded into their totals.
- **Checked:** a clean copy of main passed `npm run check` (299 files), `npm test` 402 and `npm run test:e2e` 61. Before the release, the demo server (port 4792, scratch data) had 5 moves added, one corrected: the list showed DEP-0001, 0002, 0004 and 0005 (not the corrected 0003 or its void), cash in hand "Moved from Bank Account 500.00" and "Moved to Petty Cash −30.00", Petty Cash "From Cash 30.00", every box added up, no console errors. GitHub run 45637482924 (8m31s) succeeded; the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.33); releases/latest is v1.0.33.
- **Old release deleted:** v1.0.28 (tag kept); five releases remain, 1.0.29 to 1.0.33.

### Folder clean-up: old builds to the Trash, stale ignore rules gone

- **Why:** The user asked to organise and clean the whole folder ("pura folder orgnise and clean kero", then "jo b faltu hy or humaray current system se match nai kerta hata do").
- **What:** `desktop/dist` (975 MB of old local .dmg builds; releases are built on GitHub), `desktop/build` (34 MB, made again by `scripts/build-desktop.js`) and `netfare-website.zip` (made again by `npm run website:zip`) went to the Trash on Mac SSD (not emptied). `.gitignore` lost `test-results/` and `OpenCode*.pdf`, which nothing makes any more; the old "phase4-check" server (another session's folder) left `.claude/launch.json` (not in git). The code folders were left as they are: every script is used (package.json, tests or DESIGN.md), and moving files would only break imports, tests and the build.
- **Left alone:** `data/` (a 2 Nov dev database inside the project, not the real books) because of the rule never to touch `data/accounting.db`; the user can move it to the Trash.
- **Checked:** `git status` showed no tracked file touched before this commit; `npm run check` (299 files) and `npm test` 402 pass; the folder went from about 1.5 GB to 528 MB.

### Handover file for any AI or developer: AGENTS.md

- **Why:** The owner asked for the folder to explain everything A to Z to any AI connected later, even after this session ends, so work starts where it stopped and nothing is missed ("folder ko aysa banao k agar ye session hatam b ho jay … sub a to z us ko pata chal jay … remember this always").
- **What:** `AGENTS.md` (read by most AI coding tools) holds what Netfare is, where the code, the real books, the installed app and the logo live, the binding safety rules, how the owner works (Roman Urdu, mockup first, changes.md with every change, no AI trailers, push only when asked), the commands, the demo server, push and release steps, where things stand (1.0.33), open items and lessons learned. `CLAUDE.md` loads it for Claude Code (`@AGENTS.md`). The stale "Next session" steps (Phase 1 commit `49b3f93`) now point to `AGENTS.md`.
- **Checked:** facts in it checked against the code: version lines (1.0.33 in all four places), the session cookie name (`server/routes/auth.js`), sessions stored as a sha256 hash (`server/services/auth.js`), `/api/admin/reset` and `/api/admin/demo` (`server/routes/admin.js`), the smoke-test line, the e2e Chrome path; `npm run check` passes.

### AGENTS.md: nothing for the owner to repeat; pointers for other AI tools

- **Why:** The owner asked that any AI attached to the folder learns everything, so they never have to repeat themselves ("aysa banao file k kisi b ai k sath folder attach ker k sub us ko pata lag jay kuch b muje repeat na kerna paray").
- **What:** `AGENTS.md` gained a first-session checklist, the owner's usual phrases and what each means ("bana do", "Sirf push", "Push aur release", "fix 1 and 3"…), business words (jobs, portals as wallets or credit accounts, DSR, moves, deposits, cancellations), every document number prefix (from `server/services/numbering.js` and `server/party-numbers.js`) and the main account codes (from `server/default-accounts.js`). `GEMINI.md` and `.github/copilot-instructions.md` point to it, like `CLAUDE.md`.
- **Checked:** prefixes and account codes read from the code; the four portals from the real books (read-only); `npm run check` passes.

### AGENTS.md audit fixes: no stale push claim, setup facts added, clearer rule 1, no counts

- **Why:** `/ponytail-audit` of the handover files; the user said "Fix all four".
- **1. No stale push claim:** "`main` is pushed and level with GitHub" was already false (2 commits ahead); it now says to check with `git status -sb`.
- **2. Setup facts:** three facts that lived only in Claude's private memory are now in the file: `npm install` needs `npm_config_cache=<temp folder>` (root-owned `~/.npm`), commits use the repo's GitHub noreply email, and a fresh `gh` login uses a device code the owner approves in the browser.
- **3. Rule 1:** names both the old `data/` books and the real books in `~/Library/Application Support/Netfare/data/`, and points to the guard in `server/data-dir.js`.
- **4. No counts:** the Commands section no longer gives file and test counts that change with every commit.
- **Checked:** read against the code and git config; `npm run check` passes.

### Visa deposit on a credit supplier's account: a bill on their statement, paid with Pay supplier

- **Why:** The owner took a 2,040.00 security deposit on VIS-2026-0053 and passed it to HolidaySpace, a credit supplier, but the app could only take it out of the bank or a wallet, so the bank showed 2,040.00 out that was never sent and the HolidaySpace statement did not show the deposit with the applicant ("supplier me jesay amount jati hy us applicant k sath deposit b jana chaiye na"). A mockup was approved ("Haan, bana do").
- **What:**
  - Pay to supplier on the deposit card has a third choice, **On the supplier's account (pay later)**, listing active credit portals ("HolidaySpace · add to what we owe"). No method field: no money moves.
  - Server (`server/services/visa-deposits.js`, `depositOnAccount`): the deposit becomes a received supplier bill to that supplier, one line on 1460 Refundable Deposits Paid ("Security deposit SD-… · VIS-… · applicant"), so Dr 1460 / Cr 2000. The bill is not linked to the visa, so it is not a visa cost. The deposit step keeps the bill (`visa_deposit_events.bill_id`, new column) and its number as the reference.
  - The bill shows on the supplier statement and is paid with Pay supplier like any bill.
  - Voiding the step on the deposit card voids the bill; it is refused while the bill is paid ("void that payment first"). The bill cannot be voided or corrected from Bills (`depositOnBill` in `server/services/bills.js`, guard in `corrections.js`). `createBill` takes `allowAccountIds` so a workflow may bill to the system account 1460.
- **Not done:** a credit supplier returning the deposit by reducing what we owe; a return still goes into bank, cash or a wallet.
- **Checked:** `npm run check`; `npm test` 403 (new: on account the bank does not change, the bill is on the supplier statement and not a visa cost, Bills void and correction are refused, Pay supplier pays it, the step cannot be voided while paid, after the payment is voided the step voids the bill, ledger checks match; `document-moves.test.js` lists the new link as left out on purpose); `npm run test:e2e` 61 (the deposit test puts the 2,500.00 still held on a new credit supplier through the form: no method field, a 2,500.00 bill to that supplier, deposit and payables checks match).
- **AGENTS.md:** where things stand and open items updated (redo SD-2026-0001 after the update).

### Deposit on account audit fixes: no return before the bill is paid, one lookup

- **Why:** `/ponytail-audit` of the deposit-on-account change; the user said "Fix both".
- **1. No return before paying:** "Returned by supplier" could be recorded for a deposit put on the supplier's account whose bill was still unpaid, so the bank showed money that never came in while the bill stayed owed. `supplierReturn` now refuses while that bill is not fully paid: "BILL-… for this deposit is not paid yet. Void the "Paid to supplier" step instead."
- **2. One lookup:** `voidBill` asks once whether a bill belongs to a deposit.
- **AGENTS.md:** the not-released note mentions the new rule.
- **Checked:** `npm run check`; `npm test` 403 (the on-account test now tries a return before paying: refused and the bank unchanged; after paying, a return works and voids again); `npm run test:e2e` 61.

### Visa deposit "Not received yet": due on the visa, received with the invoice from Receive payment

- **Why:** On the New visa form, choosing "Received by" and "Received into" recorded the deposit as received at once, even when the customer had paid nothing ("jab k full invoice abi unpaid hy client ne dia hi nai abi"). The owner wanted it cleared where customer payments are received ("jesay hum record payment or received payment kerty hy customer me waha hi isko b clear hona chaiye"). A mockup was approved ("Haan, bana do").
- **What:**
  - New visa form: "Received by" has **Not received yet**; "Received into" then hides and nothing is posted.
  - Server (`server/services/visa-deposits.js`): `collectDeposit` with `not_received` makes the deposit with `is_due = 1` (new column) and no entry; status **due**. `receiveDeposit` (route `POST /visa-deposits/:id/receive`) posts it in full (Dr bank or cash / Cr 2600, the same "collect" step as before, `postCollect`). A due deposit is dropped with the void button (nothing was posted). Pay to supplier, refund and the rest wait until it is received.
  - Deposit card: a **Due** badge, "AED … not received yet", and **Receive AED …**.
  - Customer **Receive payment** lists the customer's due deposits under the invoices with a tick, ticked once the amount covers the invoices and the deposit in full. `receivePayment` takes `deposits`: each is received on its own entry with the receipt number as reference; the receipt (RCP) is the invoice part only, and with only deposits no receipt is made.
- **Not built yet (in AGENTS.md):** "Deposit goes to: With the visa to the supplier" on the form, "Deposit due" on the customer statement, due deposits in the invoice's own Record payment.
- **Checked:** `npm run check`; `npm test` 404 (new: a group with a not-received deposit makes a due deposit with no entry; it cannot go to a supplier; Receive payment of 3,070 pays the 1,030 invoice and receives the 2,040 deposit, the bank gets 3,070, the receipt is 1,030, the deposit is held with the receipt as reference, a second receive is refused; a deposit alone is received with no receipt; a due deposit is dropped; ledger checks match); `npm run test:e2e` 62 (new: a not-received deposit shows Due and Receive on the visa, Receive payment of 3,070 ticks it and receives it, deposits, receivables and trial balance match; the ageing test waits for the first statement table, as a customer with a deposit has two). Demo server (scratch data): the card showed "Due · AED 2,040.00 not received yet" and the Receive button; Receive payment listed SD-2026-0001 under the invoices and ticked it once the amount covered everything.

### Visa form "Deposit goes to": with the visa to the supplier, on submit

- **Why:** The rest of the approved deposit mockup; the owner said "Haan, woh bhi". The deposit should go to the supplier with the applicant ("supplier me jesay amount jati hy us applicant k sath deposit b jana chaiye").
- **What:**
  - New visa form, Security deposit: **Deposit goes to: Keep with us / With the visa to the supplier** (default Keep with us). Saved on the deposit (`visa_deposits.send_with_visa`, new column).
  - On submit (`submitVisa` → `sendWithVisa` in `server/services/visa-deposits.js`), each received deposit marked this way goes to the supplier of the visa's bill: a credit portal gets it on account (a bill, Dr 1460 / Cr 2000), a prepaid portal pays it from its wallet. If it cannot go (the supplier has no portal, the wallet is too low, the visa has no supplier bill), it stays with us and the submit returns a warning to pay it from the deposit card.
  - A due deposit marked this way goes when it is received, if the visa is already submitted (`receiveDeposit`).
- **Checked:** `npm run check`; `npm test` 405 (new: a received deposit for a credit supplier goes on account at submit, not before, with no bank payment out; a supplier with no portal leaves it with us and a warning; a due one goes on receipt; ledger checks match); `npm run test:e2e` 62 (the visa form shows Keep with us by default). Demo server (scratch data): with Not received yet and With the visa to the supplier chosen, "Received into" hides and the choice shows.
- **AGENTS.md:** where things stand and the not-built list updated.

### Due deposit audit fixes: none received on a cancelled visa, a voided receipt undoes its deposits

- **Why:** `/ponytail-audit` of the new deposit commits; the user said "Fix both".
- **1. Cancelled or rejected visa:** a due deposit could still be received (and Receive payment ticked it), booking customer money as a deposit for a visa that no longer runs. `receiveDeposit` now refuses ("… is rejected: drop deposit … with the void button"), and the due list for Receive payment leaves such deposits out.
- **2. Voided receipt:** voiding a receipt undid only its invoice part; deposits received with it stayed received. `voidAdvance` now calls `undoReceivedWith`: each deposit whose collect step carries the receipt number goes back to due (its entry reversed). A deposit that has moved on since (sent to the supplier, refunded) stops the void with "void them on the visa first". Matched by the reference text (noted as a `shortcut:` in the code).
- **AGENTS.md:** both rules added to the not-released note.
- **Checked:** `npm run check`; `npm test` 406 (new: a receipt with a deposit voided puts the bank back and the deposit to due; a rejected visa's due deposit is refused and not offered; ledger checks match); `npm run test:e2e` 62.

### Release 1.0.34 — `e536482`, tag `v1.0.34`

- **Why:** The user said "Push aur release".
- **What's in it:** a visa deposit on a credit supplier's account (a bill on the supplier statement, paid with Pay supplier); "Not received yet" deposits that wait as Due and are received from the card or with invoices in Receive payment; "Deposit goes to: With the visa to the supplier" on the New visa form; and the audit fixes (no return before the deposit bill is paid, no due deposit received on a cancelled or rejected visa, a voided receipt puts its deposits back to due).
- **Checked:** a clean copy of main passed `npm run check` (299 files), `npm test` 406 and `npm run test:e2e` 62. GitHub run 45826154856 (2m33s) succeeded; the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.34); releases/latest is v1.0.34.
- **Old release deleted:** v1.0.29 (tag kept); five releases remain, 1.0.30 to 1.0.34.
- **AGENTS.md:** latest release 1.0.34; the not-released notes now say "In 1.0.34".
- **After the update in the office:** on VIS-2026-0053, void the "Paid to supplier" step of SD-2026-0001 and pay it again with "HolidaySpace · add to what we owe".

### DSR: same-day voids leave the report; top-ups by portal, bank charges apart

- **Why:** The owner said today's DSR looked wrong after voiding the VIS-2026-0053 deposit steps ("check today dsr is wrong i think i void these visa"), then that the top-up looked wrong ("top up galat a raha hy i think dekho"). On a read-only copy of the books (deleted after), 26 Nov showed Payments 10,546.05 with "Visa deposits paid to suppliers 2,040" and "Reversals (voids) 2,040" for steps made and voided the same day, Bank In 6,330.73 and Out 10,546.05; and one line "Portal top-ups 6,466.05" that held two top-ups (HolidaySpace 4,150.03, Akbar Travel Online 2,313.92) and 2.10 of bank charges. The owner said "Haan, dono theek karo".
- **What (`server/services/reports/dsr-sections.js`):**
  - The money flows leave out an entry and its void when both fall in the period (`journal_entries.reversal_of_id`); the list of moves does the same, so the page no longer needs its own pair filter (`daily-sales.js`). A void of an earlier day still shows.
  - Bank charge lines (`Bank charges · …`) are their own "Bank charges" line in Payments; each top-up shows as "Top-up · <portal>".
- **Checked:** `npm run check`; `npm test` 407 (new: a top-up with charges shows as "Top-up · Day Wallet" and "Bank charges"; a move and its void on the same day are neither money out nor listed; positions close); `npm run test:e2e` 62. 26 Nov printed again from a fresh read-only copy (deleted after): Payments Top-up · HolidaySpace −4,150.03, Top-up · Akbar Travel Online −2,313.92, Bank charges −2.10, Total −6,466.05; Bank In 2,250.73, Out −6,466.05, Closing −4,443.76 (unchanged); cash in hand 1,850.00.
- **AGENTS.md:** the SD-2026-0001 redo is gone (the owner cancelled VIS-2026-0053); the same-period rule is under lessons; a not-released note.

### DSR audit fixes: a payment voided later stays on its day; an index for void lookups

- **Why:** `/ponytail-audit` of the same-day-void change; the user said "Fix both".
- **1. Voided later:** "Received for older invoices" took only payments still posted, so a cash payment of one day voided on a later day vanished from that day's list while the money flows still counted it, and the cash box showed "Other cash in". Payments and receipts (and receipt shares) now count when they are posted or their void falls after the period (`livePayment` in `server/services/reports/dsr-sections.js`); a void inside the period still takes them out.
- **2. Index:** `idx_journal_entries_reversal` on `journal_entries(reversal_of_id)` (`server/migrations.js`), so checking each money line for a void in the period stays fast as the books grow.
- **Not checked:** other reports for the same "voided later" rule; visa deposits collected and voided on a later day.
- **Checked:** `npm run check`; `npm test` 408 (new: a 300.00 cash payment voided the next day shows on its own day, cash collected equals cash in, and it is not on the void day); `npm run test:e2e` 62.

### DSR: a payment or deposit voided later keeps its own day

- **Why:** The owner asked to check the other reports for the "voided later" mismatch, then said "Fix all three" for the three DSR spots found. Profit and loss, balance sheet, trial balance, ageing and the bank fees report were already right (they read the ledger, or check the void date like ageing).
- **What (`server/services/reports/dsr-sections.js`):** the void-after-the-period rule now also covers how each sale was paid (`livePayment` on the payments behind the Cash, Card, Bank columns) and visa deposit steps received or kept (`liveEvent` on deposit events). The helpers moved to the top of `dsrSections`.
- **Not changed:** the sales lists. An existing test (`cancellation-history.test.js`: "an invoice voided as a mistake stays out of the DSR and the statement") records the earlier choice to leave a mistaken invoice out even on its own day; that is left for the owner to decide (AGENTS.md open item).
- **Checked:** `npm run check`; `npm test` 409 (new: a sale paid in cash whose payment is voided later keeps 400.00 in Cash on its day; a deposit voided later still shows as received that day; cash closes); `npm run test:e2e` 62.

### DSR: an invoice voided later shows on its day and as a void on the void day

- **Why:** Asked whether a mistaken invoice voided later should stay out of its own day's DSR, the owner chose the ledger's way: "jis din void ho us din me dekha do ye sale us din thi aaj void bikul accurate ho jay ga na".
- **What (`server/services/reports/daily-sales.js`, `dsr-sections.js`, page `daily-sales.js`):**
  - On its own day a sale voided after the period stays in its list, marked "Voided · <date>" (`voided_on`).
  - On the void day a line "Void of INV-… · <job>" under Cancellations & Refunds takes the sale back out (and the job's cost), so Cancellations and Net sales match the ledger.
  - Voided within the same period it is still left out entirely. An invoice with a cancellation is unchanged (the cancellation is its line).
  - shortcut (in the code): the reversed job cost is today's, so a job whose bills were voided too reverses no cost.
- **Checked:** `npm run check`; `npm test` 409 (the old "stays out" test now checks: on 10 Nov the 200.00 sale shows with its void date, on the void day a −200.00 void line, statements still leave it out, and a same-day void leaves no trace); `npm run test:e2e` 62. On a read-only copy of the real books (deleted after) the only later voids (INV-2026-0004, INV-2026-0028) belong to cancellations, so 4, 7, 12 and 13 Nov read as before (12 Nov visas 7,235.36).
- **AGENTS.md:** the open decision is closed; the rule is under lessons.

### DSR void example as PDF: "Void" label on the void line, "Voided" on service rows, no reminder pop-up in print

- **Why:** The owner asked for the void rule in PDF ("can you me in pdf"). Printing an example (a 450.00 cash service invoice dated 24 Nov, voided 26 Nov, on a copy of the demo books, deleted after) showed three small things to fix.
- **What:**
  - The void line under Cancellations & Refunds showed the invoice number twice; it now reads "INV-… · Void" (or "Void · <job>" for a booking or visa) (`server/services/reports/daily-sales.js`).
  - Service sale rows now show "Voided · <date>" (and "Cancelled · …") like ticket and visa rows (`public/js/views/reports/daily-sales.js`).
  - A due reminder's pop-up printed on top of the report; the pop-up stack is now `no-print` (`public/js/reminders.js`).
- **Checked:** `npm run check`; `npm test` 409; `npm run test:e2e` 62; both demo days printed: 24 Nov the sale with "Voided · Nov 26", cash in hand 450.00; 26 Nov "INV-0014 · Void" −450.00, Net sales down by 450.00, cash −450.00; the reminder pop-up not shown in print.

### Voids: paid money kept as the customer's advance; voids on their own DSR list

- **Why:** The owner said cancellations and refunds are different from voids and voids need their own line ("voids ki alag ak line banani chaiye"), that after a void the money should go to the customer's balance and be refunded from there ("void k bad balance customer me jay or waha se refund banaye"), asked how voiding the payment first works, and approved the final mockup ("Haan, bana do").
- **What:**
  - **Invoice void** (`server/services/invoices.js`): a direct cash, bank or card payment on the invoice is no longer reversed. `keepPaymentAsAdvance` makes a customer advance (ADV, reference "Void of INV-…", same received-into account) with Dr 1100 / Cr 2400, marks the payment void with `kept_advance_id` (new column), and audits it. Shares of an advance or receipt go back to it as before. Admin voids and job workflows (`fromWorkflow`) still undo everything. Such an advance cannot be voided (`voidAdvance`): refund it or use it.
  - **Dialogs** (`public/js/views/invoice-detail.js`): voiding a paid invoice says the paid amount stays with the customer as an advance and cash and bank do not change; voiding a payment warns it takes the amount out of its account and to void the invoice and refund the advance when the customer got the money back.
  - **DSR** (`daily-sales.js`, `dsr-sections.js`, page): void lines move from Cancellations & Refunds to a new **Voided invoices** list (void date, invoice, customer, sale date, amount, kept as advance) and a **Voided earlier sales** line before Net sales (`summary.sales.voids_cents`). A kept payment stays on its own day; the advance made from it is not counted again as money received. The `void` flow is labelled "Voids (money given back)".
- **Checked:** `npm run check`; `npm test` 409 (void test: 400.00 paid stays as an advance with reference "Void of …" and cash unchanged; admin-void tests unchanged; DSR summary has `voids_cents`); `npm run test:e2e` 62. Demo copy (deleted after), three invoices voided on 26 Nov: unpaid 450.00, paid 300.00 cash, 200.00 of 500.00 by bank → Voided invoices −1,250.00 with 500.00 kept as advance (ADV for Rahul Menon 300.00 and Gulf Tech FZE 200.00), Payments 0.00, Voided earlier sales −1,250.00, cash and bank unchanged.
- **AGENTS.md:** not-released note and a lesson on kept advances.

### Void after a partial refund: the refund stays, only the rest becomes the advance

- **Why:** `/ponytail-audit` of the void-to-advance change found that voiding a paid invoice first voided its refunds (the old rule), so a 100.00 refund really given came back into cash and the advance was 450.00 instead of 350.00. The owner said "Haan, fix karo".
- **What:**
  - `voidInvoice` (`server/services/invoices.js`) leaves alone the paid refunds of a payment it keeps; refunds of other payments and of the invoice itself are voided as before (admin and job voids unchanged).
  - `keepPaymentAsAdvance` keeps only the payment less its refunds as the advance; a payment refunded in full keeps nothing and is void as of the invoice's void entry.
  - The customer statement (`server/services/statements.js`) leaves out a refund of a payment whose invoice is void, as it leaves out the payment, so it ties to receivables.
- **Checked:** `npm run check`; `npm test` 410 (new: 450.00 paid, 100.00 refunded, then void: cash unchanged, refund still paid, advance 350.00, statement closing 0.00, receivables, advances and trial balance match; the older mixed test now expects the 400.00 refund kept and a 600.00 advance); `npm run test:e2e` 62.

### Release 1.0.35 — `fd2373b`, tag `v1.0.35`

- **Why:** The user said "Push aur release".
- **What's in it:** voiding a paid invoice keeps the money as the customer's advance (a refund already given stays); a warning on payment void; the DSR's Voided invoices list and Voided earlier sales line; invoices voided on a later day shown on their own day and as a void on the void day; same-day mistakes left out; top-ups by portal and bank charges on their own line; payments and deposits voided later kept on their own day; reminder pop-ups kept off prints; an index for void lookups.
- **Checked:** a clean copy of main passed `npm run check` (299 files), `npm test` 410 and `npm run test:e2e` 62. GitHub run 45840817477 (8m28s) succeeded; the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.35); releases/latest is v1.0.35.
- **Old release deleted:** v1.0.30 (tag kept); five releases remain, 1.0.31 to 1.0.35.
- **AGENTS.md:** latest release 1.0.35; the not-released notes now say "In 1.0.35".

### A not-received deposit goes to the supplier ahead, owed by the customer

- **Why:** The owner saw that SD-2026-0002 (VIS-2026-0055, 2,040.00, "Not received yet", "With the visa to the supplier") had not gone to HolidaySpace after submitting ("i again create invoice visa but still not yet submit to supplier"), because it was waiting for the customer to pay. The owner wanted it to go first ("Haan, pehle jaye") and approved the mockup ("Haan, bana do").
- **What:**
  - New system account **1160 Deposits Due from Customers** (`server/default-accounts.js`, `SYSTEM_CODES.DEPOSITS_DUE`) and `visa_deposits.due_entry_id`.
  - On submit, a due deposit marked "With the visa to the supplier" is owed by the customer (`oweDeposit`: Dr 1160 / Cr 2600, held for them) and sent to the visa's supplier as before (on account or from a wallet), together, or not at all (warning as before).
  - "Pay to supplier" on a due deposit does the same by hand (`payToSupplier`), so deposits submitted earlier can go too; refused on a cancelled or rejected visa.
  - The customer's payment (card Receive or Receive payment) is Dr bank / Cr 1160, recorded as the "collect" step; its date cannot be before the send. Nothing new goes to the supplier.
  - Voids: the payment's void makes it owed again (also from a voided receipt); voiding the send and then the deposit reverses the 1160 entry.
  - Deposit position counts what is owed as held (`owed_cents`), so ledger checks match while it is owed.
  - Card: "Due from customer" and "With supplier" badges, "AED … owed by the customer", Received 0.00 until paid, Supplier returned and Forfeit hidden until received; Receive payment notes "already with the supplier".
- **Checked:** `npm run check`; `npm test` 411 (new: sent ahead on submit with 1160 at 2,040.00 and no bank money; received later clears 1160, sent once; payment void owed again; send and deposit voided bring 1160 to 0; Pay to supplier on a due deposit sends it ahead; ledger checks match at each step); `npm run test:e2e` 62. Demo server (scratch data): VIS-2026-0008 submitted with a 2,040.00 deposit not received → card "Due from customer · With supplier", Received 0.00, With supplier 2,040.00, Paid to supplier on account (Dubai Visa Services).
- **AGENTS.md:** not-released note and the SD-2026-0002 step for the owner.

### Owed deposit audit fixes: no refund or use before it is received; a ledger check for 1160

- **Why:** `/ponytail-audit` of the owed-deposit change; the user said "Fix both".
- **1. Not before it is received:** after sending part of an owed deposit to the supplier, the rest counted as "in hand", so Refund and Use for invoice showed and worked on money the customer never gave. `refundDeposit`, `applyToInvoice` and `forfeitDeposit` now load the deposit with `loadReceived`, which refuses a due deposit ("… is not received yet. Receive it first."); the card hides Refund and Use for invoice while it is due.
- **2. Ledger check:** the Reconcile page has a 12th check, `deposits_due`: account 1160 against the deposits owed by customers (`depositTotals().owed_cents`).
- **Checked:** `npm run check`; `npm test` 412 (new: 1,000.00 of an owed 2,040.00 sent, then refund, forfeit and use refused; ledger checks incl. 1160 match; the control-account list and counts now include `deposits_due`); `npm run test:e2e` 62 (12 checks on the dashboard).

### Release 1.0.36 — `97ddb5e`, tag `v1.0.36`

- **Why:** The user said "Push aur release".
- **What's in it:** a not-received visa deposit can go to the supplier first, owed by the customer (account 1160), on submit or with Pay to supplier; refund, use and forfeit wait until it is received; a 12th ledger check for 1160.
- **Checked:** a clean copy of main passed `npm run check` (299 files), `npm test` 412 and `npm run test:e2e` 62. GitHub run 46394330154 first failed: the Mac build never got a GitHub machine (no runner, no steps) and was cancelled after 15 minutes, while Windows built. Re-running the failed jobs (`gh run rerun --failed`) built the Mac apps and published; the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.36); releases/latest is v1.0.36.
- **Old release deleted:** v1.0.31 (tag kept); five releases remain, 1.0.32 to 1.0.36.
- **AGENTS.md:** latest release 1.0.36, the not-released notes now say "In 1.0.36", and how to re-run a release job that got no machine.
- **After the update in the office:** on VIS-2026-0055, Pay to supplier on SD-2026-0002 with "HolidaySpace · add to what we owe".

### Dashboard "Portal wallets": prepaid wallets only

- **Why:** The owner said the dashboard card showed the wrong balance ("dashboard pay card galat balance dekha raha hy"). On a read-only copy of the books (deleted after) it showed 1,066.75: Akbar Travel Online 156.72 + NDC Portal 190.00 + HolidaySpace 720.03, but HolidaySpace is a credit account (money paid ahead), not a wallet. The ledger (1400) was right. The owner chose "Sirf wallets 346.72".
- **What:** the card uses `portalStats().prepaid_balance_cents` instead of the total of all portals (`public/js/views/dashboard.js`). HolidaySpace's paid-ahead money stays on the Portals page.
- **Checked:** `npm run check`; `npm run test:e2e` 62 (the dashboard test now checks the card equals the prepaid portals' balances).

### Deposit due on the customer; on the supplier statement, a deposit always with its visa

- **Why:** The owner said a deposit due was not counted on the customer ("customer account me deposit wala due count hi nai hota"). On a read-only copy of the books, Mohsan Ashraf showed 1,030.00 (INV-2026-0099) while SD-2026-0004 (2,040.00) was owed and already with HolidaySpace. A mockup was approved, and the owner added: "supplier statement me deposit visa application k sath hi dekhna chaiye hamesha".
- **What:**
  - Customer balances (`server/services/customer-balances.js`): `deposit_due_cents` (due deposits of live visas) and `to_collect_cents` (invoices + deposits due − credits); the detail has `due_deposits`. `net_balance_cents` and A/R stay as they were.
  - Customer page (`customer-balance-detail.js`): cards Invoices due, Deposit due (when any), Credit, Refund due, Total to collect; the deposit is a row under the open invoices with a Due badge and "already with the supplier" when sent. Customer balances list: a Deposit due column; Net position and "only with a balance" include it.
  - Customer statement (`statements.js`, `statement.js`): "Security deposits due from you" under the deposits held, as at the statement's end; not part of the amount due or ageing.
  - Supplier statement: `billDetails` finds the visa of a deposit's own bill (named "Security deposit SD-… · applicant"), and a visa's bill lists its deposits with that supplier under the line ("on account, BILL-…", or how it was paid) (`statement-lines.js`).
- **Checked:** `npm run check`; `npm test` 413 (new: a deposit due counts 2,040.00 on the customer page and list, total to collect 3,070.00, the statement lists it; on the supplier statement the visa line lists the deposit and its bill, and the deposit bill names the visa and applicant); `npm run test:e2e` 62. On a read-only copy of the real books (deleted after): Mohsan Ashraf shows Invoices due 1,030.00, Deposit due 2,040.00, Total to collect 3,070.00; HolidaySpace's statement lists SD-2026-0003 under BILL-2026-0099 and SD-2026-0004 under BILL-2026-0101.

### Supplier statement: a deposit on its visa's line, not a separate bill line

- **Why:** The owner asked why the deposit bills showed as separate lines at the bottom and wanted them only with the visa application ("why seprate bill nichay deposit walay visa application k sath hi show ho bus"). A mockup was approved ("Haan, bana do").
- **What:**
  - `vendorTransactions` ends with `foldDeposits` (`server/services/statements.js`): a deposit's own bill (on account) is folded into its visa's bill line: the line's credit is visa + deposit, with `visa_amount_cents` and `folded_deposits` (number, bill, date, amount). A deposit whose visa line is not on the statement stays its own line.
  - The credit portal ledger (`server/services/portals/ledger.js`) folds the same way, so HolidaySpace's page reads like its statement.
  - Lines (`statement-lines.js`): under the visa, "Visa 1,000.00" and "+ Security deposit SD-… · 2,040.00 · date"; deposits paid another way still list as before.
  - The closing balance and ageing are unchanged; the running balance shows the deposit on the visa's date (accepted with the mockup).
- **Checked:** `npm run check`; `npm test` 413 (the supplier-statement test now expects one line of 3,040.00 = 1,000.00 + 2,040.00, the deposit folded, closing unchanged); `npm run test:e2e` 62. HolidaySpace's statement printed from a fresh read-only copy (deleted after): BILL-2026-0099 and BILL-2026-0101 at 3,040.00 each with the deposit under them, no BILL-2026-0100 / 0102 lines, closing 4,389.97 as before.

### Advance from an old deposit (1200); supplier credit notes on statements

- **Why:** HolidaySpace used two customers' old (pre-November) security deposits on our bills (SCN-2026-0002 sumaia salem, SCN-2026-0003 mateen begum, 970.00 each), but the deposits were opened as Prepayments against equity, so the 970.00 still owed to mateen begum was nowhere on her account and the statement only said "Supplier credit". The owner asked for the entries to put the deposit on the customer's account first ("agar customer k account me transfer kerna ho deposit to entries batao pahlay vo kero") and then "ok bana do sub".
- **What:**
  - `createAdvance` (`server/services/advances.js`) accepts 1200 Prepayments as "received into" for an advance (not a receipt, no bank charges): Dr 1200 / Cr 2400, an ADV document, so the customer page and the advances ledger check stay right. Record advance offers "1200 · Prepayments (old deposit with a supplier)" (`customer-advance-modals.js`). Refund advance and Use for an invoice work as for any advance.
  - The DSR leaves an advance from a non-cash account out of money received (`dsr-sections.js`), as no money came in.
  - Supplier statements show the first line of a supplier credit's note on its line ("Supplier credit · mateen begum aziz hussain ahmed") (`statements.js`, `statement-lines.js`).
- **For the owner (AGENTS.md):** sumaia salem: a journal on the November refund date, Dr 3900 / Cr bank or cash 970.00. Mateen begum: Record advance 970.00 into 1200 on her customer, then Refund advance when paid.
- **Checked:** `npm run check`; `npm test` 415 (new: an advance from 1200 moves 1200 and 2400 only, is not money received in the DSR, a revenue account is refused, its refund pays from the bank, advances and trial balance checks match; a supplier credit's note shows on the statement line); `npm run test:e2e` 62.

### Release 1.0.37 — `ba3d82f`, tag `v1.0.37`

- **Why:** The user said "ok push and release".
- **What's in it:** deposits due on the customer (cards, list column, statement); a deposit on its visa's line on supplier statements and the credit portal ledger; supplier credit notes on statements; Record advance from an old deposit (1200 Prepayments); the dashboard's Portal wallets showing prepaid wallets only.
- **Checked:** a clean copy of main passed `npm run check` (299 files), `npm test` 415 and `npm run test:e2e` 62. GitHub run 46414031308 (2m24s) succeeded; the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, latest.json (1.0.37); releases/latest is v1.0.37.
- **Old release deleted:** v1.0.32 (tag kept); five releases remain, 1.0.33 to 1.0.37.
- **AGENTS.md:** latest release 1.0.37; the not-released notes now say "In 1.0.37".
- **After the update in the office:** mateen begum: Record advance 970.00 into 1200 on her customer, then Refund advance when paid. Sumaia salem: the November refund journal (Dr 3900 / Cr bank or cash 970.00).

### Supplier statement: the bills a supplier credit was used on, and its full note

- **Why:** The owner said "credit debit side khali nazar a rahi or us k nichay anna chaiye na k kon kon se bill adjusted hoy or jesay tumne fix kiya creidt note ki detail vo b nai hy" (about SCN-2026-0003, the last lines of the HolidaySpace statement).
- **What:**
  - A supplier credit line on the supplier statement now lists the bills it was used on, the same way a top-up does: a "2 bills ▸" button on screen (always shown in print), one row per bill with the amount and "part", and "Adjusted BILL-…" on the second line.
  - The second line also shows the rest of the credit's note (for example "India, U7337816 · REFUNDED"). The first line of the note stays on the main line.
  - `vendorStatement` gives the credit's `paid` (from `supplier_credit_applications`, shared with Pay supplier through `billShares`) and `note_detail`.
  - A long name on a statement line (supplier statement, portal ledger) is cut with "…", but the list button after it stays visible. Before, "1 deposit ▸" on a visa line and "2 bills ▸" could be hidden.
- **Checked:** `npm run check`, `npm test` 415, `npm run test:e2e` 62. The advance-fixes test now applies the credit to a bill and checks `paid` and `note_detail`. A screenshot from a copy of the real books shows SCN-2026-0003 with BILL-0099 279.97 part and BILL-0101 690.03 part, and SCN-2026-0002 with BILL-0043, 0044, 0045.

### Statements: Details on opens every list under the lines

- **Why:** The owner said "or ye sub details upr details button pay click ker k b anni chaiye jesay print k time atti hy".
- **What:** On the customer and supplier statements and the portal ledger, turning **Details** on now also opens every list under a line (the bills a top-up, payment or supplier credit covered; a group's passengers; a visa's deposit), as on paper. Turning it off folds them again, and each list's own button still works. The code is `setListOpen` in `statement-lines.js`, used by both the button and the switch.
- **Checked:** `npm run check`, `npm test` 415, `npm run test:e2e` 62. The group booking test now checks that Details on opens the passengers and off folds them. A screenshot from a copy of the real books shows SCN-2026-0003's bills and VIS-2026-0062's deposit open with Details on.

### Set off: a customer who is also a supplier

- **Why:** The owner said "mohsan ashraf uski travel hy al toyor travel mean kabi me us se purchase kerta ho kabi vo to kesay inko apas me link keray gay". They settle by netting ("Minus karke"). After the mockup: "Haan, bana do".
- **What:**
  - On a customer's page, More → **Set off with supplier**. Choose the supplier. Their side lists the customer's open invoices (amount can be changed) and deposits already with the supplier (owed, taken in full). Our side lists the supplier's open bills, filled oldest first. Both sides must be the same amount.
  - It posts a supplier payment out of the new system account **1050 Set-off Clearing** (Dr 2000 / Cr 1050) and a customer receipt into it (Dr 1050 / Cr 1100, and Cr 1160 for a deposit). 1050 is always back at zero, and no cash or bank moves.
  - The customer statement shows the receipt as "Set off · <supplier>". The supplier statement shows "Paid · Set off · <customer>" with its bills. Invoices, bills and deposits are paid as with any payment.
  - Voiding either side (the receipt or the supplier payment) voids both. One bill's share, or the deposit's step, cannot be voided alone.
  - The DSR does not count a set off as money received; its method is "other", never cash or bank.
  - A deposit not yet with the supplier is refused. 1050 is a control account, so no manual journals can post to it.
  - Code: `server/services/set-offs.js`, `POST /api/advances/set-off` (it also needs the Suppliers edit right), `public/js/views/set-off.js`, a `setOff` option on `receivePayment`, `createAdvance`, `receiveDeposit` and `paySupplier`, and `supplier_payments.set_off_advance_id`.
- **Checked:** `npm run check`. New `test/set-offs.test.js` (2 tests) checks the entries, that 1050 ends at zero with no cash or bank moved, voiding from either side, the guards and the DSR. A new browser test sets off from the screen and checks both statements. `npm test` 413 of 417 and `npm run test:e2e` 62 of 63: the 5 failures are old tests with fixed November dates that also fail on the last commit without this change (it is now December). The screen was opened on a copy of the real books for Mohsan Ashraf (INV-2026-0099 1,030 and SD-2026-0004 2,040 listed; Al Toyor has no bills yet). Nothing was submitted on the copy.

### Tests: five old tests fixed for dates after November

- **Why:** The five tests started failing on 1 December because they used fixed November or December dates. The owner said "Haan, fix all".
- **What:** Only test files changed, not the app.
  - `admin-void` and `bank-charges-report`: the void is dated today, so the report period now runs from 1 Nov to today.
  - `cancellations` (backdated cash deposits): the "future" entry is dated 2099.
  - `visa-rejection`: an invoice past its due date shows "overdue", so "partial" or "overdue" is accepted. The amount still owed is checked as before.
  - e2e Compliance: the 30 fixture items are due on 31 December of next year, so an item a test runs stays on page 1.
- **Checked:** `npm run check`, `npm test` 417 of 417, `npm run test:e2e` 63 of 63.

### Set off audit fixes (all seven)

- **Why:** After `/ponytail-audit` on the set off, the owner said "Fix all".
- **What:**
  1. The rule that a set off also needs the Suppliers edit right moved from the route into `server/permissions.js` (`refusal`), with the other rights rules. It now has a test.
  2. The Reconcile page has a 13th check, **Set-off Clearing (1050) = 0**. If one side of a set off is ever undone alone, it shows there.
  3. The DSR queries use `SYSTEM_CODES.SET_OFF` instead of typing '1050'.
  4. In the DSR sales lists, the "Adv." column is now "Adv./Set off".
  5. If the Set off screen cannot load the customer's deposits (no Visas View right), it says so instead of hiding them.
  6. A set off is refused if code 1050 is an account of the user's own (not the system's Set-off Clearing), so it never posts into it.
  7. README: a "Set off" section, 1050 in the chart table, and the full list of control accounts.
- **Checked:** `npm run check`, `npm test` 417 of 417 (permissions, phase3 and set-offs tests extended), `npm run test:e2e` 63 of 63 (13 ledger checks).

### Owed visa deposit paid in parts (set off, then bank)

- **Why:** Mohsan Ashraf owes INV-2026-0099 (1,030) and deposit SD-2026-0004 (2,040). We owe Al Toyor (his travel) 1,200, and he sent the rest by bank. The owner asked: "muje mohsan se 1890 transfer kiye hy only ab kesay record kero ?". A deposit was always taken in full, so this could not be recorded. The mockup was approved ("Haan, bana do").
- **What:**
  - A deposit already with the supplier (owed, account 1160) can now be paid in parts. Each part is its own "Deposit received" step (Dr bank or 1050 / Cr 1160). It stays "Due from customer" until the full amount is in, so refund, use for invoice and forfeit stay refused until then.
  - `owed_cents` is the amount minus the parts paid. A new `due_cents` (still to come from the customer) is used on the deposit card, Receive payment, the customer's page and balances, and the statement's "Security deposits due from you".
  - A deposit not with the supplier yet is still taken in full.
  - Set off with supplier: the deposit has an amount box instead of a tick. When a supplier is chosen, the customer's side is cut to what we owe them, invoices first, then deposits. For Mohsan that gives invoice 1,030 + deposit 170 = bill 1,200.
  - Receive payment then takes the rest (1,870). The extra 20 stays as his advance.
  - Voiding one part (the set off, or the receipt) puts only that part back as owed. Another part paid later no longer blocks it.
- **Checked:** `npm run check`. `npm test` 418 of 418; a new test in `test/set-offs.test.js` runs Mohsan's case end to end with the Reconcile checks. `npm run test:e2e` 63 of 63.

### Customer statement: each visa's deposit under its applicant

- **Why:** The owner asked: "customer statement me applicant list k sath hi anna chaiye deposit ref k sath right ?". The mockup was approved ("Haan, bana do").
- **What:**
  - A visa invoice line on the customer statement now lists its security deposit under the applicant ("1 deposit ▸"): its SD number and amount. Then either "received <date>", or each part with how and when it was paid, and anything still due. For example, SD-2026-0004: "170.00 Set off · Al Toyor Travel, Dec 3 · 1,870.00 Bank transfer, Dec 3".
  - The list opens with Details and is always printed, like the other lists.
  - It is information only. The deposit stays out of the debit, credit and balance columns, because it is the customer's money and not a sale. The "Security deposits held for you" section below is unchanged.
  - Known limit: a statement for an earlier period also shows parts paid after it.
- **Checked:** `npm run check`. `npm test` 418 of 418; the parts test in `test/set-offs.test.js` now also checks the statement. `npm run test:e2e` 63 of 63.

### Credit portal ledger: a supplier credit's line says what it was and where it went

- **Why:** On the HolidaySpace portal page, the "Supplier credit issued" line had blank debit and credit columns, so the credit looked like it was not showing. The owner said "abi b credit show nai hota", chose "Amount aur bills dikhao", and approved the mockup ("Haan, bana do").
- **What:**
  - The line now reads "Supplier credit · <first line of its note>". Below it: the amount and how much is used ("AED 970.00 · used in full", or "450.00 used · 520.00 not used yet") and the rest of the note.
  - A "2 bills ▸" list shows each bill it adjusted, as on the supplier statement. It opens with Details and is always printed.
  - The debit and credit columns stay blank on purpose. The money is on the "Supplier credit applied" lines, so the balance does not change.
  - The note split moved into one helper (`creditNote` in statements.js), used by both the supplier statement and the portal ledger.
- **Checked:** `npm run check`. `npm test` 418 of 418; the supplier credit test in `test/advance-fixes.test.js` now also checks the credit portal's ledger line. `npm run test:e2e` 63 of 63.

### Credit portal ledger: one line per supplier credit, bills under it

- **Why:** After the last change the owner said: "yr simple kero q itna complex ker rahay ho jo b supplier credit banta hy us k amount amount aye jesay 970 or nichaye bills jo apply hoy vo aye khalas ... jo alag se applied wali line hy usko hatam kero".
- **What:**
  - The separate "Supplier credit applied · Bill …" lines are gone from a credit portal's ledger.
  - Each supplier credit is one line on its own date, with its amount in the Debit column (what it took off bills, e.g. 970.00). The bills it adjusted are listed under it ("2 bills ▸").
  - If a part is not used yet, the second line says "AED 520.00 of 970.00 not used yet". The rest of the note also shows there.
  - The closing balance is the same as before. If a credit is used on a bill on a later day, the running balance shows it on the credit's own date.
- **Checked:** `npm run check`. `npm test` 418 of 418; the test checks the one line, its amount, no applied lines, and the closing balance. `npm run test:e2e` 63 of 63.

### A receipt typed wrong and voided the same day is voided on its own date

- **Why:** The DSR for 1–3 Dec showed "Voids (money given back) -800.00". That was RCP-2026-0031 (Mohammad Repon, 30 Nov). It was typed as Bank transfer by mistake on 3 Dec, voided that day, and entered again as Cash (RCP-2026-0032). Because the void was dated 3 Dec, 30 Nov showed 800 twice and 3 Dec showed 800 going out. The owner chose "Same-day void apni date par".
- **What:**
  - A customer receipt or advance that was entered today for an earlier date, and is voided today, is now voided on its own date. Every void it makes is moved back to its original's date: the receipt, its invoice payments, deposits received with it, and refunds. This is the same as the Correct button. The audit record notes it (`dated_on_own_day`).
  - On the DSR, the receipt and its void then fall on the same day and leave no trace, and no money appears to go out today.
  - A receipt entered on an earlier day is still voided today, because that is a real void (money given back).
  - In a locked period, the void keeps today's date.
  - RCP-2026-0031 in the real books was voided before this change, so its void stays on 3 Dec. Changing that would mean writing to the real books.
- **Checked:** `npm run check`. `npm test` 419 of 419; a new test in `test/advance-fixes.test.js` covers a same-day mistake (void on its own date, not in the DSR, nothing voided today) and an older receipt (void dated today). `npm run test:e2e` 63 of 63.

### DSR: "Voids (money given back)" is now "Voids of earlier days"

- **Why:** This line counts every void of an earlier day's cash or bank entry: a receipt typed wrong and caught later (RCP-2026-0031), a supplier payment voided (money comes back in), or money really given back. "Money given back" was often not true. The owner said "label b laga day kiya ?", then "Haan, kar do".
- **What:** Only the label in `dsr-sections.js` changed. The amounts and the checks are the same.
- **Checked:** `npm run check`, `npm test` 419 of 419, `npm run test:e2e` 63 of 63.

### Old security deposit given back: named as a deposit, not an advance

- **Why:** REF-2026-0001 (Amjad Baig, 970.00, 30 Nov) refunded ADV-2026-0004, an old security deposit a supplier gave back (recorded with "Received into: 1200 Prepayments"). The customer statement, the Refunds list and the DSR all called it an advance. The owner: "jo humne security refund kiya tha customer ko customer statement me uski details sai nai hy or baki jaga b advance refund dikh raha sahi details anni chaiye uski right ?". The mockup was approved ("Haan, bana do").
- **What:**
  - An advance received into 1200 is now named as an old security deposit wherever it shows. The advance's Reference (whose deposit it was, and the supplier credit) follows the name.
    - Customer statement: "Security deposit returned by supplier · …" and "Security deposit refunded · …".
    - Refunds list: "Security deposit (old)".
    - Refund page: "Security deposit (old, with supplier)".
    - DSR refunds: "Security deposit (old) · …".
    - Customer page: "Security deposit (old)" in place of "Unallocated".
  - Record advance: when 1200 is chosen, Reference is required ("Whose deposit · supplier credit").
  - A new pencil button on the customer page edits only an advance's Reference (`POST /advances/:id/reference`; no money, kept in the audit log). This lets ADV-2026-0004 be given its applicant now.
- **Checked:** `npm run check`. `npm test` 419 of 419; the old-deposit test in `test/advance-fixes.test.js` now also checks the reference rule, the reference edit, the statement lines, the refunds list and the DSR. `npm run test:e2e` 63 of 63.

### Release 1.0.38 — `4e6a922`, tag `v1.0.38`

- **Why:** The owner said "ok push and release".
- **What's in it:**
  - Set off with supplier (1050 Set-off Clearing, the 13th Reconcile check).
  - An owed visa deposit paid in parts.
  - Each visa's deposit under its applicant on the customer statement.
  - Supplier credit: the bills it was used on and its full note on the supplier statement, and one line per credit on the credit portal ledger.
  - Details opens every list.
  - A same-day mistake receipt void dated on the receipt's own day.
  - The DSR line "Voids of earlier days".
  - An old security deposit given back named as a deposit, with an editable reference.
  - Five tests fixed for dates after November.
- **Checked:** a clean copy of main passed `npm run check` (302 files), `npm test` 419 and `npm run test:e2e` 63. GitHub run 47100522863 succeeded (mac 2m52s, win 2m03s); the smoke test passed on both builds. Assets: two Mac .dmg, the Windows .exe, and latest.json (1.0.38). releases/latest is v1.0.38.
- **Old release deleted:** v1.0.33 (tag kept). Five releases remain, 1.0.34 to 1.0.38.
- **AGENTS.md:** latest release is 1.0.38, and the not-released notes now say "In 1.0.38".
- **After the update in the office:**
  - Al Toyor's bill, then the Mohsan set off and receipt.
  - ADV-2026-0004 reference "mateen begum · SCN-2026-0003".
  - sumaia salem's 970 on Mohsan: Record advance from 1200, plus a journal Dr 3900 / Cr 1200, plus a Refund if it was paid back.

### Audit fixes after 1.0.38: set off voids, deposit paid by receipt, old deposit code

**Why:** the owner ran `/ponytail-audit` on the 1.0.38 work and said "Fix ALL".

**What:**
1. A set off typed today for an earlier date and voided today is no longer moved to its own date on one side only. Both sides (receipt and supplier payment) void today, so 1050 Set-off Clearing stays at zero on every date (`advances.js`, `!fromSetOff`).
2. A deposit part paid through Receive payment can't be undone from the deposit card any more. The card says to void the receipt instead, so the receipt and the deposit stay in step (`visa-deposits.js` `voidLastEvent`).
3. The browser test for Set off now checks that the customer's side is cut to the bill (two invoices, 1,030 + 470 against a 1,500 bill; 130 still owed).
4. The code 1200 (old deposit given back) is one constant, `SYSTEM_CODES.PREPAYMENTS`, with one SQL helper `oldDepositSql`, used in the statement, refunds, DSR, customer balances and advances.

**Checked:** `npm run check` OK; `npm test` 420 pass, 0 fail; `npm run test:e2e` 63 pass, 0 fail.

### Invoice payment takes its visa deposit; card payments to suppliers need the order number

**Why:** the owner picked two of the suggested improvements: "Invoice ke Record payment mein due deposit bhi" and "Online purchase ka Reference lazmi", then approved the mockup ("Haan, bana do"). Mockup choice: the rule follows Method = Credit card, not one supplier's name, so renaming "Bank Card Online Payments" can't break it.

**What:**
1. A visa invoice's **Record payment** lists the visa's deposit still due, ticked, and Amount received becomes invoice balance + deposit (1,030 + 2,040 = 3,070). A deposit already with the supplier can be taken in part. With a deposit ticked it is the customer's Receive payment (`/advances/receipts`): the invoice part on the receipt, the deposit on its own entry. A cheque with a deposit is sent to Receive payment on the customer page (receipts take no cheque details).
2. A supplier bill payment or Pay supplier with Method **Credit card** needs a Reference; the label reads "Order no. or website" (`bindCardReference` in payment-methods.js; the server refuses it too in bills.js and supplier-payments.js).

**Checked:** `npm run check` OK; `npm test` 421 pass, 0 fail; `npm run test:e2e` 64 pass, 0 fail.

### Theme: Auto (follows the computer), clearer blue and placeholders in light, no white flash on the desktop app

**Why:** the owner: "auto white mode or dark mode hona chaiye system k sath", then asked how else the theme can improve and picked "1, 2, 3 aur 4".

**What:**
1. Settings → Appearance has **Auto**, **Light** and **Dark**. Auto follows the computer's light or dark mode, also while the app is open (e.g. when the Mac turns dark in the evening). Nothing saved means Auto, so a computer where no one picked a theme follows the system; one where Light or Dark was picked keeps it (`theme.js`, `theme-boot.js`). In the three narrow tiles the tick sits on the picture.
2. Light mode: the sky blue (#4fb3e8, 2.3:1 on white) is no longer used for text and small icons on white. A new `--accent-text` (#25638f light, 6.4:1; the same sky blue in dark) is used for "+ Add new…" in pickers, the search and New-menu icons, the top menu's active icons, and the theme labels.
3. Light mode: placeholder text (e.g. "dd/mm/yyyy") is darker: #677689, 4.6:1 (was 3.1:1).
4. The desktop app's window opens in the computer's colour (`nativeTheme` in desktop/main.js), so dark mode no longer flashes white on start.

**Checked:** `npm run check` OK; `npm test` 421 pass, 0 fail; `npm run test:e2e` 65 pass, 0 fail (new: Auto follows the system and a picked theme stays; the axe check passes in both themes). Settings looked at on the live-copy demo in dark (Auto) and light.

### Menu regrouped with accounting names; DSR one click from Home

**Why:** the owner asked to improve the side and top bars, then: "money back name sai hy ?", "sub group dekho konsi chez kaha jani chaiye", "grouping k name accounting standrd hy k nai ?", and after the mockups: "accounting ker k bana do". One month of the books (1 Nov to 3 Dec) showed daily work (110 invoices, 108 payments, 69 visas, 27 top-ups) below rarely used screens (1 refund, 2 cancellations, 2 credit notes).

**What:** (`menu.js`; side and top menus share it)
- Home: Dashboard, **Daily sales (DSR)** (new link to Reports → Daily sales), Reminders, **Compliance** (from Bank and books).
- Sales: Invoices, Customers, **Customer balances** (from Money back: it is where payments are received).
- **Purchases** (was Suppliers): Suppliers, Bills & expenses, Portals & wallets (moved up), Supplier credits.
- **Banking** (from Bank and books): Banking, Card settlements, Petty cash, Cheques, Bank reconciliation. Closed at first so the side menu is shorter; opening it is remembered.
- **Cancellations & refunds** (was Money back, closed at first): Cancellations, Refunds, Credit notes, **Refunds waiting** (was Settlements; the page title and its buttons too).
- **Accounting** (closed at first): Journal, Opening balances, Chart of accounts, Audit log.
- Reports and Settings as before. Search still finds the old names ("money back", "settlements").
- Top menu: eight groups fit by steps: at 1440px and below the company name and the Search text hide; below 1360px "Cancellations & refunds" reads "Refunds" and the group icons hide; below 1020px the arrows hide.

**Checked:** `npm run check` OK; `npm test` 421 pass, 0 fail; `npm run test:e2e` 65 pass, 0 fail (menu tests updated to the new groups). On the live-copy demo, the top menu was measured at 1600, 1440, 1360, 1359, 1280, 1024 and 920px: the groups never run under Search. The side menu still scrolls a little on a laptop with Banking open.

### Settings moves to the account menu

**Why:** the owner: "setting ko icon pay lay jao jaha avatar pay click kerty hy".

**What:** Settings is no longer a menu group. In the top menu it is the first line of the account menu (click your picture: Settings, Change your password, Sign out), and the separate gear icon is gone. In the side menu it is a gear button at the bottom next to the lock and sign-out buttons. Search still finds Settings (`accountMenu` in menu.js).

**Checked:** `npm run check` OK; `npm test` 421 pass, 0 fail; `npm run test:e2e` 65 pass, 0 fail. On the live-copy demo the account menu shows Settings at the top; the side menu's bottom shows the gear (the name is cut a little shorter there).

### Top menu: search is an icon that widens into the search box

**Why:** the owner sent a screenshot at 1453px wide where Reports ran under the Search box: "report or search box apas me mil rahay hy searc ka icon banao bus click keray to wide ho jay without break anything animation k sath".

**What:** In the top menu the search is always an icon (the "/" and Ctrl/⌘ K shortcuts still work). Clicking it opens the same search box at the top right, growing from the icon's width to full width (0.22s; no movement with "reduce motion"). The company name still hides at 1440px and below. The side menu's search is unchanged.

**Checked:** `npm run check` OK; `npm test` 421 pass, 0 fail; `npm run test:e2e` 65 pass, 0 fail. On the live-copy demo at 1453, 1441, 1360 and 1024px the groups end before the search icon. The box widens from about 460px to 620px while opening and closes with Esc.

### Audit fixes: card quick expense, dead code, old colours

**Why:** the owner said "Fix all" after the audit.

**What:**
1. Quick expense paid by Credit card now asks for the order number or website on the form (the server already refused it without one, so the form failed with no hint). The Reference label goes back to its old text when the method changes.
2. Removed the unused `getTheme()` from theme.js.
3. Removed the stale `.tn-group[data-pop="books"]` selector (that group no longer exists).
4. Removed 112 colour lines in styles.css that theme.css always overrode, so they never showed.

**Checked:** `npm run check` OK, `npm test` 422/422 (new test: a card quick expense needs the order number), `npm run test:e2e` 65/65. Computed colours on 10 screens in light and dark compared before and after: no element changed colour.

### Ledger look: black and white, colour only for meaning

**Why:** the owner compared three looks and the Shikra brand, said "i think c wala ziada classic lagta hy", then "C bana do".

**What:**
- New colours in `theme.css`, light and dark: black ink on white (light), white ink on near-black (dark). Green is money in, red is money due; the old sky blue is gone from the app.
- The side menu is light grey with a line on its right (it was navy). Its logo is the dark one in light and the white one in dark.
- System font instead of Quicksand and Bricolage Grotesque; the two font files and `fonts.css` are deleted. Headings are lighter, amounts use even digits.
- Smaller corners (8px), no shadows on cards and buttons, no dots or glow behind the page.
- Settings → Appearance swatches show the new colours.
- Not changed: the invoice and statement colours (Settings → Documents; the live books use navy and #2960e7), and printing.

**Checked:** `npm run check` OK, `npm test` 422/422, `npm run test:e2e` 65/65 (the WCAG check found a white-on-grey chip in Accounts; fixed). Dashboard, Invoices, an invoice and the DSR looked at in light and dark on a copy of the books.

### Netfare logo in black and grey

**Why:** the owner saw the logo in three colours (as now, Shikra colours, Ledger black) and said "3 bana do".

**What:**
- Every Netfare SVG in `public/brand` is black (#111111) and grey: the ticket stub #8A8A8A, "fare" #6B6B6B. The white versions (dark mode) are near-white on #131313.
- The PNG icons (16, 32, 180, 192, 512) are made again from the new `netfare-icon.svg` with Chrome. The desktop app icon uses the 512 one, so the next release has the new icon.
- Not changed: `netfare-og-1200x630.png` (link preview, not used by the app) and the landing page in `website/`.

**Checked:** `npm run check` OK, `npm test` 422/422, `npm run test:e2e` 65/65. Side menu and top menu looked at in light and dark.

### Top menu icon in dark mode

**Why:** the owner sent a screenshot of the top menu in dark mode ("see in dark mode"): the icon was a bright white square.

**What:** new `public/brand/netfare-icon-dark.svg` (grey tile #242424, near-white ticket). The top menu shows it in dark mode and the white one in light, with the same `brand-logo-light` / `brand-logo-dark` classes as the side menu logo.

**Checked:** `npm run check` OK, `npm test` 422/422, `npm run test:e2e` 65/65. Top menu looked at in light and dark.

### Audit fixes: DSR menu highlight, desktop colours, leftovers of the old look

**Why:** the owner said "Fix all" after the audit.

**What:**
1. The DSR has its own route section (`daily-sales`), so Home → "Daily sales (DSR)" lights up when the DSR is open (it lit Reports before).
2. The desktop window paints #0f0f0f / #fafafa before the page loads (it flashed the old navy).
3. The desktop setup screen uses the Ledger colours.
4. `--font-display` and the five rules that set it are gone (it was the same as the body font).
5. Printing from a screen uses black accents, not sky blue.
6. The login card has no shadow.
7. The browser test also checks that the dark side menu logo and the dark top menu icon load. The Settings swatch class `gold` is now `money`.

**Checked:** `npm run check` OK, `npm test` 422/422, `npm run test:e2e` 65/65. The DSR and Reports highlights checked in the browser.

### Dashboard: monthly bars and grey avatars

**Why:** the owner saw the mockup ("ye do mock up dekho") and said "Haan, bana do". The smooth line made a pointed hill, because the books start in November and the months before are zero.

**What:**
- Revenue and expenses are bars per month (black and grey in light, white and dark grey in dark), not a filled line.
- Under the bars, this month's revenue, expenses and profit (profit green, or red when below zero).
- Customer avatars are grey with dark letters (they were eight colours picked from the name).
- Removed: the unused chart palette, the fill and donut tokens, and the avatar colour list.

**Checked:** `npm run check` OK, `npm test` 422/422, `npm run test:e2e` 65/65. Dashboard looked at in light and dark on a copy of the books (Dec: revenue 3,450.00, expenses 2,766.62, profit 683.38).

### Dashboard chart and profit only for Reports rights

**Why:** the owner asked "ye sirf admin ko nazar aye ga right ?" about the new profit line, then chose "Sirf Reports wale".

**What:**
- `/reports/dashboard` leaves out `chart` (revenue, expenses, and so the profit) unless the user may view Reports. The admin always may.
- Without it the dashboard has no "Revenue & expenses" card; Reminders and Recent take the full width (`.dash-row-single`).
- Removed `expense_breakdown` from the dashboard data: no screen used it, and it sent expense accounts to every Dashboard user.

**Checked:** `npm run check` OK, `npm test` 423/423 (new HTTP test: a Dashboard-only user gets no chart, a Reports user and the admin do), `npm run test:e2e` 65/65. The dashboard without a chart looked at in the browser.

### Audit fixes: no profit or hidden lists in the dashboard data

**Why:** the owner said "Fix all" after the audit. The audit found that the dashboard data still carried the profit under other names after "Sirf Reports wale".

**What:**
1. The dashboard data no longer has this month's revenue, expenses and profit (`*_mtd_cents`), the booking and visa margins, or the cost of recent bookings and visas (only id, number, status, sale and names are read).
2. The Recent lists are empty for areas the user may not open: invoices need Sales, bills Suppliers, bookings Bookings, visas Visas (the same as the screen's tabs).
3. Removed what no screen used: the old "Today" box data (it ran the refunds-waiting list and open deposits on every load), compliance stats, supplier credits, refunds payable, recent top-ups, counts of customers, suppliers and portals, and the period, date and currency. `server/services/reports/dashboard.js` went from 214 to 135 lines.

**Checked:** `npm run check` OK, `npm test` 423/423 (the HTTP test now checks that a Dashboard-only user gets no margin, cost or profit field and no bills; the recurring-bill reminder is checked in Things pending), `npm run test:e2e` 65/65.

### Release 1.0.39 — 1446799, tag v1.0.39

**Why:** the owner said "Push aur release".

**What:** the Ledger look (black and white app, black and grey logo and icons, dark top menu icon), theme Auto, the menu regrouped with the DSR in Home, Settings in the account menu, the search icon, dashboard bars with this month's profit for Reports users only, grey avatars, a visa invoice's payment taking its due deposit, the order number for card payments to suppliers and quick expenses, set off and deposit audit fixes, and the desktop window and setup screen in the new colours. Release 1.0.34 deleted so 5 remain; all tags kept.

**Checked:** clean copy: `npm run check` OK, `npm test` 423/423, `npm run test:e2e` 65/65. Release run 47142832881 passed: Mac arm64 and x64 .dmg, Windows .exe and latest.json (version 1.0.39) published, "Smoke test passed" for both builds, `releases/latest` is v1.0.39.

### Ledger look: small touches (menu, open page, numbers, late)

**Why:** The owner asked to improve only the colours just added, not a new design: "i just said improvments only jo humne abi lagay colors or logo", then "logo pahlay jesa hi rehnay do or bana do".

**What:** In `public/css/theme.css`:
- the side menu is one shade off the page: #efefef in light, #171717 in dark;
- the open page is a white tile (dark: #242424) with a thin border and a black bar inside its left edge; hover is the same tile. The old bar (`.nav-item.active::before`, at left -14px) was cut off by the menu's scroll box and never showed, so it is removed. The owner saw that the first try did not show (“ye do hoy hi nai check kero”);
- a list's document number (first column of a clickable list) and the numbers in the dashboard's Recent lists are blue (`--blue`), so they read as links;
- the late/partial colour (`--amber`) is a clear orange: #b54708 in light, #fdb022 in dark.
Badges were already pills. The logo is unchanged.

**Checked:** `npm run check`; `npm test` 423 of 423; `npm run test:e2e` 65 of 65. Looked at Dashboard, Invoices and Bills in light and dark on the demo server.

### Audit fixes: old colours left over, a test for the open page

**Why:** The owner ran `/ponytail-audit` on the Ledger touches and said "Fix all".

**What:**
1. The browser test checks that the open page in the side menu has its own tile and the bar inside its left edge. On the 1.0.39 CSS it fails (the bar was cut off), on the new CSS it passes.
2. Dropdown arrows are grey (#6b6b6b light, #a3a3a3 dark), not the old brown-grey and sky blue.
3. The Light/Dark pictures in Settings use the new menu colours (#efefef, #171717).
4. Dark-mode toast icons use the app's own green and red (`--green-solid`, `--red-solid`).
5. A repeated `.source-cash_deposit` line and the unused `--sidebar-bg-2` are removed.

**Checked:** `npm run check`; `npm test` 423 of 423; `npm run test:e2e` 65 of 65 (64 of 65 with the old CSS, as it should).

### Owner's in-app tasks done

**Why:** The owner said the in-app tasks are done: "these mark done" (5 Dec).

**What:** Removed from Open items in AGENTS.md: the ADV-2026-0004 reference, the Mohsan Ashraf / Al Toyor set off and receipt, sumaia salem's 970 advance and journal, VIS-2026-0055 "Pay to supplier", and the logo, company customers and HolidaySpace limit in Settings. Added the 1.0.40 release as waiting. Then Sadia Sohail's duplicate invoices too ("Sadia Sohail ke duplicate invoices ka faisla. mark done").

**Checked:** Text only. Not checked against the books.

### Side menu and Settings: the open-page tile slides

**Why:** The owner's reel (10 Nov) had a menu highlight that stretches to the next item. They saw it again in the Ledger look ("Haan, mockup dekhao") and chose where: "Side menu + Settings".

**What:** `slideTile(list, item)` in `public/js/ui.js` puts one tile on the open item of a menu list. On a move, the leading edge goes first and the trailing edge catches up (one Web Animation, 420 ms); with "reduce motion" on it just moves. A ResizeObserver on the list and its groups puts the tile back when a group folds or the screen width changes. It hides when its item is hidden (a folded group, Settings has no side menu item). Used by `updateNav` (side menu) and the Settings sections. The tile's look (white, black bar inside the left edge, thin border; `--surface-3` in dark) moved from `.nav-item.active` and `.settings-nav-item[aria-current]` to `.slide-tile`; hover no longer paints over the open item. Offsets are added up to the list, because a group being revealed (its `t-reveal` animation) becomes the items' offset parent for a moment.

**Checked:** `npm run check`; `npm test` 423 of 423; `npm run test:e2e` 65 of 65 (the shell test now checks the tile sits on the open page and moves to Invoices). On the demo server: Dashboard → Invoices stretches (129 px mid-move) and lands; folding Home moves it up with Invoices; folding Invoices' own group hides it; Settings sections slide; light and dark.

### Menu folds into an icon rail; Back and the path on inner pages

**Why:** The owner: "i want to improve side menu collapse and open and back button on any page", then approved the mockup ("Haan, bana do"). The "←" beside the page title looked like Back but hid the menu.

**What:**
- The side menu has its own button (sidebar icon, top right of the menu). It folds the menu into a 64 px rail of icons: groups show all their items with a line between groups, each item's name shows on hover (its title), and search, New, settings, password and sign out stay as icons. Ctrl + \ (⌘ + \ on a Mac) does the same. The choice is kept as before (`ledgerly.navCollapsed`). The old topbar ☰ (that turned into ←) is hidden on desktop; phones keep ☰ and the drawer as before.
- Inner pages (a document, a customer, a report, Settings) show "‹ Back" before the title. It goes to the page you came from in the app (`history.back()`, so list filters stay), or to the menu page of that section when the page was opened directly.
- Above the title, the path: the menu group, and on inner pages a link to the section ("Sales / Invoices").
- The New button has a title, so it keeps a name in the rail.

**Checked:** `npm run check`; `npm test` 423 of 423; `npm run test:e2e` 65 of 65 (the menu test now folds and opens the rail with the button and Ctrl + \, and Back on an invoice returns to Invoices; axe asked for the path links to be underlined). On the demo server: rail with the tile on Invoices, Back after opening directly and after a click, the path on Reports, DSR and Settings, phone width.

### Side menu: no scroll line unless the mouse is on it

**Why:** The owner, pointing at the grey scroll line in the side menu: "Ye scroll wali line nai anni chaiye i think right ?"

**What:** The menu still scrolls. Its scroll line is thin and clear, and shows (in `--border-strong`) only while the mouse is on the menu. The icon rail has none.

**Checked:** `npm run check`; `npm test` 423 of 423; `npm run test:e2e` 65 of 65. On the demo server the menu's computed scroll colours are clear.

### Audit fixes: menu shortcut, old ☰ code, a needless test wait

**Why:** The owner ran `/ponytail-audit` on the rail, Back and scroll-line work and said "Fix all".

**What:**
1. Ctrl/⌘ + \ does nothing while the menu is set to Top, so it can no longer fold the hidden side menu in secret.
2. The topbar ☰ is for phones only: its click opens or closes the drawer, and its label follows the drawer. The desktop branch that could no longer run is removed.
3. The browser test no longer waits 500 ms for the tile: the tests run with reduce motion, so it moves at once.

**Checked:** `npm run check`; `npm test` 423 of 423; `npm run test:e2e` 65 of 65.

### Side menu: scroll line removed fully

**Why:** The owner: "scroll wali line abi b hy check kero or proper remove kero". The clear line still kept its 11 px and showed whenever the mouse was on the menu.

**What:** `.nav { scrollbar-width: none; }` always (one rule instead of three). The menu still scrolls with the wheel, trackpad and keys, and the items use the full width.

**Checked:** On the demo server the menu is 219 px wide with 219 px for items (it was 208) and scrolls. `npm run check`; `npm test` 423 of 423; `npm run test:e2e` 65 of 65.

### Menu state: one value read once

**Why:** the owner said "Fix all" after /ponytail-audit (finding 1: the drawer's open state was read twice in `syncMenuState`).

**What:** `syncMenuState` in `public/js/app.js` uses `expanded` for the phone "More" tab too; the second `const open` line is gone. No change on screen.

**Checked:** `npm run check` OK; 423 unit and 65 browser tests pass.

### Folded side menu: Search and New look like the menu icons

**Why:** the owner said "need to improve search button and + button while side menu collapse", then picked mockup A ("A bana do").

**What:** in the folded menu (`html.nav-collapsed` in `public/css/styles.css`) Search is a plain 40×40 icon with the same hover as the menu items (no white box), and New is a small 32px black circle. A thin line sits under the two. The open menu is unchanged.

**Checked:** seen on the demo at 1280px (rail, and the New panel opens); `npm run check` OK; 423 unit and 65 browser tests pass.

### Side menu: Settings, password and sign out under the avatar

**Why:** the owner said "Need to improve avatar or nichay setting i think sub avatar k andr hona chaiye", then approved the mockup ("Haan, bana do").

**What:** the side menu's foot is one button (avatar, name, ⇅). It opens the same account menu as the top menu (name, Settings, Change your password, Sign out): upward in the big menu, to the right in the folded menu, where only the avatar shows. The three loose icons are gone. `accountMenuHtml` and `bindAccountMenu` in `public/js/menu.js` are shared by both menus; a `selector` icon was added in `ui.js`. The staff sign-out e2e step now goes through this menu.

**Checked:** seen on the demo at 1280px, big and folded; `npm run check` OK; 423 unit and 65 browser tests pass.

### Audit fixes: avatar menu

**Why:** the owner said "Fix all" after /ponytail-audit (1: the big side menu showed the name twice; 2: the "Admin · company" line was built in two files).

**What:** in the big side menu the account menu has no name header (the button already shows it); the folded and top menus keep it (`styles.css`). `roleLine(user, company)` in `menu.js` builds the role line for both the side button and the account menu.

**Checked:** on the demo the header is hidden in the big menu and shown in the folded and top menus; `npm run check` OK; 423 unit and 65 browser tests pass.

### Release 1.0.40 — ba95ec2, tag v1.0.40

**Why:** the owner said "Push aur release".

**What:** the small Ledger touches (menu shade, open page tile, blue document numbers, clearer late colour), the open page's tile sliding in the side menu and Settings, the side menu folding into an icon rail with Back and the path on inner pages, no scroll line in the side menu, Search and New as icons in the folded menu, Settings, password and sign out in the avatar menu, and their audit fixes. Release 1.0.35 deleted so 5 remain; all tags kept.

**Checked:** clean copy: `npm run check` OK, `npm test` 423/423, `npm run test:e2e` 65/65. Release run 47525237115 passed: Mac arm64 and x64 .dmg, Windows .exe and latest.json (version 1.0.40) published, "Smoke test passed" for both builds, `releases/latest` is v1.0.40.

### Reports: Month statement

**Why:** the owner asked "month complete honay per full statement kesay nikalay jaha sub details ho", approved the mockup ("Haan, bana do").

**What:** Reports → How the business is doing → **Month statement** (`public/js/views/reports/month-statement.js`). For the chosen period (default this month) it shows a summary page (Sales, Gross profit, Expenses, Net profit cards; sales by type with counts; how the sales were paid; cash, bank and petty cash opening + in − out = closing), then the existing Profit or loss, Financial position and Who owes us (both at the end date) and the DSR with every sale. Each part prints on its own page. It calls the four existing report endpoints, so no new server code and the figures match those reports. README has a Month statement section.

**Checked:** new e2e test (five parts, net profit card = Profit or loss, sales card = revenue) and the route added to the axe light/dark check; printed from a copy of the books for 1–7 Dec 2026 (Sales 6,340.00, Gross profit 1,289.54, Expenses 178.97, Net profit 1,110.57; 6 pages); `npm run check` OK; 423 unit and 66 browser tests pass.

### Fixed assets with monthly depreciation, and bill payment plans

**Why:** The owner bought a phone on Tamara in 6 installments and asked "ye auto ho sakta hy manual na kerna paray ?", then "lakin ye record kesay rahay ga 3 sal bad b phone staff k pas hy ?", and said "Haan, bana do" to the mockup (3 years, installments, who has it).

**What:**
- A bill line on a fixed-asset account (1500 Equipment) takes Life, With and Serial / IMEI (`bill_items.asset_*`). Posting the bill makes a fixed asset `FA-YYYY-####` (`fixed_assets`, numbering kind `fixed_asset`).
- New accounts 1590 Accumulated Depreciation (control account, no manual journals) and 6800 Depreciation Expense. Each month end posts Dr 6800 / Cr 1590 (`fixed_asset_depreciation`, one row per month, so a run never posts twice). `server/services/auto-posting.js` runs depreciation and installments at start, every 6 hours, after a bill with a plan or asset is saved, and on `POST /api/fixed-assets/run`; always the server's date.
- Accounting → Fixed assets: list (In use, Fully depreciated, Disposed) and an asset page with the schedule, history, Give to another staff, Edit (life, serial, item) and Sold or broken (write off, or a gain to 4200).
- New bill → Pay in installments (`bill_installments`): parts must add up to the total and be in date order; auto parts are recorded as bill payments on their own date, once (`auto_done`). The bill page shows each part as Paid, Part paid or Waiting.
- Voiding a bill voids its assets and reverses their depreciation and sale today. Correcting a bill with an asset or plan is refused.
- Rights: Fixed assets is in the Accounting (books) area; Suppliers and Reports users can read it.

**Checked:** `npm run check` OK; `npm test` 428 pass (5 new in `test/fixed-assets.test.js`); `npm run test:e2e` 67 pass (new: equipment bill with plan → asset page with 36 months, first part paid the same day). On the demo server a phone bill dated 15 Aug with 6 auto parts showed 4 paid, 2 waiting, and 4 months of depreciation posted (131.40, book value 1,051.09).

### Fixed assets: fixes from a full check on demo data

**Why:** The owner asked "har tarha se add ker k check kero koi error hy to" (on demo data).

**What:**
- A draft bill can no longer get a payment plan: editing the draft could change its total and leave the plan adding up to the old one ("A payment plan needs a saved bill, not a draft").
- Finalizing a draft with equipment posts the months already ended at once, as a new bill does (it waited for the next 6-hour run).
- New bill form: typing in a line (a description) no longer rebuilds the plan rows and wipes amounts typed by hand; only a new total does.
- Sold or broken: "Received into" starts on 1000 Cash (it started empty, so saving failed).
- A sold, broken or voided asset shows book value 0 (it showed its old value).

**Checked:** On the demo server, 67 API checks (validation, auto installments, a voided installment not paid again, change life, sale with gain, write-off, bill void, correct refused, draft and finalize, rights for Sales-only and Reports-only users, reports and the Reconcile page clean) and 34 browser checks (form, bill page, asset page, all three asset actions, 12 pages with no console errors, dark mode, phone width) all pass. `npm run check` OK, `npm test` 428 pass, `npm run test:e2e` 67 pass.

### Fixed assets: audit fixes

**Why:** The owner ran /ponytail-audit on the fixed assets work and said "Fix all".

**What:**
1. An auto installment pays at most its own amount. Before, after a voided installment, the next one paid both.
2. An asset's life must be longer than the months already posted (an equal life left the book value stuck), and a fully depreciated asset's life no longer changes (it added months of 0.00). Editing other fields of such an asset still works, because the check runs only when the life changes.
3. A 14th ledger check, "Auto installments": installments whose date came but that could not be recorded (books closed and the like), shown on the Dashboard and the Reconcile page until recorded.
4. Removed `POST /api/fixed-assets/run` (nothing used it; saving a bill, finalizing and the 6-hour timer post).
5. Removed two unused exports from fixed-assets.js.

**Checked:** `npm run check` OK; `npm test` 430 pass (2 new: a voided installment is not paid again, and it fails without fix 1; a blocked installment shows on the ledger checks and clears); `npm run test:e2e` 67 pass (ledger checks now 14).

### DSR: supplier payments and expenses apart, and a Paid out list with names

**Why:** The owner asked "daily sale report me kesay show hoga compliance expense and asset ?", then "Supplier payment me jis ko payment keray uska name anna chaiye na right ?", and said "han bana do" to the mockup.

**What:**
- In the Payments box, "Supplier payments" now holds only payments of booking, visa and visa-deposit bills and Pay supplier transfers. Payments of every other bill (quick expense, compliance, bank debits, equipment and its installments) are a new **Expenses** line. The total out is unchanged.
- A new **Paid out** list after "Received for older invoices": date, who was paid, Supplier or Expense, what for (Ticket, Visa, Visa deposit, the expense account, or "Pay supplier · N bills") with the bill link and reference, and the amount in Cash, Bank or Petty cash. Bank charges keep their own line and are not in the list. It uses the same ledger lines as the box, so a payment and its void in the same period are left out of both.

**Checked:** `npm run check` OK; `npm test` 431 pass (new: an expense paid in cash and a ticket bill paid by Pay supplier land on Expenses and Supplier payments, and Paid out names both); `npm run test:e2e` 67 pass (the DSR test now also checks Paid out = Supplier payments + Expenses).

### DSR Paid out: audit fixes

**Why:** The owner ran /ponytail-audit on the DSR change and said "Fix all".

**What:**
1. A Pay supplier transfer whose bills are all expense bills (no booking, visa or deposit bill) is now an expense: on the Expenses line and "Expense" in Paid out. A transfer with any job bill stays a supplier payment.
2. The DSR browser test now makes its own cash expense, so the Paid out check can no longer pass on an empty list. It checks the row's name, kind, account and amount. (Before, that test had no payment, and Paid out was not on its page at all.)
3. An expense bill with more than one account reads "6500 Software & Subscriptions + 1 more" in Paid out.

**Checked:** `npm run check` OK; `npm test` 432 pass (new: Pay supplier for two expense bills is an expense, and a two-account bill says "+ 1 more"); `npm run test:e2e` 67 pass.

### Release 1.0.41 — 6ebe084, tag v1.0.41

**Why:** the owner said "Push aur release".

**What:** Reports → Month statement; Fixed assets with monthly depreciation and Pay in installments on a new bill, with the 14th ledger check; the DSR's Expenses apart from Supplier payments and the Paid out list; and their audit fixes. The Mac build waited twice for a GitHub Mac machine and passed on the third run. Release 1.0.36 deleted so 5 remain; all tags kept.

**Checked:** clean copy: check OK, 432 unit, 67 e2e. Release run: 4 assets, `latest.json` 1.0.41, "Smoke test passed" for both builds, `releases/latest` is v1.0.41.

### DSR: payment link fees and the bank's monthly fee as bank charges

**Why:** the owner asked "payment link k charges nai a rahy i think ?" and "99 nai show ho raha bank charges me", then approved the mockup from the real books: "bana do dono change".

**What:** in the DSR Payments box, a card or payment link settlement now counts in the bank in full and its fee is a line of its own, "Payment link fees" (a settlement voided on a later day takes out the full amount and gives the fee back). A bill only on 6700 Bank Charges (the bank's 99 monthly fee) is counted in "Bank charges" instead of "Expenses", and is left out of Paid out (it is no one's payment). The bank closing does not change. On the real books, 1 Nov – 7 Dec: Payment link fees 646.05, Bank charges 232.65, Expenses 115.33, Bank In 92,161.77, Out 85,123.80, closing 7,037.97; November's Bank charges 133.65 + Payment link fees 607.41 = 741.06, as in the Profit or loss.

**Checked:** check OK, 433 unit (new: settlement in full with its fee, 6700 bill as a bank charge, void on a later day), 67 e2e.

### DSR bank fees audit fixes

**Why:** the owner ran /ponytail-audit on the DSR payment link fees change and said "Fix all".

**What:**
1. A Pay supplier transfer for bank fee bills only (6700) is now a Bank charge too, and is left out of Paid out, like a single bank fee bill.
2. A settlement's fee is found from the settlement's own entry (or its void), the lines that are not the bank and not 1030, instead of by matching the line's text, so a change of wording later cannot drop it.

On the real books November is unchanged: Payment link fees 607.41, Bank charges 133.65, Expenses 74.00, bank closing 6,206.55.

**Checked:** check OK, 433 unit (the DSR test now pays two fee bills with Pay supplier), 67 e2e.

### Installment bills are due on their last part

**Why:** checking today's changes against the other reports, the Tamara bill (BILL-2026-0126, 6 parts to May 2027) showed its 1,015.01 as late on Home, the dashboard and What we owe suppliers, because it was due on its own date (5 Dec). The owner said "Haan, fix kar do".

**What:** saving a payment plan sets the bill's due date to its last part. A migration does the same once for plans saved before (on a copy of the real books BILL-2026-0126 becomes due 7 May 2027 and shows as Current).

**Checked:** check OK, 433 unit (the plan test checks the due date), 67 e2e; the migration run on a copy of the real books.

### Installment bills: late from the first part not yet paid (audit fixes)

**Why:** the owner ran /ponytail-audit on "due on the last part" and said "Fix all". With the last part as the due date, a missed middle part (a voided auto payment, or a plan without auto) would not show as late until the last date, and a migration rewrote due dates in the books at every start.

**What:**
1. A bill with a plan is late from the first part its payments and credits do not cover yet (`billDueSql` in bill-plans.js). The Bills list and bill page (`late_from`), Home "To pay", the dashboard's overdue payables and What we owe suppliers (for today) use it. A past-date aging still uses the stored due date.
2. The stored due date is no longer changed, and the migration is removed (it never ran on the real books). On a copy of the real books BILL-2026-0126 shows Part paid, late from 7 Jan 2027, and overdue payables are 0.

**Checked:** check OK, 433 unit (the plan test follows the late date part by part, and the bill is not late before its next part), 67 e2e.

### Bill payment plan: Change dates

**Why:** the Tamara plan was saved with the 7th of each month, but it is paid on the 1st. The owner: "date modification kernay ka b option ho", then "Bana do" on the mockup.

**What:** the Payment plan on a bill page has **Change dates** (for users with Edit rights on suppliers, on a received bill). It lists every part; the parts still waiting (nothing paid, not yet recorded by the auto run) have a date box, the others show their date and state. Amounts do not change. Dates must stay in order and not before the bill date. A part whose new date has come is paid by the auto run at once. Each change is in the audit log ("Installment dates changed (2: … → …)"). `changeDates` in bill-plans.js, PUT /api/bills/:id/plan.

**Checked:** check OK, 434 unit (new: a paid part keeps its date, order and count are checked, the audit line, and the auto run pays on the new date), 67 e2e. In the browser on demo data: a plan of 3 with part 1 paid; a date out of order was refused with its message, then 1 Jan and 1 Feb saved, and the bill shows Part paid, late from 1 Jan.

### Change dates audit fixes

**Why:** the owner ran /ponytail-audit on Change dates and said "do fixx".

**What:**
1. In the Change dates dialog, an auto part whose payment was voided reads "pay by hand" instead of "recorded" (it is still owed).
2. A new date for an auto part must be after "books closed through"; otherwise the save is refused with the usual closed-books message, instead of the auto run failing later.

**Checked:** check OK, 434 unit (the plan dates test now tries a date in closed books), 67 e2e.

### Installment bills audit fixes: statement ageing, Due date shown, no Correct

**Why:** the owner said "Fix all" for the audit of the installment work.

**What:**
1. The supplier statement ageing uses `billDueSql`, so a bill in installments is not aged before its first part not yet paid (Tamara showed 1,015.01 as 1–30 days late).
2. The Bills list Due column and the bill page (Due date, "Payment due by") show `late_from`, the first part not yet paid, in place of the stored due date.
3. Correct is no longer in the More menu of a bill with a payment plan or a fixed asset (the server refused it anyway).

**Checked:** `npm run check`; `npm test` 435 pass (new: a plan bill is current on the supplier statement before its next part; it fails without the fix); `npm run test:e2e` 67 pass.

### Installment bills: past-date aging, Pay supplier order, clearer Change dates message

**Why:** the owner said "Fix all" for the audit of the installment work.

**What:**
1. Reports → Aging for suppliers on a past date treats an installment bill as late from its first part not paid by that date (`billDueSql` over the payments to that date). On a copy of the books, Tamara BILL-2026-0126 showed 1,015.01 as 2 days late as of 7 Dec, though its next part is 7 Jan.
2. Pay supplier lists and fills bills by the first unpaid part of an installment bill, not its stored due date (`supplier-payments.js` and `pay-supplier.js`). Wallet top-ups still pay bills in the old order.
3. Change dates on a part the auto run recorded and whose payment was voided now says "was recorded by the auto run; pay it by hand", not "is paid".

**Checked:** `npm run check`; `npm test` 435 pass (the plan tests now check past-date aging and the Pay supplier order; both fail without the fix); `npm run test:e2e` 67 pass.

### Recurring bills remind inside their reminder days

**Why:** "compliance ka reminder nai a raha 14 days select kiya to". Home's things pending showed a recurring bill only once it was due; only renewals and filings used the reminder days. Claude Subscriptions (due 14 Dec, 14 reminder days) did not show on 8 Dec.

**What:** a recurring bill now shows in things pending inside its reminder days as "Recurring bill · due …"; once due it reads "Recurring bill · press Run due bills" as before.

**Checked:** `npm run check`; `npm test` 435 pass (the bank debit test checks the reminder 10 days before, not 24 days before, and the Run due bills text once due; it fails without the fix); `npm run test:e2e` 67 pass.

### Things pending: a group with nothing late says "due in N days"

**Why:** the owner said "Fix all" for the audit of the recurring bill reminder. The group head said "today" when every item was still to come (Claude Subscriptions, due 14 Dec, on 8 Dec).

**What:** `pendingList` sends each group the soonest `due_in` when nothing in it is late, and the Home group badge shows "due in N days" from it.

**Checked:** `npm run check`; `npm test` 435 pass (the bank debit test checks the group says due in 10 days; it fails without the fix); `npm run test:e2e` 67 pass.

### To pay suppliers: an installment bill asks for its next part

**Why:** "see yaha installment amount anni chaiye nichay dropdown ho to lakin full amount a rahi hy" (Home, things pending, To pay suppliers: Tamara showed 1,015.01).

**What:** in things pending, a bill with a payment plan asks for the parts late by today, or else only its next part, with "installment N of M" in the line (Tamara: AED 203.00, installment 2 of 6). The group total adds these. The To pay card and the bill keep the whole balance.

**Checked:** `npm run check`; `npm test` 435 pass (the plan test checks the next part, what is left of a part paid in part, and two late parts); `npm run test:e2e` 67 pass; on a copy of the books Home shows To pay suppliers AED 203.00, "BILL-2026-0126 · due 1 Jan 2027 · installment 2 of 6".

### Plan test: a clear message if the bill drops out of To pay

**Why:** the owner said "Fix all" for the audit of the To pay installment change.

**What:** the plan test checks that its bill is in the first 5 of To pay suppliers and says why if not, in place of a "Cannot read properties of undefined" error. Test only.

**Checked:** `npm run check`; `npm test` 435 pass. No app code changed, so the browser tests were not run again.

### Bill page: Next part line for a bill in installments

**Why:** the owner said "Fix all" for the audit: the bill page put the whole balance next to the next part's date ("Due date Jan 7, 2027 · Amount due AED 1,015.01").

**What:** a received bill with a payment plan shows "Next part AED 203.00 (2 of 6)" under Amount due: what is left of its first part not paid.

**Checked:** `npm run check`; `npm test` 435 pass; `npm run test:e2e` 67 pass; on a copy of the books BILL-2026-0126 shows "Next part AED 203.00 (2 of 6)".

### Release 1.0.42 — 62541e7, tag v1.0.42

**Why:** "Push aur release".

**What:** DSR payment link fees and the 99 bank fee as Bank charges; installment bills late from their first unpaid part (bills list, bill page, Home, dashboard, aging, supplier statement, Pay supplier); Change dates on a payment plan; Next part on the bill page and in To pay suppliers; no Correct on plan or asset bills; recurring bill reminders inside their reminder days, "due in N days" on a group with nothing late. Release 1.0.37 deleted so 5 remain (its tag kept).

**Checked:** clean worktree `npm run check`, `npm test` 435 pass, `npm run test:e2e` 67 pass; release run 48072840342 green (Windows, Mac, Publish); 4 assets; `releases/latest` is v1.0.42; `latest.json` says 1.0.42; "Smoke test passed" in both build logs.

### Invoice Service for: phone and email

**Why:** "mere khiyal se invoice me ak or model anna chaiye jis me hum direct invoice bana sky without customer banaye ?", then "walkin customer bana lo lakin har walkin ka phone email record etc ?" and "Bana do" on the mockup.

**What:** the Service for part of the invoice form has Phone and Email (optional, beside Name, Nationality and Passport). The phone is saved like a customer phone (+971 50 …). Both print under the person's name on the invoice; the invoices search finds the phone; Correct keeps them. New columns `invoices.beneficiary_phone` and `beneficiary_email` (migration adds them, empty for old invoices). No new invoice kind: a walk-in is billed to a "Walk-in customer" that the owner makes in the app.

**Checked:** `npm run check`; `npm test` 435 pass (the beneficiary test saves a phone and email and finds the invoice by phone; it fails without the change); `npm run test:e2e` 67 pass; on demo data INV-2026-0013 for Walk-in customer prints "Service for Waqas Anjum, +971 50 000 0000 · name@example.com", and the New invoice form shows Phone and Email.

### Booking Type: the invoice heading of a booking without passengers

**Why:** "passport renewal ka heading invoice pay while make booking waha k type list do jis me type of invoices ho right ?", then "passport renewal nai us ko other me hi daly gay wasay ak standard list banao" (list without Transport; Other accounts "Hum hud decide keray").

**What:** New booking has a Type under Customer: Ticket (default), Hotel, Tour / package, Travel insurance, Other. It is saved on the booking (`bookings.booking_type`, migration, old bookings are Other) and kept by an edit or correction that does not send it. A booking with passenger rows still prints as Ticket invoice; one without prints Ticket / Hotel / Tour / Travel insurance invoice, or Booking invoice for Other. Accounts are not changed by the type.

**Checked:** `npm run check`; `npm test` 435 pass (invoice layout test: no type is Other, Hotel is saved and kept by an edit, the invoice carries the type, an unknown type is refused; fails without the change); `npm run test:e2e` 67 pass; on demo data BK-2026-0009 (Travel insurance) confirmed to INV-2026-0014 headed "Travel insurance invoice", and the New booking form shows the Type list.

### Booking Type and walk-in Share audit fixes

**Why:** the owner said "Fix all" for the audit of the booking Type and Service for phone work.

**What:**
1. A booking with no passenger rows left on Type Ticket (the form's default) prints "Booking invoice" again, as before the Type; only Hotel, Tour and Travel insurance change the heading.
2. Share on an invoice whose customer has no phone or email (Walk-in customer) and that is for someone else goes to that person: "Dear <name>", their WhatsApp number and their email. A customer with contact details is still the one the invoice goes to.

**Checked:** `npm run check`; `npm test` 435 pass; `npm run test:e2e` 67 pass; on demo data a Ticket booking with only a hotel line (INV-2026-0015) is headed "Booking invoice", and Share on INV-2026-0013 shows "Dear Waqas Anjum", WhatsApp +971 50 000 0000 and Email name@example.com. No unit test: both are in the browser view.

### Booking Service for: name, phone and email of a walk-in

**Why:** "booking me b walk in client ka option hy na ?", then after the mockup "Bana do".

**What:** New booking has a Service for row under Customer: name, phone, email, empty when it is the customer (`bookings.service_for_name`, `service_for_phone`, `service_for_email`, migration; the phone is saved like a customer phone). When the booking posts its invoice (confirm or correct), a name makes the invoice "for someone else" with that name, phone and email. A booking invoice prints it under Trip, and Share on a Walk-in customer invoice goes to that person. A phone or email without a name is refused. Nationality and passport are left out (passenger names are on the lines; passports belong to visas).

**Checked:** `npm run check`; `npm test` 435 pass (invoice layout test: a booking with Service for gives an invoice for Minahil Farooq, +971 56 858 8833, her email; no Service for stays the customer; a phone without a name is refused); `npm run test:e2e` 67 pass; on demo data BK-2026-0011 made from the form for the Walk-in customer, confirmed to INV-2026-0016: "Service for Minahil Farooq, +971 56 858 8833" under Trip, and Share shows "Dear Minahil Farooq" and her WhatsApp.

### Booking Type on the Bookings list and the booking page

**Why:** "yaha b booking type add kero", and for where: "Dono" (list and booking page).

**What:** The Bookings list has a Type column (Ticket, Hotel, Tour / package, Travel insurance, Other) after Customer and a type filter ("All types") next to the status filter. The booking page shows Type first in its details. The wider table scrolls by keyboard too (`tabindex`, as other wide tables), which the accessibility check asked for.

**Checked:** `npm run check`; `npm test` 435 pass; `npm run test:e2e` 67 pass (the axe check failed on the wider table until the scroll area was focusable); on demo data the filter Travel insurance shows 1 booking (BK-2026-0009), All types 11, and BK-2026-0009's page shows "Type: Travel insurance".

### Bookings list: "For <name>" under the customer

**Why:** "jesay walkin customer hy nichay name anna chaiye jis ki invoice hy".

**What:** On the Bookings list a booking with Service for shows "For <name>" under the customer, as the Invoices list already does; the search finds the Service for name and phone. A booking without it shows the customer only, since its invoice is in the customer's name.

**Checked:** `npm run check`; `npm test` 435 pass; `npm run test:e2e` 67 pass; on demo data a search for "minahil" shows BK-2026-0011, "Walk-in customer, For Minahil Farooq".

### Booking Type and Service for audit fixes

**Why:** the owner said "Fix all" for the audit of the booking Type and Service for work.

**What:**
1. When the Type column is added, old bookings with passenger rows become Ticket; the rest stay Other (only once, in the migration). On a copy of the real books: 27 Ticket, 2 Other (BK-2026-0023 travel insurance, BK-2026-0029 passport renewal).
2. The booking page shows Service for (name, phone, email) under the customer.
3. A cancellation invoice (charges above what was paid) of a booking with Service for carries that person, so it prints and shares like the booking's own invoice.

**Checked:** `npm run check`; `npm test` 435 pass (cancellations test: the charges invoice is for Minahil Farooq; fails without the fix); `npm run test:e2e` 67 pass; the migration on a read-only copy of the real books (copy deleted); on demo data BK-2026-0011 shows "Service for Minahil Farooq, +971 56 858 8833".

### Booking Type default without a type, and a stale comment

**Why:** the owner said "Fix all" for the audit of the work since 1.0.42.

**What:**
1. A booking created without a type (sample data, the API) is Ticket when a line has a passenger, else Other, the same rule the migration used for old bookings. The form always sends a type, and an edit without one keeps the saved type.
2. Removed a migrations comment that still said old bookings are Other.

**Checked:** `npm run check`; `npm test` 435 pass (invoice layout test: a booking with passengers and no type is Ticket; fails without the fix); `npm run test:e2e` 67 pass.

### Next session

1. Read `AGENTS.md` first: rules, owner's way of working, commands, release steps, where things stand and open items.
2. Start from the latest `main` and run `npm run check && npm test && npm run test:e2e`.
3. Use a disposable database for review; never modify live data.
4. Insert each new change entry just above this heading, in the same commit as the code.

---

## 2026-10-26

### Phase 2 — Settlement choice, customer balances, queue and void preview — code commit `5c0afdd`

- Added a post-cancellation settlement choice:
  - Cancelling a booking or visa redirects to `#/cancellations/:id?settle=1`.
  - The panel offers **Pay refund**, **Convert to credit**, or **Decide later**.
  - Partial refunds and credits keep the panel open with the remaining amount; **Settlement options** reopens it later.
  - Deferring leaves the money in `2500 Refund Payable` and removes the query string.
- Added **Customer balances** under **Settlements**:
  - Derived, uncached receivables, overdue amounts, unapplied credits, customer advances, cancellation refunds and net position.
  - List page with KPI cards, search, balance/archived filters and pagination.
  - Detail page with open invoices, customer credits, advances and cancellation refunds, each linking to its source document.
- Added the **Settlement queue** under **Settlements**:
  - Aggregates open cancellation refunds, unapplied customer credits, customer advances and supplier credits.
  - KPI totals by type, search, type filter, age in days, and a direct action link for each item.
  - Queue totals always equal the sum of visible open items; settling a document removes it automatically.
- Added a shared **void preview** to `voidDialog`:
  - Invoice void, invoice payment void, bill void, bill payment void.
  - Customer credit void and credit-application void; supplier credit void and application void.
  - Refund void and booking/visa advance void.
  - Rows are escaped and show the document, linked items, balance impact and reversal note before remarks are required.
- Added keyboard focus to the scrollable cancellation-detail tables so the new axe route audit stays clean.
- Cancellations, refunds and credit notes remain separate accounting documents with unchanged posting rules. AED-only, no-VAT setup preserved.

Key files: `server/services/customer-balances.js`, `server/services/settlement-queue.js`, `server/routes/customer-balances.js`, `server/routes/settlement-queue.js`, `public/js/views/customer-balances.js`, `public/js/views/customer-balance-detail.js`, `public/js/views/settlement-queue.js`, `public/js/views/cancellation-detail.js`, `public/js/ui.js`, `public/js/app.js`, `public/css/styles.css`, `test/phase2.test.js`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 146 JavaScript files syntax OK.
- `npm test`: 68 tests passed.
- `npm run test:e2e`: 16 tests passed, including the new settlement queue, customer balances, cancellation settlement choice and void preview coverage.
- Browser axe audit passes across light and dark themes for `/settlement-queue`, `/customer-balances`, `/customer-balances/:id`, `/cancellations` and cancellation detail.
- Unit coverage seeds cancellation refunds, customer credits, advances and supplier credits, then verifies derived balances, queue totals, filters and settlement removal.
- Tests used disposable `LEDGERLY_DATA_DIR` databases. Live `data/accounting.db` was not modified (size `802816`, mtime `2026-10-24 20:31`).

### Cash refund of unapplied customer credit, and advance refunds on statements — code commit `20e89bf`

Closes the gap where an unused customer credit note could only be applied to an invoice. A customer who later wants cash instead of credit can now be paid from the credit note.

- New **Refund credit** action on the credit note (header button and **Cash refunds** card):
  - Posting: **Dr 2450 Customer Credits / Cr bank or cash**. Revenue is not reduced a second time.
  - Full or partial refunds; leaving the amount blank refunds the whole remaining credit.
  - Validated against the remaining credit (amount minus applied minus refunded), the credit date, an active cash/bank account, and whole cents.
  - Works for standalone credit notes and for cancellation refunds converted to credit. A cancellation stays fully settled when its converted credit is paid out.
- Each refund is a normal refund document (`REF-YYYY-####`, `refund_type = customer`) linked through the new `refunds.credit_note_id`. It appears in the refund register and voucher as **Customer credit** and links back to the credit note.
- Voiding the refund restores the credit balance and posts the reversing entry. Voiding the credit note now reverses its cash refunds first, then its invoice applications, then the credit itself.
- Remaining customer credit now subtracts cash refunds everywhere:
  - credit notes (detail, list, apply limit);
  - **Customer balances** and the **Settlement queue** (the customer credit action is now **Apply or refund**; a fully refunded credit leaves the queue);
  - customer statement unapplied-credit total, and the 2450 Customer Credits reconciliation.
- The customer statement follows A/R, so a credit refund is not shown as a statement line (it never touches A/R).
- **Bug fix — advance refunds on customer statements:** refunding a customer advance (Dr 2400 Customer Advances / Cr bank) was listed on the customer statement as a debit, so the statement showed money owed that the ledger did not. Example: a 5,000 advance taken and refunded showed 5,000 outstanding while 1100 Accounts Receivable was 0. Advance refunds are now excluded from the A/R statement, like cancellation and credit refunds. Refunds of invoice payments still appear, because they do reopen the receivable.
- Void preview on a credit note lists its active cash refunds.
- Schema and migration: `credit_notes.refunded_cents` (default 0), `refunds.credit_note_id`, index `idx_refunds_credit_note`. Existing data is unchanged.
- README: credit notes feature text and the automatic postings table describe the new refund.
- No change to AED-only or no-VAT behaviour.

Key files: `server/services/credits.js`, `server/services/refunds.js`, `server/routes/credits.js`, `server/services/customer-balances.js`, `server/services/settlement-queue.js`, `server/services/statements.js`, `server/services/reconciliation.js`, `server/schema.js`, `server/migrations.js`, `public/js/views/credit-detail.js`, `public/js/views/refund-detail.js`, `public/js/views/refunds.js`, `test/credit-refunds.test.js`, `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 147 JavaScript files syntax OK.
- `npm test`: 75 tests passed, including 7 new tests in `test/credit-refunds.test.js`: partial and full refunds, validation, refund void and credit void, cancellation-converted credit paid out in cash, balances/queue/statement totals, the refund register, and a statement regression test (an advance refund leaves the statement at 0; a payment refund still shows and the closing balance equals the open receivable).
- `npm run test:e2e`: 17 tests passed, including the new credit-note refund flow and an axe audit of the credit note detail page in light and dark themes.
- Migration dry-run on a copy of live `data/accounting.db`: new columns added, `integrity_check` ok, all control-account reconciliations matched, trial balance unchanged (6,450.00 = 6,450.00). The live file itself was not modified (size `802816`).

### Settlements Phase 3 — ledger checks card, settlement attachments, audit chain — code commit `b134564`

Approvals and permissions are deliberately left for the login/users phase, because an approval needs to know who is acting.

**1. Ledger checks card (dashboard)**

- New **Ledger checks** card under the KPI tiles. Eight rows, each with the ledger balance, the document total, the difference and a Matched / Difference badge, linking to the screen that explains it:
  - Trial balance: total debits vs total credits.
  - 1100 Accounts Receivable vs open invoices.
  - 2000 Accounts Payable vs open bills (net of supplier credit applications).
  - 2400 Customer Advances vs unapplied, unvoided advances.
  - 2500 Refund Payable vs unpaid cancellation refunds.
  - 2450 Customer Credits vs open customer credit notes (net of applications and cash refunds).
  - 1450 Supplier Credits vs open supplier credits.
  - 1400 Supplier Advances vs portal wallet balances.
- The header reads **All 8 checks match** or **N checks need attention**. The card is hidden on an empty ledger, and the dashboard still loads if the checks request fails.
- `GET /api/reports/reconciliation` now also returns `checks`, `difference_count`, and an `all_matched` that covers all eight checks. The earlier per-account fields are unchanged.
- A difference is informative, not an error. Example: an opening balance posted straight to 1100 shows as an A/R difference, because no invoice explains it.

**2. Attachments on settlement documents**

- Attachments now work on **cancellations** (airline/embassy proof, customer request), **refunds** (bank receipt, cash voucher), **customer credit notes** and **supplier credits**, using the same card as invoices and bills. Each card has a hint for the expected proof.
- `attachments.entity_type` now allows `cancellation`, `refund`, `credit_note` and `supplier_credit`. Existing databases are migrated once by rebuilding the attachments table (SQLite cannot widen a CHECK constraint). Files, ids and the lookup index are preserved.
- Customer advances still have no detail page, so they have no attachment card yet.

**3. Audit chain**

- New read-only **Audit chain** page (`#/audit-chain/:type/:id`), opened from an **Audit chain** button on booking, visa, invoice, bill, cancellation, refund, credit note and supplier credit pages.
- It shows:
  - **Linked documents**: everything connected to the document (job, invoices, payments, advances, credit notes and applications, cancellation, refunds, bills, bill payments, supplier credits, portal wallet credits), with party, amount, status and links.
  - **Timeline**: journal postings in date order with their Dr/Cr lines, reversals marked, and void remarks from the audit log.
  - **Net ledger effect**: what the whole chain leaves in each account after reversals, with debit/credit totals and a Balanced check.
- Reversals are traced through `journal_entries.reversal_of_id`. Postings of reversed (deleted) credit applications are still traced through their invoice or bill reference, and their audit rows through metadata.
- Shared documents (a credit note, supplier credit or advance used on several jobs) only fan out to the other jobs when the chain is opened from that document. A booking's chain stays on that booking.
- `GET /api/audit-chain/:type/:id`; unknown types return 400 and missing documents 404. Chains are capped at 400 documents, with a notice if cut short.

Key files: `server/services/reconciliation.js`, `server/services/audit-chain.js`, `server/routes/audit-chain.js`, `server/routes/attachments.js`, `server/schema.js`, `server/migrations.js`, `public/js/views/dashboard.js`, `public/js/views/audit-chain.js`, `public/js/attachments.js`, the eight detail views listed above, `public/js/app.js`, `public/css/styles.css`, `test/phase3.test.js`, `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 151 JavaScript files syntax OK.
- `npm test`: 82 tests passed, including 7 new tests in `test/phase3.test.js`: all eight checks matching, an opening balance on A/R reported as a difference, the new attachment types allowed and others rejected, the one-time attachments migration preserving a legacy file and index, a full cancelled-booking chain (documents, balanced totals, net account effect, void remarks, date-ordered timeline, reachable from a refund), the shared credit-note rule, and 400/404 errors.
- `npm run test:e2e`: 18 tests passed, including a new test for the dashboard card, a cancellation attachment upload shown on the page, and the audit chain opened from the job page. The axe WCAG 2.1 AA audit now also covers the dashboard card and `/audit-chain/booking/:id` in light and dark themes.
- Migration dry-run on a copy of live `data/accounting.db`: attachments table widened, `integrity_check` ok, no foreign key violations, all eight ledger checks matched on the real data, and the visa audit chain balanced. The live file itself was not modified (size `802816`).

### Booking and visa documents can no longer be voided directly (audit H1–H3) — code commit `459c1e5`

From the bookings, visas and invoices audit. Voiding these documents on their own bypassed the cancellation workflow: for example, voiding a paid booking invoice reversed the receipt (bank −1,000 with no money returned), left the booking `confirmed` and its supplier bill payable, and kept the margin in reports.

- **H1 — booking/visa invoices:** `voidInvoice` now refuses an invoice with a `booking_id` or `visa_id`: "Cancel the booking/visa application instead so charges, refunds and supplier credits are handled." Nothing is reversed.
- **H2 — booking/visa supplier bills:** `voidBill` now refuses a bill with a `booking_id` or `visa_id`: "Record a supplier credit for the amount the supplier returns, or cancel the booking/visa application."
- **H3 — cancellation-charges invoices:** `voidInvoice` refuses an invoice with a `cancellation_id` and points to a customer credit note. This is checked first, because these invoices also carry the job id.
- Standalone invoices and bills void exactly as before. A mistaken receipt or bill payment on a job document can still be voided individually.
- **UI:**
  - Invoice screen: for a booking/visa invoice, **Void** is replaced by **Cancel booking / Cancel visa**, linking to the job. A cancellation-charges invoice shows a **Cancellation note** link and the existing **Credit note** action, with no Void.
  - Bill screen: for a booking/visa bill, **Void** is replaced by **Supplier credit**. This opens the new supplier credit form with the supplier, the bill and its booking or visa already selected (`#/supplier-credits?new=1&bill=:id`).
- README: the automatic postings table and a note under it describe the rule.

Key files: `server/services/invoices.js`, `server/services/bills.js`, `public/js/views/invoice-detail.js`, `public/js/views/bill-detail.js`, `public/js/views/supplier-credits.js`, `test/job-void-guards.test.js`, `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 152 JavaScript files syntax OK.
- `npm test`: 88 tests passed, including 6 new tests in `test/job-void-guards.test.js`: a paid booking invoice is refused with no reversing entry, bank unchanged and the booking still confirmed; a visa invoice is refused; a cancellation-charges invoice is refused with cancellation income kept; booking and visa bills are refused; standalone invoices and bills still void; a receipt on a booking invoice can still be corrected.
- `npm run test:e2e`: 19 tests passed, including a new browser test: the API returns 400 for a direct void, the booking invoice shows **Cancel booking** instead of Void, and the booking bill's **Supplier credit** button opens the form with the supplier, bill and booking preselected.
- Live `data/accounting.db` was not modified by the tests. The running app needs a restart to pick up this change.

### Reports use posted documents; internal notes and passport data kept off customer documents (audit M1–M5) — code commit `b125654`

From the bookings, visas and invoices audit.

**Reports (M1–M3)**

- New `server/services/job-costs.js` values every booking and visa the same way for the margin reports, the dashboard margin tiles and the DSR:
  - **M1:** drafts are left out, because they post nothing. `bookingStats` and `visaStats` now return a separate `draft_count`.
  - **M2:** bookings cancelled before cancellation notes existed are left out, as visas already were. Before this, such a booking still counted its full sale and cost.
  - **M3:** cost is the **received supplier bills less issued supplier credits** for the job, not the cost lines typed on the draft. A credit counts when it names the job, or when it is raised against one of the job's bills. Report rows keep `planned_cost_total_cents` for reference.
  - Cancelled jobs with a cancellation note still show their charges and retained cost. `retainedCostCents` now uses the same helper, so it also counts credits raised only against a bill.
- Costs are worked out with two grouped queries per report instead of a query per job.

**Internal notes (M4)**

- Booking and visa **Notes** are now **Internal notes**: shown on screen in a box above the document that never prints, and no longer copied to the customer invoice or printed on the booking confirmation / application summary.
- New optional **Note on invoice** field (`invoice_notes` on bookings and visa applications). It is printed on the booking or visa document and copied to the invoice at confirm/submit. A draft edit that leaves it out keeps the existing value.
- Invoices created before this change keep the notes they were issued with.

**Passport data on customer documents (M5)**

- Invoices and customer statements show a **masked passport number** (`•••• 4567`) and no **date of birth**. The invoice and statement API responses no longer contain the full number or the date of birth; the visa application keeps both for staff. Passport expiry is still shown.
- Supplier portal statements are internal and unchanged; they still show the passport number for matching with the visa agent.
- New `maskPassport` helper in `server/util.js`.

**Schema:** `bookings.invoice_notes` and `visa_applications.invoice_notes` (default `''`), added by migration.

Key files: `server/services/job-costs.js`, `server/services/bookings.js`, `server/services/visas.js`, `server/services/cancellations.js`, `server/services/reports/daily-sales.js`, `server/services/invoices.js`, `server/services/statements.js`, `server/util.js`, `server/schema.js`, `server/migrations.js`, `public/js/views/bookings.js`, `public/js/views/visas.js`, `public/js/views/booking-detail.js`, `public/js/views/visa-detail.js`, `public/js/views/invoice-detail.js`, `public/js/views/statement.js`, `public/css/styles.css`, `test/reports-privacy.test.js`, `test/visas.test.js`, `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 154 JavaScript files syntax OK.
- `npm test`: 93 tests passed, including 5 new tests in `test/reports-privacy.test.js`:
  - drafts out of margin and dashboard;
  - legacy cancelled bookings excluded;
  - cost from bills less a bill-only and a booking-only supplier credit, in both the margin report and the DSR, and restored when a credit is voided;
  - internal notes never reach the invoice, while the invoice note does and survives an edit;
  - masked passport and no date of birth in invoice and statement responses, with full details kept on the visa.
- Two existing assertions in `test/visas.test.js` were updated to expect the masked passport.
- `npm run test:e2e`: 20 tests passed:
  - a new test checks that the internal note is in the screen-only box, absent from the printed booking and the invoice, and that the invoice note appears on both;
  - the invoice and statement tests now check that only the last four passport characters show and no date of birth;
  - the stored-XSS test now looks for the escaped payload in the internal-notes box.
- Migration dry-run on a copy of live `data/accounting.db`: `invoice_notes` columns added, `integrity_check` ok, 8/8 ledger checks matched, visa invoice shows `•••• 2444` with no full passport or date of birth. The live file was not modified. The running app needs a restart to pick up this change.

### Job rules, status history and shared job code (audit Low items) — code commit `7850ddc`

- **Shared code:** new `server/services/jobs.js` holds booking/visa line validation, posting of the invoice and supplier bills with portal settlement, default due dates and status history. `bookings.js` and `visas.js` use it; about 150 duplicated lines removed.
- **Dates:**
  - Booking and visa due dates default to Settings → payment terms (server and forms). A draft edit without a due date keeps the existing one.
  - Return date cannot be before travel date.
  - **Mark travelled** is refused before the travel date; the button is disabled with a tooltip.
  - Invoice payments cannot be dated before the invoice (use an advance); bill payments not before the bill date.
- **Visa passport warning:** expired, or under 6 months after travel/application, shows a warning on save and submit and a callout on the visa page. It never blocks.
- **Zero-cost lines:** refused on save with the line number. Older drafts with a zero line get a clear message at confirm, and nothing is posted.
- **Status history:** new `job_status_history` table records create, confirm/submit, travelled, approve, issue, cancel and reject (with cancellation number and reason). Shown on booking and visa pages (screen only) and in the Audit chain timeline. Deleting a draft removes its history. Jobs created before this change start with an empty history.
- **Demo data:** fixed trips whose return was before travel, and "travelled" bookings dated in the future.

Verification: `npm run check` 156 files OK; `npm test` 100 passed (7 new in `test/job-rules.test.js`); `npm run test:e2e` 21 passed (new job page test). Dry-run on a copy of live `data/accounting.db`: new table created, integrity ok, 8/8 checks. Live file not modified; restart needed.

## 2026-10-27

### "This invoice is for someone else" toggle — code commit `f3605c7`

Brings the visa applicant toggle to direct invoices, for a customer who pays for another person (traveller, guest or family member).

- **Invoice form:** new checkbox **This invoice is for someone else**. When on, it shows **Name of the person** (required), **Nationality** and **Passport number** (both optional). When off, the fields are hidden and cleared.
- **Ledger:** unchanged. The invoice is billed to, and posts its receivable against, the paying customer.
- **Documents:**
  - The printed invoice shows a **Service for** section (name, nationality, passport masked as `•••• 4567`) beside **Paid by**.
  - The customer statement names the person under the invoice line.
  - The invoice list shows "For <name>" under the customer, and search finds invoices by the person's name.
  - Visa invoices keep their own visa applicant section.
- **Privacy:** sent and void invoices return only the masked passport (`beneficiary_passport_masked`). The full number comes back only for drafts, so it can still be edited.
- **API:**
  - `beneficiary_is_customer` (default true), `beneficiary_name`, `beneficiary_nationality`, `beneficiary_passport` on create and update.
  - A draft edit that leaves them out keeps the saved values; turning the toggle off clears them.
- **Schema:** four new `invoices` columns, added by migration. Existing invoices default to "for the customer".

Key files: `server/services/invoices.js`, `server/services/statements.js`, `server/schema.js`, `server/migrations.js`, `public/js/views/invoices.js`, `public/js/views/invoice-detail.js`, `public/js/views/statement.js`, `test/invoice-beneficiary.test.js`, `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 157 JavaScript files syntax OK.
- `npm test`: 104 passed, including 4 new tests in `test/invoice-beneficiary.test.js`:
  - default is the customer;
  - the person's name is required, the receivable is posted to the customer, the passport is masked on a sent invoice, and search works;
  - draft edits keep, rename and clear the person, and posting keeps it;
  - the statement shows the person with a masked passport.
- `npm run test:e2e`: 22 passed, including a new test: fields hidden by default and shown with a required name when toggled; the printed invoice shows **Service for** with a masked passport and is still billed to the customer; the list shows "For …".
- Migration dry-run on a copy of live `data/accounting.db`: columns added, integrity ok, 8/8 checks, both existing invoices default to the customer. The live file was not modified; restart needed.

### Service invoices: direct invoices are for income with no supplier cost — code commit `477557a`

A direct invoice records only revenue. When it was used for a ticket or visa, the supplier cost never met the sale: the DSR showed 100% margin and booking/visa margin reports missed the sale.

- **Rule:** a direct invoice cannot use **4000 Ticket Sales, 4100 Tour & Package Sales or 4320 Visa & Documentation Revenue**. The error names the line and points to a booking or visa.
  - Applies to create, draft edits, and posting older drafts.
  - Booking, visa and cancellation-charges invoices pass an internal `jobInvoice` flag and still post ticket and visa revenue.
  - Sent invoices made before the rule are unchanged and can still be paid. Live data has one: INV-2026-0002 on 4000, already paid.
- **Form:**
  - Renamed **New service invoice**.
  - The account list leaves out the three job accounts and puts 4300 Service Charges first. Service, commission, other income and custom revenue accounts are offered.
  - A note at the top explains the form is for income with no supplier cost. Its booking/visa links close the form and open the right one.
  - The empty state also explains this.
- **DSR:** service invoice rows read **Service income · no supplier cost**, and the footer explains cost.
- **Tests:** existing tests that created direct invoices on 4000/4320 now use 4300; they test payments, refunds and credits, not ticket sales.

Key files: `server/services/invoices.js`, `server/services/jobs.js`, `server/services/cancellations.js`, `public/js/views/invoices.js`, `public/js/views/reports/daily-sales.js`, `test/service-invoice.test.js`, `test/e2e/browser.test.js`, and the test files switched to 4300, plus `README.md`.

Verification:

- `npm run check`: 158 JavaScript files syntax OK.
- `npm test`: 109 passed, including 5 new tests in `test/service-invoice.test.js`:
  - the three accounts are refused, including mixed lines;
  - service, commission, other income and custom accounts are allowed;
  - draft edits and posting an older draft are refused;
  - booking, visa and cancellation invoices still post, and a legacy sent invoice can still be paid;
  - the DSR shows service rows with zero cost.
- `npm run test:e2e`: 23 passed, including a new test: the API refuses a ticket line; the button and form read "New service invoice"; the hint shows; 4000/4100/4320 are not offered and 4300 is first; the booking link opens the booking form.
- No schema change. The live file was not modified; restart needed.

### Basic forms: one row per passenger, visa applicants list, simple service invoice — code commit `477557a`

The booking, visa and invoice forms asked for every field up front. The new forms keep only what is needed on every job in view and move the rest under **More details** or a row's **⋯**.

- **Booking — one row per passenger:**
  - Top: Customer, **Destination / description** (one free-text field, e.g. "Dubai–London return · Emirates"), PNR, booking, travel and return dates.
  - Each row: passenger name, sale price, cost, supplier. **⋯** holds ticket no., quantity and accounts. **Add other item** is for a hotel, service fee or insurance.
  - The supplier carries over to the next passenger.
  - Payment due, internal notes and note on invoice are under **More details**.
  - Stored as `booking_items.passenger_name` and `line_group`. The sale and cost lines of a row share a `line_group`.
  - The invoice and bill line reads `<destination> – <passenger>`.
  - The list shows passenger names, and search finds them.
  - Older bookings open with each line as its own row; cost lines pair with the sale line of the same description.
- **Visa — applicants list (option B):**
  - **New visa** takes the shared details once: customer, visa type, country, application and travel dates.
  - Then one row per applicant: name, passport no., expiry, sale, cost, supplier. **⋯** holds nationality, DOB and accounts.
  - The first name defaults to the customer. Price, supplier and accounts carry over to the next row.
  - `POST /api/visas/groups` creates one application per applicant in one transaction, linked by a new `visa_groups` row (`VG-YYYY-####`, new settings counter `next_visa_group_number`, new column `visa_applications.group_id`).
  - One applicant creates a plain application with no group.
  - Any error saves nothing and names the applicant ("Applicant 2: …").
  - Each application keeps its own invoice, status, rejection and cancellation.
  - The detail page shows a **Group VG-…** card with the other applications and **Submit all N drafts** (`POST /api/visas/groups/:groupId/submit`, all or none).
  - The list shows a `VG-… · N` badge and searches by group number.
  - The edit form stays one application, with passport details up front and payment due, duration, embassy ref, nationality, DOB and notes under **More details**.
  - Demo reset and JSON export include `visa_groups`.
- **Service invoice — basic form:**
  - Each line asks for a description and amount. Quantity, account and line total are behind **⋯**, and a new line keeps the account of the line above.
  - A single **Total** replaces Subtotal + Total.
  - Due date, the person's nationality/passport, notes, terms and **Save as draft** are under **More details**.
  - The compact editor is an option of the shared line-items editor; bills keep the full editor.
- **Fix found while testing:** applications returned by the group create are read back after the group is complete, so each shows the full group size.

Key files:
- Server: `server/schema.js`, `server/migrations.js`, `server/services/jobs.js`, `server/services/bookings.js`, `server/services/visas.js`, `server/routes/visas.js`, `server/services/numbering.js`, `server/services/demo.js`, `server/routes/admin.js`.
- Frontend: `public/js/views/booking-passengers.js` (new), `public/js/views/visa-group-form.js` (new), `public/js/views/bookings.js`, `public/js/views/visas.js`, `public/js/views/visa-detail.js`, `public/js/views/invoices.js`, `public/js/line-items.js`, `public/css/styles.css`.
- Tests: `test/booking-passengers.test.js` (new), `test/visa-groups.test.js` (new), `test/e2e/browser.test.js`.
- Docs: `README.md`.

Verification:

- `npm run check`: 162 JavaScript files syntax OK.
- `npm test`: 118 passed.
  - 4 new tests in `test/booking-passengers.test.js`: passenger rows stored with pairing; invoice/bill lines name each passenger; search by passenger; lines without a passenger keep their description.
  - 5 new tests in `test/visa-groups.test.js`: linked applications share the trip details; one applicant creates no group; a bad applicant saves nothing and is named; Submit all posts one invoice per applicant and skips already-submitted ones; rejecting one leaves the others.
- `npm run test:e2e`: 26 passed, with these changes:
  - New: the booking passenger form, the visa applicants form with Submit all and the list badge, and the compact service invoice (two lines, qty 2 behind ⋯, total AED 205.00).
  - The visa toggle test now runs on the edit form.
  - Axe light and dark is clean.
- Visual check on a throwaway server (temp data dir, port 4391, demo data): new visa with two applicants → group card → Submit all → badges in the list; visa edit form; service invoice created on 4300.
- Migration dry-run on a copy of live `data/accounting.db`: all new columns, `visa_groups` and the counter added, integrity ok, existing bookings and visas list normally.
- Schema change is additive (two columns on each item table, `visa_groups`, `group_id`, one settings counter). The live file was not modified; restart needed.

### Ticket, visa and service invoices print differently — code commit `d3b350d`

Ticket and visa sales already made separate invoices, but every invoice printed the same way: the heading said "Invoice", and a ticket invoice showed no PNR, travel dates or ticket numbers.

- **Heading by source** (`document_kind` on `GET /api/invoices/:id`):
  - **Ticket invoice:** a booking with passenger rows.
  - **Booking invoice:** a booking with no passenger rows, e.g. hotel only.
  - **Visa invoice:** made from a visa.
  - **Cancellation invoice:** carries cancellation charges.
  - **Invoice:** a service invoice.
- **Ticket invoice:**
  - The booking number is in the header.
  - A **Trip details** box shows the route/description, passenger count, PNR and travel → return dates.
  - Each passenger line shows `Ticket <no.>` underneath, taken from that passenger's cost line.
- **Visa invoice:**
  - The visa number and group number (if any) are in the header.
  - The **Visa details** box always shows, also when the applicant is the customer: name, nationality, masked passport and expiry, country, visa type, duration and reference.
  - "Paid by <customer>" appears only when the applicant is someone else.
- **Terms column:** booking and visa invoices used to repeat the destination or visa details there. They now show "Payment due by …", because the new boxes carry those details.
- **What is not printed:** supplier cost and margin, the full passport number and the date of birth.
- **What does not change:** accounting, numbering (`INV-YYYY-####`), payments and statements.
- **Page header fix:** the invoice title no longer squeezes into a narrow column when there are many action buttons; the buttons wrap instead.

Key files: `server/services/invoices.js` (`attachBookingDetails`, `documentKind`, visa group number), `public/js/views/invoice-detail.js`, `public/css/styles.css`, `test/invoice-layout.test.js` (new), `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 163 JavaScript files syntax OK.
- `npm test`: 122 passed. 4 new tests in `test/invoice-layout.test.js`:
  - ticket kind with trip fields and per-passenger ticket numbers, and no cost in the response;
  - booking kind for a hotel-only booking;
  - visa kind with the application and group number and a masked passport;
  - cancellation and service kinds.
- `npm run test:e2e`: 27 passed, including a new test of the ticket, visa (customer as applicant) and service invoice pages. Axe light and dark is clean.
- Visual check on a throwaway server (temp data dir, port 4391, demo data):
  - a two-passenger ticket invoice at desktop and 375px phone width, with no horizontal scroll;
  - a visa invoice for the customer and one for a visitor;
  - the header with seven actions.
- No schema change. The live file was not modified; restart needed.

### Payment column, confirm preview, amount in words, receipt voucher, share by email/WhatsApp — code commit `1673f19`

- **Payment column** on the booking and visa lists:
  - Shows **Paid / Partial / Unpaid / Overdue** from the job's invoice, with "AED … due" under partial, unpaid and overdue.
  - Drafts show *Not invoiced*; cancelled and rejected jobs show "—".
  - Server: shared `jobs.JOB_INVOICE_COLUMNS` and `jobs.jobPaymentStatus()`. The booking and visa queries join the invoice and return `payment_status` and `payment_balance_cents` in the list and detail payloads.
- **Preview before posting.** **Confirm & post** (booking) and **Submit & post** (visa) now show a "This will post" panel:
  - the customer invoice with its amount;
  - one supplier bill per supplier;
  - for a prepaid portal supplier, whether the wallet pays it (balance before → after) or how much stays payable;
  - the margin.
  - Wallet balances are fetched fresh when the dialog opens.
  - `confirmDialog` gained a `preview` option, reusing the void-preview panel.
- **Amount in words** on every invoice, e.g. "UAE Dirhams Seven Hundred Thirty Only", with fils. The helper is `public/js/amount-words.js`.
- **Receipt voucher:**
  - Each payment on an invoice has a print button that opens `#/receipts/<payment id>`, using the existing payment number (PMT-…).
  - It shows: received from, amount in figures and words, against invoice, booking/visa, method, reference, cheque details, account received into, any refund, invoice total, invoice balance now, and signature lines.
  - A voided payment shows a Void badge.
  - New endpoint `GET /api/invoices/payments/:paymentId/receipt`.
- **Share** (sent and paid invoices):
  - Opens an editable message: greeting, invoice title and number, booking/visa, date, total, and either amount due or "fully paid".
  - Buttons: **Email** (`mailto:` to the customer's email), **WhatsApp** (`wa.me`; local UAE numbers `05…` become `9715…`, and `00…` is stripped) and **Copy text**.
  - Ledgerly sends nothing itself; the window says to attach the PDF with Print → Save as PDF.
  - Helpers are in `public/js/share-links.js`. New `send` and `mail` icons.

Key files:
- Server: `server/services/jobs.js`, `server/services/bookings.js`, `server/services/visas.js`, `server/services/invoices.js`, `server/routes/invoices.js`.
- Frontend: `public/js/ui.js`, `public/js/amount-words.js` (new), `public/js/share-links.js` (new), `public/js/views/receipt.js` (new), `public/js/app.js`, `public/js/views/invoice-detail.js`, `public/js/views/job-modals.js`, `public/js/views/booking-detail.js`, `public/js/views/visa-detail.js`, `public/js/views/bookings.js`, `public/js/views/visas.js`, `public/css/styles.css`.
- Tests: `test/collections.test.js` (new), `test/e2e/browser.test.js`.
- Docs: `README.md`.

Verification:

- `npm run check`: 167 JavaScript files syntax OK.
- `npm test`: 128 passed. 6 new tests in `test/collections.test.js`:
  - booking payment status through not invoiced → unpaid → partial → paid;
  - overdue, and cancelled shows none;
  - visa partial, and rejected shows none;
  - receipt voucher data and the 404 case;
  - amount in words;
  - WhatsApp number forms, mailto and the message text.
- `npm run test:e2e`: 28 passed.
  - New test: Not invoiced → confirm preview names the supplier bill and AED 130.00 margin → Unpaid → payment → amount in words → Share links (`mailto:`, `wa.me`) → receipt voucher (AED 300.00, words, balance AED 430.00) → list shows "Partial AED 430.00 due".
  - The receipt page is added to the axe audit, which is clean in light and dark.
- Visual check on a throwaway server (temp data dir, port 4391, demo data): booking list payment column, confirm preview on a draft booking, invoice amount in words, Share window and receipt voucher.
- No schema change. The live file was not modified; restart needed.

### Cancelled sales stay on their day in the DSR and statement — code commit `d8d99df`

Before this change, cancelling a booking or visa voided its invoice. The DSR and the customer statement then dropped the original sale: a DSR printed for the sale day changed later, and the customer's history vanished. The ledger was already right: the sale was on its day and the reversal on the cancellation date.

- **DSR:**
  - The original sale stays on its own day with its original sale, cost and paid amounts. It is marked **Cancelled** with the date and a link to the cancellation note.
  - A red **cancellation line** on the cancellation date has:
    - sale = charges − original sale;
    - cost = − supplier credits raised by the cancellation;
    - paid = amount kept as charges − amount originally received;
    - balance = any open charges invoice.
  - The two lines net to the old result: charges less retained cost.
  - The line names the cancellation (CNC-…), shows "Reverses AED … sale · charges AED … · supplier credit …", and links to the cancellation note. It used to link to `#/invoices/<cancellation id>`, which was wrong.
- **Customer statement:**
  - A cancelled invoice and its payments stay on their own dates; the invoice shows "Cancelled · CNC-…".
  - On the cancellation date: **Booking or visa cancelled** (credit, the invoice total reversed) and **Cancellation charges** (debit, the part taken from money received).
  - Any charges invoice follows the cancellation line.
  - Then **Refund issued** for a cancellation refund, or **Refund kept as credit** (debit) when the money becomes a credit note. Applying that credit later shows as **Credit applied**, as before.
  - The running balance shows what the customer owes or is owed.
- **Mistake voids** (e.g. a duplicate service invoice) stay out of both.
- **Tests:** three DSR assertions in `test/cancellations.test.js` pinned the old cancel-day figures. They now check the sale-day line, the cancellation line and their net, which equals the old figures.

Key files: `server/services/reports/daily-sales.js`, `server/services/statements.js`, `public/js/views/reports/daily-sales.js`, `public/js/views/statement.js`, `public/css/styles.css`, `test/cancellation-history.test.js` (new), `test/cancellations.test.js`, `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 168 JavaScript files syntax OK.
- `npm test`: 134 passed. 6 new tests in `test/cancellation-history.test.js`:
  - full statement sequence with refund;
  - a statement for the sale period is unchanged after a later cancellation;
  - credit-note route;
  - charges invoice after the cancellation;
  - DSR sale-day line plus cancellation line and net totals;
  - a mistake void stays out.
- `npm run test:e2e`: 29 passed. New test: DSR shows the sale as Cancelled and the red cancellation line; statement titles read Invoice raised → Payment received → Booking or visa cancelled → Cancellation charges. Axe light and dark is clean.
- Visual check on a throwaway server (temp data dir, port 4391, demo data): DSR (12 Oct sale marked Cancelled, 27 Oct cancellation lines) and the Aisha Khan statement (balance 3,080 → 2,590 after the unpaid invoice was reversed).
- No schema change. The live file was not modified; restart needed.

### New DSR layout: counter-style sections A–H — code commit `e213a1a`

Built from the sample DSR the user shared (Cozmo, 9 Jan): sales lists by type with Cash / Card / Credit columns, a refund list, money paid out, and a cash summary. The staff column and visa security deposit are left out for now; staff needs login (Phase 2).

- **A. Header:** company, period, "Amounts in AED · printed <date time>". Prints on A4 landscape (`@page dsr`).
- **B. Ticket & booking sales**, one row per booking invoice:
  - invoice no. with date and time;
  - booking no.;
  - customer, passengers with ticket nos. and remarks (invoice note);
  - PNR / route;
  - Fare, Fee, Total;
  - Cash / Card / Bank / Other / Credit.
  - Cancelled sales show the Cancelled badge and the CNC link.
- **C. Visa sales:** applicant ("Paid by …" when different), country / type, visa fee, fee, total and the same settlement columns.
- **D. Service income:** description, total and settlement.
- **E. Cancellations & refunds:**
  - cancellations on their date: sale reversed, charges kept, supplier credit, net sale;
  - every customer refund paid in the period, with what it was against and the method.
- **F. Money collected for older invoices & advances:** payments in the period against invoices from earlier days (linking to the receipt voucher), and customer advances.
- **G. Money paid out:** ledger outflows from 1000 / 1010 by source type.
- **H. Summary:**
  - Sales by type and total;
  - Collected by mode (cash, card, bank, total received, advance/credit used, on credit, refunds paid);
  - Cash and Bank as opening + in − out = closing.
- **Settlement columns** show how each sale stood at the end of the period. Payment method maps to the column: Cash; Credit card → Card; Bank transfer or Cheque → Bank. Advances and credit notes go to Other; whatever is still unpaid is Credit (zero for a cancelled sale).
- **Show profit** switch adds cost and margin columns and the summary margin. It is off by default, so printed copies for staff carry no profit, and is remembered per computer.
- Server: new `server/services/reports/dsr-sections.js` adds `sections` to `GET /api/reports/daily-sales`. The existing `days` and `totals` are unchanged.

Key files: `server/services/reports/dsr-sections.js` (new), `server/services/reports/daily-sales.js`, `public/js/views/reports/daily-sales.js`, `public/js/views/reports.js`, `public/css/styles.css`, `test/dsr-sections.test.js` (new), `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 170 JavaScript files syntax OK.
- `npm test`: 140 passed. 6 new tests in `test/dsr-sections.test.js`:
  - method mapping;
  - a ticket row with passengers, ticket nos., fare/fee/total, cash + card + credit split and cost/margin;
  - visa and service sections;
  - collections for an older invoice and an advance;
  - cash and bank reconcile: cash in = cash settled + cash collected, bank in = bank + card + bank collected, closing = opening + in − out; supplier payment in money out; sales totals;
  - a cancellation and its cash refund in section E, with the visa still on its sale day marked cancelled.
- `npm run test:e2e`: 30 passed.
  - New test: all sections render; a service sale shows 300.00 total, 100.00 cash, 200.00 credit; profit is hidden by default and appears with the switch; the summary shows the cash position.
  - The cancellation E2E test is updated for section E.
  - Axe light and dark is clean.
- Visual check on a throwaway server (temp data dir, port 4391, demo data):
  - at 1500px, every table fits with profit off; with profit on, the ticket table scrolls inside its box;
  - summary boxes checked;
  - at 375px phone width there is no page-level horizontal scroll.
  - Print preview was not checked in a browser.
- No schema change. The live file was not modified; restart needed.

### Visa security deposit engine — code commit `6373554`

A refundable visa security deposit is the customer's money, not a sale. This adds a full engine for it.

- **Accounts:** **1460 Deposits with Suppliers**, **2600 Visa Security Deposits Held** and **4340 Forfeited Deposit Income**.
  - Added to the default chart and adopted as system accounts by migration.
  - 1460 and 2600 are control accounts, so manual journals cannot post to them.
  - The codes were checked free on a copy of the live database.
- **Data:**
  - `visa_deposits` (`DEP-YYYY-####`, new settings counter `next_deposit_number`) and `visa_deposit_events`.
  - New columns `refunds.deposit_id` and `payments.deposit_id`.
  - Balances are always worked out from the active events.
- **Steps** (`server/services/visa-deposits.js`, routes under `/api/visa-deposits`):
  - Take deposit: Dr cash/bank, Cr 2600.
  - Pay to supplier: Dr 1460, Cr cash/bank.
  - Supplier returned, with an optional deduction the customer bears: Dr cash/bank net, Dr 2600 deduction, Cr 1460 gross.
  - Refund: Dr 2600, Cr cash/bank, plus a customer refund row.
  - Use for invoice: Dr 2600, Cr 1100, as a "Deposit applied" payment.
  - Forfeit, with a reason: Dr 2600, Cr 4340 when we keep it, or Cr 1460 when the supplier kept it.
  - Void latest step (remarks): reverses its entry, voids the refund or payment, and voids the deposit when it is the first step.
- **Guards:**
  - Money still with the supplier cannot be refunded, used or forfeited by us until the supplier return is recorded.
  - Amounts are capped at what is in hand or held.
  - No new deposit on a cancelled or rejected visa.
  - A step cannot be dated before the deposit.
- **Visa form:** a **Sec. deposit** column per applicant. When a deposit is entered, "Deposit received by / into" appears; the deposit is shown under the totals as "not a sale". `POST /api/visas/groups` records each applicant's deposit in the same transaction.
- **Visa page:** a **Security deposit** card with received / with supplier / refunded / used / forfeited, the amount still held, the history, and buttons for each step.
- **DSR:**
  - The visa row has a **Sec. deposit** column, and the money received for it counts in cash / card / bank.
  - Deposits for visas not sold in the period go under *Money collected*.
  - Deposit refunds appear in section E ("Visa deposit DEP-…"), with a new "Visa deposits forfeited or deducted" table.
  - A summary box shows received, refunded, forfeited/deducted and still held.
  - Ledger flow labels are added for the deposit source types.
- **Customer statement:** a separate **Security deposits held for you** section with its own running balance, never part of the amount due.
- **Reports → Visa deposits:** a register showing still held or all deposits, with 2600 / 1460 / in-hand totals, *refund due* (cancelled or rejected visa) and *held over 90 days* flags.
- **Ledger checks:** two new checks, 2600 against deposits still held and 1460 against deposits with suppliers. The dashboard now has 10 checks.
- **Demo reset and JSON export** include the new tables.

Key files:
- Server: `server/services/visa-deposits.js` (new), `server/routes/visa-deposits.js` (new), `server/schema.js`, `server/migrations.js`, `server/default-accounts.js`, `server/accounting.js`, `server/services/numbering.js`, `server/services/visas.js`, `server/services/reconciliation.js`, `server/services/statements.js`, `server/services/reports/dsr-sections.js`, `server/routes/reports.js`, `server/routes/index.js`, `server/services/demo.js`, `server/routes/admin.js`.
- Frontend: `public/js/views/visa-deposit-card.js` (new), `public/js/views/reports/visa-deposits.js` (new), `public/js/views/visa-group-form.js`, `public/js/views/visa-detail.js`, `public/js/views/reports/daily-sales.js`, `public/js/views/reports.js`, `public/js/views/statement.js`, `public/css/styles.css`.
- Tests: `test/visa-deposits.test.js` (new), `test/phase3.test.js`, `test/e2e/browser.test.js`.
- Docs: `README.md`.

Verification:

- `npm run check`: 175 JavaScript files syntax OK.
- `npm test`: 149 passed. 9 new tests in `test/visa-deposits.test.js`:
  - system accounts;
  - held, not revenue, full refund;
  - supplier route with a deduction, then refund, with the refund blocked while the supplier holds the money;
  - use for invoice;
  - forfeit to us (4340) and to the supplier (1460);
  - voiding steps one at a time;
  - limits and cancelled-visa guard;
  - deposits entered with a visa group;
  - DSR deposit column, cash and summary, refund in section E, and the statement deposit section kept apart from the invoice balance.
  - The 2600 and 1460 ledger checks match after every step.
  - `test/phase3.test.js` now lists the two new checks.
- `npm run test:e2e`: 31 passed.
  - New test: deposit column in the new-visa form (not in the margin) → card shows 4,000 held → refund 1,500 → 2,500 held → register row → ledger checks match.
  - The dashboard check count is updated to 10.
  - The register page is added to the axe audit, which is clean in light and dark.
- Visual check on a throwaway server (temp data dir, port 4391, demo data with two deposits):
  - deposit card (to supplier, returned less 500, 3,500 held);
  - today's DSR (deposits in *Money collected*, paid to supplier in *Money paid out*, summary box 6,000 received / 1,000 forfeited or deducted / 5,000 held; cash and bank add up; every table fits);
  - deposit register.
- Migration dry-run on a copy of live `data/accounting.db`: the three accounts were added as system accounts, both tables created, integrity ok, all 10 ledger checks match. The live file was not modified; restart needed.
- Not done yet: paying a deposit to the supplier from a prepaid portal wallet (cash or bank only for now).

### Audit fixes F1–F12 (OpenCode audit of 2026-10-28) — code commit `8995174`

OpenCode ran a full read-only audit at `f6db38a`. All 12 findings were confirmed before fixing: 8 reproduced on a temp database, 4 confirmed in the code.

- **F1 (High) — DSR section F was empty on days with no sales.** With no sale invoices, the "exclude this period's sales" filter became `NOT IN (NULL)`, which hides every row. The filter is now added only when there are sales.
- **F2 (High) — voiding a deposit-funded payment desynced 2600.** `deleteInvoicePayment` now refuses a payment made from a visa deposit, with a message pointing to the deposit card. This also covers voiding the invoice, which voids its payments. The deposit card's "Void latest step" passes `fromDeposit` and still works.
  - On the invoice page, such payments show "Paid from visa deposit SD-… · undo it on the visa's deposit card" and have no Void button.
  - They are not cash-refundable from the invoice (`refundable_cents` is 0).
- **F3 (High) — deposit refunds were counted twice on the customer statement.** The general refund branch now excludes `deposit_id`. Deposit refunds only appear in the deposit section.
- **F4 (Medium) — deposit refund page.** It showed "Invoice —" with `#/invoices/null`, and its Void always failed.
  - It now shows source "Visa security deposit SD-…", linking to the visa.
  - "Remaining refundable" excludes money used for invoices, forfeited or deducted.
  - The Void button is replaced by a note to use the deposit card.
  - `voidRefund` refuses deposit refunds with the same guidance.
- **F5 (Medium) — an earlier period's DSR changed after a later cancellation.** A sale now counts as cancelled in a DSR only when the cancellation date is on or before the period end. Credit, balance, status and the Cancelled badge for an earlier period stay as they were. The sale-day cost still includes cost later credited by the cancellation, since that credit belongs to the cancellation line.
- **F6 (Low)** — the statement deposit table is wrapped in `.table-wrap`, so there is no page-level horizontal scroll at 375px.
- **F7 (Low)** — `numbering.js` declared `deposit` twice, once for visa deposits and once for cash deposits. Visa security deposits now use their own series, `visa_deposit` / `SD-YYYY-####`, with counter `next_visa_deposit_number`; `DEP-` stays the cash deposit series. Live data has no visa deposits yet.
- **F8 (Low)** — `reverseEntry` never dates a reversal before the entry it reverses. Voiding a future-dated document today no longer makes earlier as-of balances negative. This one central change covers every void.
- **F9 (Low)** — audit log labels added: "Visa security deposit", "Created", "Forfeit".
- **F10 (Low)** — a group applicant error is prefixed once: "Applicant 2: Enter the applicant name".
- **F11 (Low)** — indexes added on `invoice_items.invoice_id`, `bill_items.bill_id`, `invoices.booking_id`, `invoices.visa_id`, `bills.booking_id` and `bills.visa_id`.
- **F12 (Low)** — README lists of control accounts and ledger checks now include 2600 and 1460.
- **Not changed (product decision):** a partly paid invoice past its due date shows **Overdue**, not Partial; the amount due is still shown.

Key files:
- Server: `server/services/reports/dsr-sections.js`, `server/services/reports/daily-sales.js`, `server/services/statements.js`, `server/services/invoices.js`, `server/services/refunds.js`, `server/services/visa-deposits.js`, `server/services/numbering.js`, `server/accounting.js`, `server/migrations.js`, `server/services/demo.js`, `server/services/visas.js`.
- Frontend: `public/js/views/invoice-detail.js`, `public/js/views/refund-detail.js`, `public/js/views/statement.js`, `public/js/views/audit-logs.js`.
- Tests: `test/audit-fixes.test.js` (new), `test/cancellations.test.js`, `test/dsr-sections.test.js`, `test/visa-deposits.test.js`, `test/e2e/browser.test.js`.
- Docs: `README.md`.

Verification:

- `npm run check`: 176 JavaScript files syntax OK.
- `npm test`: 158 passed. 9 new tests in `test/audit-fixes.test.js`, one per finding: F1, F2, F3, F4, F5, F7, F8, F10, F11.
  - Four existing assertions now follow the as-of-period rule (F5): the sale-day report is unchanged, and a report covering the cancellation marks it cancelled.
  - One assertion now expects the SD prefix.
- `npm run test:e2e`: 31 passed. The deposit test now also checks:
  - the deposit refund page (note, link to the visa, no Void) for F4;
  - a statement with deposits at 375px with no horizontal scroll, for F6.
  - Axe light and dark is clean.
- Visual check on a throwaway server (temp data dir, port 4391, demo data):
  - deposit-funded payment on an invoice (note, no Void);
  - deposit refund page;
  - audit log labels.
  - Found and fixed while checking: the refund page's remaining refundable amount ignored the part of the deposit used for the invoice.
- Migration dry-run on a copy of live `data/accounting.db`: the new counter and six indexes were added, integrity ok, all 10 ledger checks match. The live file was not modified; restart needed.

### UI/UX cleanup — simpler navigation, Today box, summary strips, phone layout — code commit `03460d2`

The goal was to make the app friendlier for everyday staff work. Accounting, data, reports and printouts do not change.

**Phase 1 — everyday screens**
- **Sidebar:**
  - Reorganised from 9 groups / 22 items into: Dashboard; Travel (Bookings, Visas); Sales (Invoices, Customers); Money back (To settle, Cancellations, Refunds, Credit notes, Customer balances); Suppliers (Suppliers, Bills & expenses, Supplier credits, Portals & wallets); Reports.
  - **More** starts closed and holds Banking, Bank reconciliation, Cheques, Compliance, Journal, Opening balances, Chart of accounts, Audit log and Settings.
  - Groups fold on click and are remembered (`ledgerly.nav.groups` in localStorage).
  - Landing on a page inside a folded group opens that group.
- **Dashboard:**
  - A new **Today** box lists overdue invoices, money to give back (settlement queue), visa deposits to refund (cancelled or rejected visa), overdue bills, draft bookings and draft visas. Each is a link with its count and amount. The data comes from a new `todo` block on `GET /api/reports/dashboard`.
  - Eight summary tiles in two rows; "Active bookings" was folded into the booking margin tile.
  - Ledger checks are one line ("All 10 checks match") that opens the table. It opens by itself when a check does not match.
- **Booking, visa and invoice pages:**
  - A **summary strip** at the top: status, customer, total, paid, balance (red when due), margin (booking and visa) or due date (invoice).
  - The main step stays as a button: Confirm / Submit / Send & post / Record payment, plus Approve / Issue / Reject and Mark travelled. Booking and visa pages link to their invoice with "Record payment" when money is due.
  - All-list link, Print, Audit chain, Cancel / Void, credit note and cancellation links move into a **More ⋯** menu. It closes on a choice, an outside click or Escape. Items keep their `data-action`, so existing handlers work.
- **Wording:** "Vendor" becomes **Supplier** across screens, including the list, forms, bills, cheques, compliance, aging and settings. Routes and the API are unchanged.

**Phase 2 — tidier details**
- Account-code columns on booking and visa documents are hidden unless switched on with **More → Show or hide account codes**, which is remembered per browser.
- **Today** and **This month** quick-date buttons on every list date filter. The statement keeps its own presets.
- The internal-notes box is smaller ("Staff only · not printed").

**Phase 3 — phones**
- A bottom **tab bar** (Home, Bookings, Visas, Invoices, More) at ≤900px. More opens the full sidebar.
- The bookings, visas and invoices lists become **cards** at ≤680px. Cells are labelled from their column headers automatically, so each figure reads clearly.
- Bigger touch targets: buttons and inputs at least 40–42px, and 16px input text so phones do not zoom in.
- Header buttons keep their labels on phones; they used to show bare "+" icons.

**Fixed during the work:** a constant name clashed with an existing one (`NAV_STATE_KEY`) and stopped the app loading. E2E caught it; `npm run check` did not, because it only checks each file's syntax.

Key files:
- Frontend: `public/js/app.js`, `public/js/ui.js`, `public/js/views/dashboard.js`, `public/js/views/booking-detail.js`, `public/js/views/visa-detail.js`, `public/js/views/invoice-detail.js`, `public/js/views/bookings.js`, `public/js/views/visas.js`, `public/js/views/invoices.js`, `public/js/views/statement.js`, `public/js/views/parties.js`, plus the supplier wording in `bills.js`, `bill-detail.js`, `cheques.js`, `supplier-credits.js`, `portals.js`, `refund-modal.js`, `settings.js`, `compliance/modal.js`, `reports/aging.js`; and `public/css/styles.css`.
- Server: `server/services/reports/dashboard.js`.
- Tests: `test/e2e/browser.test.js`.
- Docs: `README.md`.

Verification:

- `npm run check`: 176 JavaScript files syntax OK.
- `npm test`: 158 passed.
- `npm run test:e2e`: 32 passed.
  - New test: More group folded and opening; Suppliers label; Today links; summary strip; account codes hidden then shown from More; More closes after a choice; This month quick date; at 375px, the tab bar is active on Bookings, cells are labelled, there is no horizontal scroll, and More opens the sidebar.
  - Existing tests open the More menu where Void, Print or Audit chain moved (`clickPageAction`).
  - The ledger checks test opens the folded card first.
  - Axe light and dark is clean.
- Visual check on a throwaway server (temp data dir, port 4391, demo data):
  - desktop dashboard (Today box, 8 tiles, one-line checks);
  - booking page (strip, open More menu, no account codes);
  - at 375px: bookings cards with the tab bar, dashboard Today box, labelled header buttons, invoice page with strip; no horizontal scroll.
- No schema change. The live file was not modified; restart needed.

### Quiet transitions (patterns adapted from transitions.dev) — code commit `b25afb6`

The user asked whether to add the transitions.dev library. The decision was to add five subtle effects written in our own CSS, and not to install the library, its CLI, agent skill or Refine tool. Those would bring outside code, an injected script and a sign-in into a local app that runs on live data, and the library's flashy effects (such as blurred number flips) do not suit money. The licence allows using the patterns in our own project.

1. **More menu** opens from its button: a 160ms fade/scale from the top right.
2. **Panel reveal** (220ms fade/slide) when "More details", the ledger checks line or a sidebar group opens.
3. **Success check:** the ✓ in a success toast pops and draws itself after Confirm / Submit / Record payment and other successful saves.
4. **Shake on a wrong entry:** when a form is refused, the error message and the first empty required field give a small shake. The field is marked `aria-invalid` with a red outline until you type in it. Implemented with a new `replayAnimation()` helper in `ui.js`.
5. **Page change:** a gentle 220ms fade/slide as each page appears.

- Shared timing tokens `--t-fast` and `--t-base`, plus an ease-out curve. Amounts are never animated.
- **Reduced motion:** every effect is off when the system asks for reduced motion (`prefers-reduced-motion: reduce`), and none run in print.

Key files: `public/css/styles.css`, `public/js/ui.js`, `public/js/app.js`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 176 JavaScript files syntax OK.
- `npm test`: 158 passed.
- `npm run test:e2e`: 33 passed.
  - New test: no motion under the suite's reduced-motion setting; with motion allowed, pages use `t-page`, the More menu uses `t-menu-in`, and a refused form marks the empty customer field `aria-invalid`.
  - Axe light and dark is clean.
- Visual check on a throwaway server (temp data dir, port 4391, demo data, motion on): new service invoice saved with no customer shakes and outlines the Customer field and shows "Choose a customer".
- No schema change. The live file was not modified; restart needed.

### Phone menu: "More" turns into "Close" (⋮ → ✕) — code commit `5093a78`

The user asked for a hamburger transition. transitions.dev has no dedicated one; the closest is its "Icon swap" pattern.

- **First try:** swap ☰ → ✕ on the header menu button. E2E showed that on a phone the open sidebar (248–262px from the left) covers that button, so the ✕ would never be seen or tapped. Reverted.
- **Final:** the **More** button in the phone tab bar becomes **Close** with a ✕ while the sidebar is open, using a 160ms scale/rotate/blur icon swap. Tapping it closes the sidebar. The tab bar sits above the sidebar and the dark overlay (z-index 45 vs 40 / 35), so the button stays visible on the right.
- `aria-expanded` and `aria-label` ("Open menu" / "Close menu") stay in step through `syncMenuState()`.
- Off for reduced motion. The tab bar is not printed.

Key files: `public/js/app.js`, `public/css/styles.css`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 176 JavaScript files syntax OK.
- `npm test`: 158 passed.
- `npm run test:e2e`: 33 passed. The motion test now also checks at 375px: More shows ⋮; tapping it gives `aria-expanded=true`, the ✕ icon and "Close"; tapping again closes the sidebar and brings ⋮ back.
- Visual check at 375px on a throwaway server (temp data dir, port 4391, demo data): the sidebar opens and the tab bar shows ✕ Close.
- Minor note for later: at phone width the scrollable invoice item table (`.doc-items-wrap`) is not keyboard-focusable, which axe flags at 375px. Desktop axe is clean.
- No schema change. The live file was not modified; restart needed.

### Hamburger ☰ → ✕ at the top of the phone sidebar — code commit `5a8d57e`

The user wanted the hamburger itself to animate. On phones the header ☰ is covered by the open sidebar, so the hamburger now also appears at the **top-right of the open sidebar**.

- As the sidebar opens it turns **☰ → ✕**: the ☰ rotates out and the ✕ rotates in with a light blur, 220ms. Tapping it closes the sidebar.
- It is hidden on desktop. The brand gets right padding so the two do not overlap.
- With reduced motion it simply shows ✕.
- The tab bar's More → Close (previous entry) stays.

Key files: `public/index.html`, `public/js/app.js`, `public/css/styles.css`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 176 JavaScript files syntax OK.
- `npm test`: 158 passed.
- `npm run test:e2e`: 33 passed. The motion test now also checks at 375px: the sidebar hamburger is visible when open; under reduced motion it shows ✕; with motion it uses `t-burger-in`; tapping it closes the sidebar.
- Visual check at 375px on a throwaway server (temp data dir, port 4391, demo data): ✕ in the top-right of the open sidebar next to the Ledgerly brand.
- No schema change. The live file was not modified; restart needed.

### Desktop hamburger ☰ ↔ ← — code commit `cd1d857`

On desktop the ☰ button hides and shows the sidebar, but its icon never changed. The user chose ☰ ↔ ← over ☰ ↔ ✕: the sidebar is open most of the time, and a calm ← reads as "hide sidebar" without an ✕ on every page.

- The header icon is now three SVG lines. At ≥901px, while the sidebar is shown, the top and bottom lines fold into the head of a **←** (rotate ±45°, scale 0.53, 220ms). When the sidebar is hidden they open back into **☰**.
- Driven by the button's existing `aria-expanded`.
- Phones keep the plain ☰ in the header (the sidebar covers it there) and use the ✕ inside the sidebar.
- Off for reduced motion.

Key files: `public/index.html`, `public/css/styles.css`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 176 JavaScript files syntax OK.
- `npm test`: 158 passed.
- `npm run test:e2e`: 33 passed. The motion test now also checks at 1440px: the top line is transformed (arrow) while expanded, untransformed (☰) after hiding, and expanded again after a second click.
- Visual check at 1400px on a throwaway server (temp data dir, port 4391, demo data): ← next to the page title with the sidebar open, ☰ with it hidden.
- No schema change. The live file was not modified; restart needed.

### IFRS wording across reports, accounts and screens — code commit `192f7ee`

The user asked for accounting-standard wording. The rule applied: proper IFRS terms in reports and on accounting screens; on staff screens, the same terms kept short. Sources checked: IAS 1 (presentation and line items; IAS 1 allows label changes), IFRS 15 (contract liabilities, refund liabilities, trade receivables, principal vs agent) and the FTA tax invoice / tax credit note rules.

- **Statement of Profit or Loss** (was Income Statement):
  - Revenue → **Cost of sales** → **Gross profit** → **Operating expenses** → **Profit (or Loss) for the period**.
  - `incomeStatement` adds `cost_of_sales`, `operating_expenses`, `cost_of_sales_total_cents`, `gross_profit_cents`, `operating_expenses_total_cents` and `profit_cents`. The old fields are kept.
  - Cost of sales is every expense account of subtype `cogs`. **5120 is moved from operating expense to cost of sales**, alongside 5000 and 5100. The label "Cost of goods sold" becomes "Cost of sales".
- **Statement of Financial Position** (was Balance Sheet): the unclosed result reads "Profit for the period (not yet closed to retained earnings)". Report tabs read "Profit or loss" and "Financial position".
- **Account names:**
  - 1100 Trade Receivables, 1200 Prepayments, 1400 Advances to Suppliers, 1460 Refundable Deposits Paid.
  - 2000 Trade Payables, 2400 Contract Liabilities (Customer Advances), 2500 Refund Liabilities, 2600 Refundable Security Deposits Held.
  - 4300 Service Fee Income, 4330 Cancellation Fee Income.
  - 5000 / 5100 / 5120 Cost of Sales – Air Tickets / Hotels & Tours / Visas.
  - A migration renames an account only when it still has the old default name; a name the user changed is kept. The old "Cost of Goods Sold" → 5000 rename now goes straight to the new name.
  - `ensureRequiredAccount` uses the new names.
  - The same names replace the old ones in screen hints, server messages, previews and the README (30 files).
- **Statement of account:** columns **Debit / Credit**; balance label **Balance due** (customer) / **Balance payable** (supplier).
- **Gross profit wording** (was "Margin" / "Profitability"):
  - Booking and visa forms, pages and lists; summary strips; confirm preview; the DSR column, summary and switch ("Show cost & gross profit").
  - The dashboard tiles "Booking / Visa gross profit"; the report tabs "Booking / Visa gross profit"; "Gross margin %".
- **Dashboard:** Cash in hand / Cash at bank, Trade receivables, Trade payables, "Profit for the month".
- **Settlements:** the menu item and page title both read "Settlements".
- **"Post" kept** as the standard ledger term.
- **Help lines:**
  - Void dialog: "Void is for a mistake … if a customer cancelled, use Cancel".
  - Cancellation form: "Cancel is for a customer cancellation (for a mistake, void instead)".
  - Draft delete: "Delete is only for drafts".
- **Vouchers:** a customer refund prints as **Payment voucher · customer refund**; a supplier refund as **Receipt voucher · supplier refund**.
- **For the accountant (not changed):** under IFRS 15 an agency acting as agent reports ticket revenue net (commission or markup). Ledgerly records gross sales with cost of sales. Profit is the same; revenue differs.

Key files:
- Server: `server/default-accounts.js`, `server/migrations.js`, `server/services/reports/financials.js`, plus the account names in `server/services/*`.
- Frontend: `public/js/views/reports/financials.js`, `public/js/views/reports.js`, `public/js/views/statement.js`, `public/js/views/dashboard.js`, `public/js/views/settlement-queue.js`, `public/js/views/customer-balances.js`, `public/js/app.js`, `public/js/ui.js`, `public/js/views/cancellation-modal.js`, `public/js/views/refund-detail.js`, `public/js/views/accounts.js`, the booking / visa / DSR / margin views, and `public/css/styles.css`.
- Tests: `test/ifrs-terms.test.js` (new), `test/credit-refunds.test.js`, `test/e2e/browser.test.js`.
- Docs: `README.md`.

Verification:

- `npm run check`: 176 JavaScript files syntax OK.
- `npm test`: 161 passed. 3 new tests in `test/ifrs-terms.test.js`:
  - the new names, with 5000 / 5100 / 5120 as cost of sales;
  - an old default name is renamed on start, a custom name is kept, and 5120 moves to cogs;
  - P&L revenue 1,000 − cost of sales 800 = gross profit 200 − rent 50 = profit 150, with the right accounts in each section; the financial position shows "Profit for the period".
- `npm run test:e2e`: 33 passed. Five assertions now expect the new wording: Settlements, Debit/Credit, Gross profit in the confirm preview, the DSR profit column and the summary strip.
- Migration dry-run on a copy of live `data/accounting.db`: all 13 accounts still had their default names and were renamed; 5120 moved to cost of sales; integrity ok; all 10 ledger checks match. P&L for 2026: revenue 700.00, cost of sales 569.00, gross profit 131.00, profit 131.00.
- Visual check on a throwaway server (temp data dir, port 4391, demo data): the Statement of Profit or Loss with cost of sales and gross profit.
- No schema change (data only). The live file was not modified; restart needed.

### Reports section simplified — code commit `a84c7e2`

The reports page had a strip of 10 tabs with accounting names and the same date fields everywhere.

- **Reports home** (`#/reports`): cards in three groups, each with an icon and one line explaining it.
  - **Daily work:** Daily sales, Who owes us (trade receivables aging), Visa deposits.
  - **How the business is doing:** Profit or loss, Booking gross profit, Visa gross profit.
  - **For your accountant:** Financial position, Trial balance, What we owe suppliers (trade payables aging), Portal wallets.
- **Each report:**
  - The page title is the report's proper name (e.g. Statement of Profit or Loss), with its one-line explanation as the subtitle.
  - An **All reports** button and Print are in the header. The tab strip is gone.
- **Quick periods:**
  - Date-range reports: **Today, This month, Last month, This year**, then From / To.
  - Single-date reports: **Today, End of last month**, then As of.
  - Reports with no date (Visa deposits, Portal wallets) show no date controls.
  - The chosen quick button is highlighted.
- Report URLs are unchanged, so dashboard and other links still work.

Key files: `public/js/views/reports.js`, `public/css/styles.css`, `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 177 JavaScript files syntax OK.
- `npm test`: 161 passed.
- `npm run test:e2e`: 34 passed.
  - New test: the three groups and 10 cards; opening Profit or loss shows the proper title with no tab strip; This year sets 1 January; Last month sets a date; All reports goes back.
  - The reports home is added to the axe audit, which is clean in light and dark.
- Visual check at 1400px on a throwaway server (temp data dir, port 4391, demo data): the reports home, and Booking gross profit with the quick periods.
- No schema change. The live file was not modified; restart needed.

### Quick expense (paid now) — code commit `0c8c606`

Before this, a small expense already paid took two steps: a bill, then a payment on that bill.

- A **Quick expense** button on Bills & expenses (also in the empty state) opens one form:
  - what it was for, amount and date paid;
  - expense account (default 6900 Other Expenses), paid from (default 1000 Cash) and method (Cash, Credit card, Bank transfer, Cheque with its number, Other);
  - optional supplier, receipt no., and receipt photo or PDF.
- `POST /api/bills/quick-expense` (`createQuickExpense`) creates a received bill and a full payment on the same date, in one transaction:
  - Dr expense / Cr 2000, then Dr 2000 / Cr cash or bank.
  - Trade Payables nets to zero, so the result is Dr expense / Cr cash or bank.
  - Because it is an ordinary bill it voids, appears on the P&L, the DSR "money paid out", the supplier statement and the audit log like any bill.
- With no supplier, a **Sundry (cash expenses)** supplier is created once and reused (reactivated if it was archived).
- The bill note reads "Quick expense · paid now".
- The receipt is uploaded as a bill attachment after saving. If the upload fails, the expense stays saved and a message says to attach the receipt on the bill page.

Key files: `server/services/bills.js`, `server/routes/bills.js`, `public/js/views/quick-expense.js` (new), `public/js/views/bills.js`, `test/quick-expense.test.js` (new), `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 178 JavaScript files syntax OK.
- `npm test`: 164 passed. 3 new tests in `test/quick-expense.test.js`:
  - without a supplier it is paid, on the sundry supplier, with expense up, cash down, 2000 at zero and ledger checks matched; the sundry supplier is reused;
  - with a named supplier, voiding brings the cash back;
  - validation (description, amount, expense account, cash or bank account, cheque number) with nothing half-saved.
- `npm run test:e2e`: 35 passed. New test: Quick expense from the Bills page with AED 45 creates a paid bill on Sundry (cash expenses), paid in cash.
- Visual check at 1400px on a throwaway server (temp data dir, port 4391, demo data): the form with its defaults.
- No schema change. The live file was not modified; restart needed.

### Customer advances: used on confirm, on the statement, recordable from the customer page — code commit `eda817a`

These are the three gaps from the advance review, plus a fourth found while fixing them.

- **Used on confirm / submit:**
  - `confirmBooking`, `submitVisa` and `submitVisaGroup` take `{ apply_advances: true }`, which the screens send. Within the same transaction, `jobs.applyOpenAdvances` applies the job's open advances to the new invoice: oldest first, up to the invoice total, each dated the later of the invoice date and the advance date.
  - The result lists `applied_advances`; the screen shows a message per advance; the confirm preview lists "Paid from advance ADV-… −AED …".
  - Any remaining amount stays as an advance.
  - Without the option (old API callers), nothing changes.
- **On the customer statement:** a new **Advances held for you** section, built from advances (received, credit), "Advance applied" payments (used for invoice X, debit) and advance refunds (debit), with opening and closing held balances. Voided advances, payments and refunds are excluded. It is never part of the amount due. The deposit section's table is reused with its own title and note.
- **Recordable from the customer side:** **Customer balances → customer** has a **Record advance** button for an advance with no booking or visa (new `customer-advance-modals.js`).
- **Found while fixing:** an advance with no job sent Settlements to the customer balance page, which had no way to use or refund it. Each advance row there now has **Use for invoice** (choose an unpaid invoice of the customer) and **Refund**.

Key files: `server/services/jobs.js`, `server/services/bookings.js`, `server/services/visas.js`, `server/routes/bookings.js`, `server/routes/visas.js`, `server/services/statements.js`, `public/js/views/job-modals.js`, `public/js/views/booking-detail.js`, `public/js/views/visa-detail.js`, `public/js/views/statement.js`, `public/js/views/customer-advance-modals.js` (new), `public/js/views/customer-balance-detail.js`, `test/advance-fixes.test.js` (new), `test/e2e/browser.test.js`, `README.md`.

Verification:

- `npm run check`: 180 JavaScript files syntax OK.
- `npm test`: 169 passed. 5 new tests in `test/advance-fixes.test.js`:
  - two advances pay a booking invoice oldest first, with dates and the remainder kept, and ledger checks matched;
  - nothing is applied without the option or to another job's invoice;
  - visa submit and group submit apply their own advances;
  - the statement advances section (received / applied / refunded, a voided one excluded, opening balance) and the amount due unaffected;
  - an advance with no job is used and refunded.
- `npm run test:e2e`: 36 passed.
  - New test: the confirm preview shows "Paid from advance … −AED 200.00" and the invoice is paid 200; Record advance on the customer balance page shows Use for invoice; the statement shows "Advances held for you" with "Advance used to pay invoice".
  - The statement summary test reads the first statement table, because a customer with advances now has two.
- Visual check on a throwaway server (temp data dir, port 4391, demo data): the Record advance button on the customer balance page and the statement.
- No schema change. The live file was not modified; restart needed.

### Simpler customer statement — code commit `27b2edb`

The user found the customer statement too complex. On demo data, Aisha Khan's statement was about 1,980px tall for 13 rows. It is now about 1,480px.

- **One summary line:** Opening · Debit · Credit · **Balance due** with the Settled / Payment due / Credit balance pill. It sits inside the document, so it also prints. It replaces the four KPI cards above the page and the separate balance-due box. On a phone, Opening and Balance due take a full row and Debit / Credit sit side by side.
- **Short rows:** each row shows its title plus one muted line: the first item ("+N more" if there are others), then the due date, method or "Against INV-…". All items, the visa applicant box and the "Service for" traveller box are folded behind a small **Details ▸** button on the row.
- **Show details switch:** in the toolbar, shown only when some row has details. It opens every row and is remembered per browser (`ledgerly.statement.details`). The print follows the switch.
- **Held balances:** **Advances held for you** and **Security deposits held for you** each show as one line with the amount. The history table opens with **History ▸** (a `<details>`). An empty one (AED 0.00 held) is left off the printout; a section with no history at all is not shown.
- **Print:** period controls, Details buttons and the skip link are hidden. Debit / Credit / Balance columns and all amounts are unchanged.
- Supplier statements use the same screen and get the same layout.

Key files: `public/js/views/statement.js`, `public/css/styles.css`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 181 JavaScript files syntax OK.
- `npm test`: 169 passed.
- `npm run test:e2e`: 36 passed, axe clean. Updated tests:
  - The summary test checks that no KPI cards remain, the summary line has 4 parts (Debit, Credit, Balance due), period controls don't print and the summary line does.
  - In the visa applicant test the details are hidden until the row's Details button is clicked; Show details hides the row buttons, survives a reload, and is switched back off.
  - The advances test checks the history table is folded until the summary is clicked.
- Visual check on a throwaway server (temp data dir, port 4391, demo data) at 1400px, 375px (no sideways scroll) and an A4 PDF print.
- No schema change. The live file was not modified; restart needed.

### Bank Charges account and bank debits in Compliance — code commit `377ebe8`

The user wanted the monthly bank account maintenance charges to be a recurring Compliance item. Before this change a recurring bill always made a draft bill that had to be approved and then paid, even though the bank had already taken the money.

- **New account 6700 Bank Charges** (expense, operating_expense). It is added on start through the default chart (`INSERT OR IGNORE`), so the live file gets it on restart. It is not a system account; the name can be changed.
- **Bank debit on recurring bills:**
  - New column `compliance_items.auto_debit_account_id`: an `ensureColumn` migration plus the schema for new files.
  - The form has a checkbox **"The bank takes this amount itself (bank debit)"** with **Debited from** (cash and bank accounts, 1010 by default). When it is ticked, Payment method and the auto-draft option are hidden.
  - `generateBill` with a bank debit creates the bill as `received` and records its payment from that account on the bill date, method "Bank debit". The bill is paid at once: Dr expense · Cr 2000, then Dr 2000 · Cr bank, so in net Dr 6700 · Cr 1010.
  - The log reads "Bill BILL-… recorded as paid by bank debit".
  - A fixed amount is created by **Run due bills**; each due month is recorded on its own date. A variable amount waits; the row button reads **Record debit**, and its form asks for the amount and the "Date debited".
  - The account must be an active cash or bank account. Turning the option off brings back draft bills.
- **"Bank charges" category:** choosing it on a new item fills in 6700 Bank Charges and ticks the bank debit.
- The list shows "Bank debit · Bank Account". The toasts and the callout say "bills created" instead of "draft bills created".
- **Correction to the earlier explanation:** due bills, including bank debits, are created when **Run due bills** is clicked on Compliance. Nothing runs on its own in the background.

Key files: `server/default-accounts.js`, `server/migrations.js`, `server/schema.js`, `server/services/compliance.js`, `public/js/views/compliance.js`, `public/js/views/compliance/modal.js`, `public/js/views/compliance/shared.js`, `test/bank-debit.test.js` (new), `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 182 JavaScript files syntax OK.
- `npm test`: 173 passed. 4 new tests in `test/bank-debit.test.js`:
  - 6700 exists as an operating expense;
  - a fixed bank debit makes three paid bills for three due months, each paid on its date with method Bank debit, nothing left in 2000, the next due date moved on, and ledger checks matched;
  - a variable one waits, then is recorded paid and the bank goes down;
  - turning it off gives a draft again, and a non-bank account is refused.
- `npm run test:e2e`: 37 passed, axe clean. New test: Bank charges category → bank debit on, 6700 and 1010 chosen, payment method and auto-draft hidden; save; Run due bills; a paid AED 26.25 bill on the due date.
- Visual check of the form on a throwaway server (temp data dir, port 4391, demo data) at 1400px.
- Schema change: one nullable column, added by migration on start. The live file was not modified; restart needed.

### Bank debits need no supplier — code commit `1d1ec02`

The user found that the bank charges form still asked for a supplier.

- With **"The bank takes this amount itself"** ticked, the supplier field reads **Supplier (optional)**. Its empty choice reads "None — the bank itself", and a hint explains it.
- Left empty, `normalizePayload` uses a supplier named after the debit account, "`<account name>` (bank debits)" (for example "Bank Account (bank debits)"). It is created on first use with a note and reused after that, the same way as the Sundry supplier for quick expenses. A named supplier can still be chosen.
- A normal recurring bill (no bank debit) still says "Choose a vendor".

Key files: `server/services/compliance.js`, `public/js/views/compliance/modal.js`, `test/bank-debit.test.js`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 182 files OK.
- `npm test`: 174 passed. New test: a bank debit with no supplier gets "Bank Account (bank debits)", which is reused, and its bill is paid; a rent bill without a supplier is still refused.
- `npm run test:e2e`: 37 passed. The bank charges test now saves without choosing a supplier and sees "Bank Account (bank debits)" on the row.
- Visual check of the form on a throwaway server (port 4391).
- No schema change; restart needed.

### Bank charges, petty cash, portal-wallet deposits and two small fixes — code commit `660dfd2`

The user picked items 1, 2, 3, 7, 8, 11 and 12 from the pending list.

1. **Bank charges field on payment forms.**
   - New optional "Bank charges" field on **Record payment** (invoice), **Record bill payment** and the **Refund** form. It is hidden and cleared for Cash.
   - New columns `bank_charges_cents` on `payments`, `bill_payments` and `refunds`. The helpers `bankChargesCents` / `bankChargeLines` are in `server/accounting.js`.
   - The charge is added to the same journal entry: Dr 6700 Bank Charges · Cr the bank. The document is settled for the full amount: for example, invoice 1,000 paid with 15 charges → 1100 is credited 1,000, the bank nets 985, and 6700 gets 15. A void reverses the whole entry, charge included.
   - On a receipt, and on money from a supplier refund, the charge cannot be more than the amount. On a bill payment or customer refund it is extra, on top.
   - The invoice payment row shows "Bank kept AED …"; the bill payment row shows "Plus bank charges AED …".
2. **Bank reconciliation → Add bank charge.**
   - A fold-out "Add bank charge: on the statement but not in the books" takes the amount, the date on the statement and a description.
   - `POST /api/bank-reconciliations/bank-charge` saves a paid Quick expense to 6700 from the account being reconciled, method "Bank debit", supplier "`<account>` (bank debits)".
   - The list reloads, keeps the lines already ticked, and ticks the new line. The charge must be dated after the last reconciliation. It is undone from Bills & expenses.
   - `bankDebitVendor` moved from compliance.js to bills.js.
3. **Today box reminder:** "Recurring bills due" (count, plus the total of fixed amounts) links to Compliance while any active recurring bill is due. This is a reminder only; Run due bills is still a click.
4. **Petty cash** (new page under More → Petty cash).
   - New account **1020 Petty Cash** (cash). Banking's bank total no longer counts it.
   - **Top up** from bank or cash reuses the cash transfer, with the memo "Petty cash top-up".
   - **Record spend** opens Quick expense paid from 1020.
   - **Count cash** saves to the new table `petty_cash_counts`. A difference posts to 6900 Other Expenses: a shortage is Dr 6900 · Cr 1020, an overage the opposite way. A count that matches posts nothing. A count can be voided.
   - The **float** (`settings.petty_cash_float_cents`) shows how much to top up.
   - The page has an activity table with a running balance, and a counts table. The DSR labels count entries "Petty cash count differences".
5. **Visa deposit paid from a portal wallet.**
   - The deposit card's **Paid from** list adds prepaid portal wallets that have a balance. Choosing one fills in the supplier and posts Dr 1460 · Cr 1400 Advances to Suppliers. The wallet balance must cover it on that date.
   - A supplier return can go **Back to portal wallet** (Dr 1400 for the net).
   - New column `visa_deposit_events.portal_id`. Portal balances (`aggregates`, `balanceAsOf`, `lockBalance`), the portal ledger (rows "Visa deposit … paid / returned") and the 1400 comparison all count these events; voided ones are left out.
6. **Small fixes:**
   - A short statement prints on one A4 page (tighter print spacing; the footer is kept together).
   - The `.doc-items-wrap` tables on invoice, bill, booking, visa, portal, credit, cancellation and refund pages have `tabindex="0"`, `role="region"` and a focus outline, so they scroll with the keyboard on a phone.

Key files: `server/accounting.js`, `server/services/{invoices,bills,refunds,bank-reconciliations,cash-deposits,petty-cash,visa-deposits,compliance}.js`, `server/services/portals/{common,ledger,lifecycle}.js`, `server/services/reports/{dashboard,dsr-sections}.js`, `server/routes/{petty-cash,bank-reconciliations,index}.js`, `server/{default-accounts,migrations,schema}.js`, `public/js/bank-charges.js` (new), `public/js/views/petty-cash.js` (new), `public/js/views/{invoice-detail,bill-detail,refund-modal,bank-reconciliation,dashboard,quick-expense,visa-deposit-card}.js`, `public/js/app.js`, `public/css/styles.css`, tests.

Verification:

- `npm run check`: 188 files OK.
- `npm test`: 182 passed. New tests:
  - `test/bank-charges.test.js`: invoice net to bank with the void reversing it; bill payment with charges on top; refunds both ways and the limits; reconciliation charge as a paid 6700 bill and a tickable line.
  - `test/petty-cash.test.js`: 1020 is not counted as bank; top-up, spend, running balance and the top-up to the float; shortage, overage, matched count and void.
  - The wallet deposit test in `test/visa-deposits.test.js`: wallet pays with no bank movement, the 1400 and deposit checks match, the portal ledger row and zero difference, return net into the wallet, insufficient balance refused.
  - The Today reminder in `test/bank-debit.test.js`.
- `npm run test:e2e`: 38 passed, axe clean, with `/petty-cash` added to the axe routes. New test: the payment form's bank charges field (hidden for Cash), AED 15 saved and shown; the reconciliation charge added and ticked; petty cash top-up 500 and a short count of 490.
- Visual check: an A4 PDF of the statement (one page) on a throwaway server (port 4391). The in-app browser pane's screenshots did not show the open dialogs, so the new forms were checked through the E2E suite instead.
- Schema changes: new table `petty_cash_counts`; nullable or defaulted columns on payments, bill_payments, refunds, visa_deposit_events and settings; account 1020 added on start. The live file was not modified; restart needed.

## 2026-10-30

### Card and payment link settlements — code commit `469e559`

The user asked how card payments, payment links and their charges work. Before this change "Credit card" was only a method label and there was no payment link. Gateway payouts arrive days later, several payments in one batch, less the fee, so they did not match the books. The user asked to build the clearing and settlement flow.

- **New account 1030 Card & Payment Link Clearing** (asset, cash-type so it can be chosen as "Deposit to"). It is a control account, so manual journals cannot post to it, and it is kept out of Banking's bank total (`card_clearing_cents`).
- **New method "Payment link"** (`public/js/payment-methods.js`) on Record payment, advances (booking, visa, customer), visa deposits and refunds. Choosing Credit card or Payment link sets Deposit to → 1030, Cash → 1000, and the others → 1010. The Bank charges field is hidden when Deposit to is 1030, because the fee is taken at settlement.
- **Card settlements page** (More → Card settlements, `/api/card-settlements`):
  - The open items are the 1030 journal lines not yet settled. Voided entries and their reversals drop out.
  - Tick the items in a payout, enter the amount received, the date and the bank account; the fee is worked out (selected − received). Saving posts one entry, `CS-YYYY-NNNN`: Dr bank (net) · Dr 6700 Bank Charges (fee) · Cr 1030 (gross).
  - Rules: the date cannot be before the last item, the net cannot be more than the items, and an item can only be settled once.
  - Voiding a settlement reverses its entry and puts the items back; it is blocked while the payout is ticked in a bank reconciliation.
  - `reverseEntry` now refuses to reverse an entry whose 1030 line is in a posted settlement. So a settled card payment must have its settlement voided first, or be refunded instead.
  - New tables `card_settlements` and `card_settlement_lines`, and `settings.next_card_settlement_number`.
- **Payment link on invoices:** More → Add / Change payment link (`PUT /api/invoices/:id/payment-link`, https only, empty removes it; new column `invoices.payment_link`). While a balance is due, the invoice shows "Pay online by card: …" under Payment terms, which also prints, and the WhatsApp/email message adds the link.
- The DSR counts "Payment link" in the Card column; its row is labelled "Card & payment link". Settlement entries are labelled "Card & payment link settlements".

Key files: `server/services/card-settlements.js` (new), `server/routes/card-settlements.js` (new), `server/accounting.js`, `server/services/{invoices,cash-deposits,numbering}.js`, `server/services/reports/dsr-sections.js`, `server/{default-accounts,migrations,schema}.js`, `public/js/payment-methods.js` (new), `public/js/views/card-settlements.js` (new), `public/js/bank-charges.js`, `public/js/share-links.js`, `public/js/views/{invoice-detail,booking-detail,visa-detail,job-modals,customer-advance-modals,visa-deposit-card,refund-modal}.js`, `public/js/views/reports/daily-sales.js`, `public/js/app.js`, `public/css/styles.css`.

Verification:

- `npm run check`: 193 files OK.
- `npm test`: 186 passed. New `test/card-settlements.test.js` (4 tests):
  - 1030 is kept out of the bank total;
  - a payout of two items settles 70,000 into the bank as 68,250 with a 1,750 fee, after refusing a too-high net and a too-early date; the first item still waits, the open items equal the 1030 balance, and ledger checks match; settling an item twice is refused;
  - a settled payment cannot be voided; after the settlement is voided its items wait again, and once the payment is voided it is not offered;
  - 1030 is a control account, and the payment link is saved, refused for http, and cleared.
  - The share message test checks the "Pay online by card" line.
- `npm run test:e2e`: 39 passed, axe clean, with `/card-settlements` added to the axe routes. New test: add a payment link and see it on the invoice; Payment link method → Deposit to 1030 with Bank charges hidden; after payment the link is gone; settle with 390 received of 400 → fee 10.00, and the open items equal the 1030 balance.
- The forms were not checked visually: the in-app browser pane does not show open dialogs, so the E2E suite covers them.
- Schema changes: two new tables, `invoices.payment_link`, a settings counter and account 1030 (added on start). Older "Credit card" payments already posted to 1010 are unchanged. The live file was not modified; restart needed.
- Housekeeping: an empty `test/share-links.test.js` was created by mistake during this work and removed before the commit.

### Code cleanup after the full check — code commit `10d1c26`

The user asked for a read-only check of the whole backend and frontend for dead code, dead schema, conflicts and record integrity, then a second, deeper verification of that report, then "Yes, fix them". The live records were already sound (10/10 ledger checks, no unbalanced entries, every document has its entry). This commit removes what the check found.

- **Dead functions removed:**
  - Backend: `compliance.nextDate`, `audit.forEntity`, `cancellations.cancellationAdjustment` plus `retainedCostCents` (used only by it, so its `job-costs` require went too), `util.conflict`, `cash-deposits.accountBalance`, and the `AUDIT_CHAIN_TYPES` export.
  - Frontend: `ui.formValues`, `ui.debounce`, `store.accountById`, `portals.portalSubtitle`.
- **16 unused imports removed:** `portal-reconcile.js` (9), `visas.js` (3), `visa-detail.js`, `reports/daily-sales.js`, `routes/reports.js`, `services/advances.js`.
- **Dead column:** `post_dated_cheques.batch_index` was never written or read. It is removed from the schema and dropped by migration (`dropColumn`). The migration was tested on a copy of the live files: the column is gone, integrity ok, 10/10 checks.
- **CSS:**
  - 15 unused classes removed (36 rules or rule parts): `amount-pos`, `daily-sales-table`, `daily-summary`, `dsr-reversal`, `flush`, `form-section-title`, `mono`, `payment-list`, `quick-stat(s)`, `report-day-*` and `tabs`. The script that removed them also checked the braces stay balanced.
  - An emptied `@media (min-width: 901px)` block was removed.
  - Duplicate selectors were merged, keeping what applied before: `.row-actions` (gap 2px), `.source-cash_deposit` (blue; the overridden teal rule removed), `.statement-parties` (padding 18px 0 14px) and `.internal-notes p`.
- **Routes:**
  - Removed the duplicate DELETE routes that only repeated Void: `DELETE /bank-reconciliations/:id`, `DELETE /portals/topups/:id`, `DELETE /credits/applications/:id` and `DELETE /supplier-credits/applications/:id`. The pass-through `deleteReconciliation` and `deleteTopup` were removed too; tests now call `voidReconciliation`.
  - Removed `DELETE /api/advances/:id` and `deleteAdvance`, which erased the advance row and left its journal entries without a source. No screen used it; Void Advance remains.
- **Payment method accounts:** new `bindMethodAccount` in `public/js/payment-methods.js`, used by invoice payment, booking/visa advances, customer advance, visa deposit, visa group deposit and refunds. Card and Payment link now go to 1030 everywhere money is received. On refunds, customer refunds follow the same rule, while supplier refunds go to Cash or Bank. The visa group deposit list also gained "Payment link".
- **Not changed (reported only):** no ledger check for 1030 yet; the `chart.js` npm package is not needed at runtime (the dashboard loads `public/vendor/chart.umd.js`); large files, repeated balance SQL and per-view KPI helpers were left as they are.

Key files: 36 files across `server/` and `public/` (net 213 lines removed), `test/hardening.test.js`, `test/p1.test.js`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 193 files OK.
- `npm test`: 186 passed.
- `npm run test:e2e`: 39 passed, axe clean. The payment link test now also checks that Record advance switches to 1030 for Payment link and 1000 for Cash.
- Re-scans after the change: no unused exports among the removed names, no functions that are never called, no unused imports, no dead CSS classes, no duplicate selectors.
- Schema change: one column dropped on start. The live file was not modified; restart needed.

## 2026-10-31

### Fix: Record customer advance on booking and visa pages — code commit `d7b4500`

Found by the security audit's wave-3 hunter (as a non-security note). In `469e559`, `public/js/views/job-modals.js` began using `methodOptionsHtml` and `MONEY_IN_METHODS`, but the import was never added. The edit script anchored on an `api.js` import line, and this file does not have one, so the edit silently did nothing. As a result, "Record customer advance" on booking and visa pages threw a ReferenceError and the form never opened. The live server has had this bug since `469e559` was deployed. The customer-side advance form was not affected.

- Added `import { MONEY_IN_METHODS, methodOptionsHtml } from '../payment-methods.js'`.
- Scanned every file in public/js for names from `payment-methods.js` and `bank-charges.js` that are used without being imported: none remain.
- New browser test: it opens Record customer advance on a booking and on a visa, chooses Payment link and checks that the account becomes 1030. The test fails without the fix and passes with it.

Verification: `npm run check` 193 files OK; `npm test` 186 passed; `npm run test:e2e` 40 passed. Restart needed.

### Rebrand: Ledgerly is now Netfare — code commit `02d783c`

The user named the app **Netfare** and supplied a logo kit at `Netfare/logo/` with its README and concepts. The final concept is Option 2 "Ticket Ledger" (a flight ticket with ledger lines), tagline "Invoicing & Books", described as "a ShikraGroup brand". The kit colours are navy `#0B1B2E`, sky `#4FB3E8`, blue `#2B8FCB` (with light blue `#8FD0F5` on dark backgrounds) and slate `#55657A` / `#9FB0C3`. The logos are outlined SVGs, so no fonts are needed.

- **Assets in `public/brand/`:** the logo kit SVGs (with and without tagline, light and white versions, icon, mark) and PNGs (16/32/180/192/512 icons, OG image). The SVGs were checked: they contain no scripts.
- **App shell:**
  - The page title is "Netfare — Invoicing & Books", and every page title reads "… · Netfare".
  - The meta description mentions non-IATA agencies and ShikraGroup.
  - The favicon is the SVG icon with PNG fallbacks, plus an Apple touch icon.
  - The sidebar shows the white no-tagline logo with a monospace INVOICING & BOOKS tagline.
- **About card (Settings):** shows the full logo (a light and a white version that switch with the theme) and the line "Invoicing & books for non-IATA travel agencies · a ShikraGroup brand".
- **Theme (`public/css/theme.css`):**
  - Light mode moves from warm cream with gold to cool neutrals: page `#f3f6fa`, white surfaces, blue-grey borders, slate muted text `#55657a`. Navy primary buttons stay, the sky `#4fb3e8` accent has navy ink, and the revenue chart is blue `#2b8fcb`.
  - Dark mode keeps its backgrounds and switches primary and accent to sky, with light blue for the dark variant.
  - Hard-coded gold and cream (nav hover and active, select arrow, theme swatches, print accent) and the browser theme-color are updated.
  - Amber status colours are unchanged.
- **Text:** every visible "Ledgerly" now says Netfare: dashboard welcome, settings, opening balances, portal reconcile and ledger footers, health and export app name, the server start line, migration errors, and restore script messages. README is renamed too, with the logo and the new colour description.
- **Files:** new backups and downloads are named `netfare-…`. Retention matches only the suffix (`-auto`, `-pre-reset`, `-pre-restore`), so existing `ledgerly-…` backups are kept and pruned as before.
- **Customer documents:** the ten document headers (invoice, receipt, bill, booking, visa, refund, cancellation, supplier credit, portal and portal ledger) showed a fixed "L", Ledgerly's letter. They now show the agency's own initial through a new `companyMark(company)` helper in ui.js.
- **Deliberately unchanged:** the `LEDGERLY_*` environment variables, so the operator's setup and scripts keep working, and the browser storage keys `ledgerly.*`, so saved theme and sidebar state are kept. The package name is now `netfare`.

Key files: `public/index.html`, `public/css/theme.css`, `public/css/styles.css`, `public/js/ui.js`, `public/js/theme.js`, `public/js/theme-boot.js`, ten document views, `public/js/views/{settings,dashboard,opening-balances,portal-reconcile}.js`, `server/{index,migrations}.js`, `server/routes/{index,admin,settings}.js`, `server/services/backup.js`, `scripts/restore.js`, `README.md`, `package.json`, `package-lock.json`, `public/brand/` (new), tests.

Verification:

- `npm run check`: 193 files OK.
- `npm test`: 186 passed.
- `npm run test:e2e`: 41 passed, including the axe audit on every route in light and dark mode, so the new colours pass contrast. New checks: the sidebar logo loads with alt "Netfare", the favicon points at the kit, and an invoice shows the company initial while the About logo loads. The first axe run flagged the brand link's aria-label ("Netfare home") for not matching its visible text; the label was removed.
- Visual check on a throwaway server (port 4391, demo data): the dashboard in light and dark, an invoice (shows "S" for Skyline Travels), and the Settings About card.
- No schema change. Restart needed.

### Fix: Align the sidebar tagline under the logo — code commit `5a31ca1`

- The "INVOICING & BOOKS" tagline under the sidebar logo was wider than the wordmark and started at an odd offset, so it looked out of line. It now starts at the ticket icon's left edge and ends where the "Netfare" wordmark ends, sits closer under the logo, and is slightly smaller (8.5px, 0.3em spacing).
- Key file: `public/css/styles.css` (`.brand-tagline`).
- Verification: measured on a throwaway server (port 4391): the tagline runs from 24px to 151.8px against the lockup's 24.5px to 151.6px at desktop width, and it looks right in the phone sidebar. `npm run check` 193 files OK; `npm run test:e2e` 41 passed. CSS only; the live server serves it on refresh, so no restart is needed.

### Fix: Books health — opening 1030 guard, reset leftovers, 1030 ledger check — code commit `4dfcdce`

- **Opening balances and card money:**
  - Changing or voiding opening balances reversed the old entry without the card-settlement guard that every other reversal has.
  - The reversal was linked only by `source_id`, not `reversal_of_id`, so the old opening 1030 line stayed in the open card items next to the new one. It could be settled twice, double counting card money.
  - The reversal now refuses money already in a posted card settlement ("Void that settlement first"). The check is a shared `settledCardNumber()` helper in accounting.js, also used by `reverseEntry`.
  - The reversal now sets `reversal_of_id`. A migration links existing opening balance reversals the same way; the live copy had none unlinked.
- **Clear all data:** now also deletes `card_settlement_lines`, `card_settlements` and `petty_cash_counts`, resets `next_card_settlement_number`, and resets their id sequences. The petty cash float setting is kept, like other settings.
- **New ledger check (11 in all):** 1030 Card & Payment Link Clearing balance vs the unsettled card and payment link items, linking to Card settlements.

Key files: `server/accounting.js`, `server/services/{opening-balances,demo,card-settlements,reconciliation}.js`, `server/migrations.js`, `test/card-settlements.test.js`, `test/phase3.test.js`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 193 files OK.
- `npm test`: 189 passed. The three new tests fail against the old server code.
- `npm run test:e2e`: 41 passed; the dashboard now shows "All 11 checks match".
- On a copy of the latest live backup: 11/11 checks match, and the 1030 check is 0 = 0.
- Includes a migration that only updates links. Restart needed.

### Security batch (step 1 of the multi-user plan) — code commit `7cf3026`

These close the security audit (run-1) leads that need no login.

- **Cross-site reads (audit leads 2 and 3):** `apiGuard` in `server/security.js` now refuses any `/api` request that the browser marks `Sec-Fetch-Site: cross-site` or `same-site`.
  - Other websites and other local ports (`localhost:3000` counts as same-site) can no longer start backup downloads, pull exports or probe attachment images.
  - The app's own pages (same-origin) and typed or bookmarked URLs (none) still work, and so do scripts and curl, which send no header. An origin listed in `LEDGERLY_ALLOWED_ORIGINS` is still allowed.
  - Every response now also sends `Cross-Origin-Resource-Policy: same-origin`.
- **File permissions (lead 5):** new `server/file-safety.js`.
  - At startup the process sets umask 077. The data folder, `backups/` and `attachments/` become 700, and files in them become 600, including files left by older versions.
  - New backups, download copies, restore temp files and safety backups are made 600.
  - This does nothing on volumes that ignore ownership. The current "Mac SSD" volume reports "Owners: Disabled", so on it other Mac users can still read the files. The fix takes effect on a normal disk, for example the app-data folder of the desktop app in step 4.
- **Restore (lead 7):** `scripts/restore.js` refuses a backup that contains any trigger or view (Netfare creates none) or that fails `PRAGMA foreign_key_check`. The latest live backup and the three oldest backups all pass. Changed table definitions are still not compared, because older backups have older shapes.
- **Portal ledger (lead 8):** the credit portal's "Opening payable" date is escaped. `fmtDate` returns "—" for a value that is not a date instead of returning it unchanged.
- **Cleanup:** removed the unused `chart.js` npm package (and `@kurkle/color`). The bundled `public/vendor/chart.umd.js` is unchanged and still used.
- **Still open:**
  - Lead 1 (no login): solved by step 2 (login and roles). A separate API key would be readable from the page by any local program.
  - Lead 4 (LAN mode gate): part of step 3.
  - Lead 6 (opening balances bypassing the card guard): fixed in `4dfcdce`.

Key files: `server/security.js`, `server/index.js`, `server/file-safety.js` (new), `server/db.js`, `server/services/backup.js`, `scripts/restore.js`, `public/js/ui.js`, `public/js/views/portal-ledger.js`, `package.json`, `package-lock.json`, `test/http-security.test.js`, `test/hardening.test.js`.

Verification:

- `npm run check`: 194 files OK.
- `npm test`: 192 passed. New tests cover: cross-site and same-site backup and attachment requests get 403; same-origin and none get 200; the CORP header is sent; restore refuses a trigger, a view and a broken link; and the data folder, database and backups are owner-only, including tightening a legacy folder.
- `npm run test:e2e`: 41 passed. In-app downloads, attachments and the dashboard chart still work.
- No schema change. Restart needed.

## 2026-11-02

### Sign-in, admin setup and staff users (step 2a) — code commit `9a8424c`

The user asked for no fixed roles: the admin creates each staff login from Settings. Rights per user come in step 2b.

- **First run:** with no users, Netfare shows "Create the admin account" (full name, username, password). After that, every `/api` route except `/health` and `/auth/*` needs a signed-in user (401 otherwise). This closes security audit lead 1.
- **Sessions:**
  - A session token is 32 random bytes in an HttpOnly, SameSite=Strict cookie that lasts up to 7 days. Only its SHA-256 is stored in the new `sessions` table.
  - The cookie name includes the port (`netfare_session_4173`), so a test copy on another port never signs you out of the real one.
  - A session ends after 12 idle hours, on sign-out, when the admin disables the user or sets a new password, and on restore (`scripts/restore.js` clears sessions in the restored copy).
- **Passwords:** salted scrypt hashes in the new `users` table. They need at least 8 characters and cannot equal the username. Five wrong attempts lock a username for 5 minutes. An unknown username costs the same hashing time, so timing does not reveal which usernames exist.
- **Settings → Users & logins** (admin only): list with status and last sign-in, plus New user, Rename, Set a new password and Disable/Enable. The admin cannot be disabled. On the server, `/users` and `/admin` (backups, restore download, demo, Clear all data) are admin-only. Staff do not see the Data & backup and Danger zone cards.
- **Sidebar:** shows who is signed in (Admin or Staff · company), with buttons to change your own password (other browsers are signed out) and to sign out. If a session ends while the app is open, the sign-in screen comes back.
- **Forgotten admin password:** `npm run reset-admin` (new `scripts/reset-admin.js`) prints a one-time password. Until it is changed, the API answers 403 `password_change_required` and the app shows "Choose a new password".
- **Audit:** new `audit_logs.user_name` column, filled from the signed-in user through `server/request-context.js` (AsyncLocalStorage). The audit log shows "#id · name" and searches by name. Creating a user, disabling or enabling one and setting a new password are audited.
- **Not included:** the JSON export (`GET /api/admin/backup`) leaves out `users` and `sessions`. "Clear all data" keeps the users.
- **Tests:**
  - The browser suite creates an admin and sends its cookie.
  - Two report tests failed on the committed code too, because on 2 November "this month" no longer held their October fixtures. They now set the report period themselves.

Key files: `server/services/auth.js`, `server/routes/{auth,users,index}.js`, `server/request-context.js`, `server/schema.js`, `server/migrations.js`, `server/services/audit.js`, `scripts/{reset-admin,restore}.js`, `public/js/{auth,api,app,store,ui}.js`, `public/js/views/{account,settings,audit-logs}.js`, `public/css/{styles,theme}.css`, `README.md`, `package.json`, `test/auth.test.js` (new), `test/http-security.test.js`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 202 files OK.
- `npm test`: 201 passed. New tests cover:
  - scrypt hashing;
  - one-time admin setup;
  - idle expiry;
  - restore signing everyone out;
  - 401 without a session or with a forged cookie;
  - cookie flags;
  - lockout;
  - staff getting 403 on users and admin routes;
  - a password reset or disable ending sessions;
  - the audit user name;
  - `reset-admin` end to end.
- `npm run test:e2e`: 42 passed. The new browser test has the admin add a user in Settings (including the mismatch error). A fresh browser sees only the sign-in screen, which is axe-clean in light and dark; a wrong password shows an error; the staff user signs in and gets no Users or Clear card; and sign-out returns to sign-in.
- Visual check on a throwaway server (port 4391): setup, dashboard, the Users card, and staff sign-in.
- Schema change: new `users` and `sessions` tables and the `audit_logs.user_name` column (all additive). Restart needed. After the restart, the live app asks once for the admin account.

### Rights per user (step 2b) — code commit `18a6146`

- **Rights model** (new `server/permissions.js`): 14 areas. For each one the admin picks No access, View or Edit. Dashboard, Reports and Audit log are view-only. A separate **Void, cancel & delete** tick covers any `DELETE` and any `…/void` or `…/cancel` request, and it also needs Edit for that area. The rights are stored in the new `users.permissions` column (JSON; migration adds it). The admin is never limited.
- **Server enforcement:** the API guard in `server/routes/index.js` matches each request to an area by its prefix. GET needs View; other methods need Edit (and Void where it applies). It answers 403 with `code: 'no_right'` and a plain message such as "You do not have Edit rights for Invoices, payments & advances. Ask the admin." Unknown prefixes, `/users` and `/admin` are admin-only.
  - **Readable by everyone:** the picker lists every screen loads (`GET /settings`, `/accounts`, `/customers`, `/vendors`, `/portals`), and `/reports/dashboard` and `/reports/reconciliation` with Dashboard rights.
  - **Related reads:** booking and visa screens may read invoices (outstanding invoices for advances), portals and cancellations, and may record customer advances. Documents may open their own journal entry (one entry, not the journal list). Supplier credits may read bookings and visas. Cheques may read compliance.
  - **Attachments** follow the rights of the document they belong to.
  - Rights changes apply on the next request, without signing in again, and are audited (action "rights", with a summary).
- **Settings → Users & logins:**
  - **Rights checklist:** New user and a new Rights button (shield) on each user open a checklist table with No access, View and Edit radio buttons per area, "Set all" buttons and the Void tick.
  - **List:** a Rights column ("Edit 1 · View 2 · Void").
  - **Defaults:** a new user starts with Dashboard View only.
- **App:**
  - **Menu:** the menu and the phone tab bar show only allowed screens.
  - **Blocked screens:** opening a screen without View shows "You do not have access to this screen". The home screen goes to the first allowed screen.
  - **Buttons:** one generated stylesheet hides "New …" buttons and void, cancel and delete buttons without the right, plus Audit chain links without Audit rights.
  - **Settings:** company settings are read-only without Edit.
- **Not done yet:** "created by" on each document. It needs a column on about ten document tables; it is left for the DSR staff column work. The audit log already records who voided, cancelled or deleted.

Key files: `server/permissions.js` (new), `server/routes/{index,users}.js`, `server/services/auth.js`, `server/schema.js`, `server/migrations.js`, `public/js/{app,store}.js`, `public/js/views/{account,settings}.js`, `public/css/styles.css`, `README.md`, `test/permissions.test.js` (new), `test/http-security.test.js`, `test/e2e/browser.test.js`.

Verification:

- `npm run check`: 204 files OK.
- `npm test`: 207 passed.
  - **Unit (new):** each prefix belongs to one area; unknown areas and levels are dropped; view, edit and void decisions; shared lists; dashboard, journal and attachment rules; the admin is unlimited.
  - **HTTP (new):** View allows reading but not creating, and the message names the area; deleting without Void is 403; granting Void works at once; removed rights are gone at once; the journal list stays closed; the admin's rights cannot be set; the rights change is audited.
- `npm run test:e2e`: 42 passed. The sign-in test now sets rights in the checklist (Reports has no Edit option). The staff menu shows only Dashboard, Bookings, Invoices, Settlements, Customer balances and Settings. New booking shows, New bill and New invoice are hidden, Bills shows No access, and the company settings form is disabled.
- **Visual check on a throwaway server (port 4391, demo data):**
  - The staff menu and dashboard buttons follow the rights.
  - A booking detail page opens with Cancel booking hidden.
  - The admin Rights modal is shown.
- Schema change: `users.permissions` (additive). Restart needed.

### Office network mode and edit conflicts (step 3) — code commit `0645388`

- **Office network mode** (new `server/network.js`, admin card in Settings, `GET/PUT /api/admin/network`):
  - **Setting:** "Allow other computers" saves `settings.lan_enabled`, and "Extra names" (for example a Tailscale name) saves `settings.lan_hosts`. Both columns are added by migration. Changes are audited.
  - **Binding:** at startup, `server/index.js` listens on `0.0.0.0` when the setting is on and `127.0.0.1` otherwise. `HOST` still overrides both. So turning the setting on or off needs a restart, and the card says so.
  - **Links:** once running on the network, the card and the start-up log list the links to open on other computers: office IPv4 addresses, the computer's `.local` name, Tailscale addresses and added names.
  - The card also notes the firewall prompt, that office Wi-Fi traffic is not encrypted (Tailscale is), and that the main computer must stay awake.
- **Who may connect** (security audit lead 4):
  - **Client address:** a new first middleware refuses any address other than loopback. In office mode it also allows private LAN (10/8, 172.16/12, 192.168/16), Tailscale (100.64/10, fd7a:115c:a1e0::) and link-local. Internet addresses get 403, even if a router port is forwarded.
  - **Host names:** `hostGuard` and `apiGuard` take an `extra` check. In office mode, Host and Origin may also be an office IP, this computer's name or an added name. Any other name is still refused (DNS rebinding protection), and the Origin port must match.
- **Edit conflicts:**
  - `public/js/api.js` remembers the `updated_at` of every record it loads (lists and single records) for accounts, bills, bookings, cheques, compliance, customers, invoices, portals, suppliers and visas, and sends it as `X-Record-Version` on `PUT`.
  - A new check in `server/routes/index.js` answers 409 `record_changed` ("Someone else changed this record while you were editing…") when the record changed since then, so the edit form shows the message instead of overwriting.
  - Requests without the header (scripts) are not checked.
  - Customers, suppliers and accounts gain `updated_at`, which their edits now set; the others already had it.

Key files: `server/network.js` (new), `server/index.js`, `server/security.js`, `server/routes/{index,admin,customers,vendors,accounts}.js`, `server/migrations.js`, `public/js/api.js`, `public/js/views/{network,settings,audit-logs}.js` (`network.js` new), `public/css/styles.css`, `README.md`, `test/network.test.js` (new), `test/http-security.test.js`.

Verification:

- `npm run check`: 207 files OK.
- `npm test`: 213 passed.
  - **Unit (new):** which addresses count as office or Tailscale; added names are cleaned. While listening on this computer only, office names are refused. In office mode, office IPs, this computer's name and added names pass; evil names, public IPs and suffix tricks fail; an Origin from another port fails.
  - **HTTP (new):** a second save from an old copy of a booking gets 409 and the first save stays; a fresh copy and a request without a version both save; customers record their edit time and conflict too. The network setting is admin-only (a staff user with Company settings Edit gets 403), and office names are still refused until a restart.
- `npm run test:e2e`: 42 passed (Settings with the new card is axe-clean).
- **Visual check on a throwaway server:** the Office network card shows. A customer edit form saved after "another user" changed the customer shows the conflict message.
- **Not tested from a second computer:** that needs the user's own office network. The live server stays on this computer only until the admin turns the setting on and restarts.
- Schema change: `settings.lan_enabled`, `settings.lan_hosts`, `customers/vendors/accounts.updated_at` (all additive). Restart needed.

### Desktop app code (step 4, written but not built) — code commit `ce0c2e8`

The user chose not to download Electron yet (about 160 MB) and to keep the desktop app's books in the app folder on the internal disk. So the code is written, but the app has not been run.

- **`desktop/main.js` (Electron):** the first run shows `desktop/setup.html`, with three choices.
  - **Start new books here:** the main computer runs `server/index.js` inside the app. It sets `LEDGERLY_DATA_DIR` to `~/Library/Application Support/Netfare/data` and `PORT` to 4173.
  - **Start from a backup (.db):** uses `scripts/restore.js` into the empty app data folder. It is refused if books already exist.
  - **Connect to the office computer:** cleans the typed address, checks `/api/health` answers "Netfare", then opens it.
  - The choice is saved in `desktop.json` (owner-only) in the app folder.
  - If the office computer does not answer at start-up, the setup screen returns with a message.
  - If the port is busy, an error dialog is shown.
  - **Menu:** Change setup… (clears the choice and relaunches; the books are kept), Show books folder, and Edit, View and Window menus.
- **Window security:**
  - contextIsolation, sandbox and no nodeIntegration.
  - Navigation stays on the Netfare origin; other http(s) links open in the normal browser.
  - The preload exposes only the three setup calls, and the main process accepts them only from the `file://` setup page, never from a Netfare page (local or office).
  - One app instance at a time; closing the window quits the app and stops the server.
- **`desktop/config.js`:** plain Node, tested. It holds the saved choice, office address cleaning (adds `http://` and port 4173, refuses other schemes and credentials) and the same-origin check.
- **`scripts/build-desktop.js` (`npm run desktop`, `npm run desktop:dist`):**
  - Copies the server, `public/`, the package files and the restore, backup and reset-admin scripts into `desktop/build/app-server`.
  - Runs `npm ci --omit=dev` there (a download).
  - Rebuilds `better-sqlite3` for the installed Electron with `@electron/rebuild`.
  - Then opens the app or runs electron-builder (`--mac dmg`). `desktop/package.json` holds the builder config: appId `com.shikragroup.netfare`, the server staged as `extraResources`, and the 512 px icon.
  - The project's own `node_modules` stay on system Node, so `npm start` and the tests are unaffected.
  - `desktop/build/` and `desktop/dist/` are git-ignored.
- **`server/index.js`:** exports `{ app, server, ready, shutdown }`. `ready` resolves once listening. A busy port now prints "Port 4173 is already in use. Is Netfare already running?" and exits 1, instead of a stack trace.
- **`scripts/check.js`:** also checks `desktop/`, skipping `node_modules`, `build` and `dist`.
- **Not done:** downloading Electron and electron-builder, running and building the app, signing and auto-update (step 5).
- **Session note:** a test command that would have started the server without a temporary data folder was blocked by the permission check. It was re-run against a temporary folder and a spare port.

Key files: `desktop/{main,preload,config,setup}.js`, `desktop/setup.html`, `desktop/package.json`, `scripts/build-desktop.js` (new), `scripts/check.js`, `server/index.js`, `package.json`, `.gitignore`, `README.md`, `test/desktop-config.test.js` (new).

Verification:

- `npm run check`: 213 files OK (now including `desktop/`).
- `npm test`: 217 passed. The new desktop config tests cover the data folder path, saving, reading and clearing the choice (owner-only file, a broken file asks again), office address cleaning, and the same-origin check.
- `npm run test:e2e`: 42 passed.
- The busy-port message was checked against a temporary data folder on spare port 4392.
- The setup screen was looked at in the browser pane (design only; the buttons need Electron).
- No schema change. No restart needed: the server behaves the same when started with `npm start`.

### Desktop app built and tested (step 4) — code commit `a6061c9`

The user approved downloading Electron and electron-builder, then approved upgrading better-sqlite3.

- **Versions:** Electron **44.9.0** (released 2026-10-17) and electron-builder **26.17.0** (2026-09-26) are pinned exactly in `desktop/package.json`; `desktop/package-lock.json` is added. Newer releases existed but were less than two weeks old.
- **npm cache:** `~/.npm` holds root-owned files, so `npm install` failed with EACCES. The fix (`sudo chown`) needs the user's password. The installs used a separate cache instead (`npm_config_cache=<scratchpad>/npm-cache`), and README notes this.
- **better-sqlite3 11.10.0 → 13.0.3 (whole project):**
  - **Why:** 11.10.0 failed to compile for Electron 44 (V8 API errors). A scratch test showed 13.0.3 compiles for Electron 42, 43 and 44.
  - **Why no rebuild:** 13.x ships Node-API prebuilds (`prebuilds/darwin-arm64.node`), which load in Electron without rebuilding. So `scripts/build-desktop.js` no longer rebuilds native modules; it copies the server and runs `npm ci --omit=dev` in `desktop/build/app-server`.
  - **Checks:** SQLite is now 3.53.4. All suites pass on it. The live server picks it up at its next restart.
- **Packaging fix:** electron-builder silently drops `node_modules` from an `extraResources` folder, even with a filter. The first packaged app failed with "Cannot find module 'express'". The staged `node_modules` now ship as a second `extraResources` entry (`build/app-server/node_modules` → `app-server/node_modules`).
- **Testing hook:** `NETFARE_USER_DATA` in `desktop/main.js` points the app folder elsewhere, so test runs never write to the real `~/Library/Application Support/Netfare`.
- **Built:** `desktop/dist/Netfare-1.0.0-arm64.dmg` (143 MB; the `.app` is 311 MB). It is unsigned (`CSC_IDENTITY_AUTO_DISCOVERY=false`, to avoid keychain prompts), so macOS warns on first open. Signing is step 5. electron-builder also downloaded its icons and dmgbuild bundles. `desktop/dist` and `desktop/build` are git-ignored.

Verification (Playwright `_electron`, with test app folders and spare ports, never the live data):

- **From source** (`desktop/`, port 4393):
  - The setup screen opens, and "Start new books here" starts the server in the app.
  - The Netfare "Create the admin account" screen loads at `127.0.0.1:4393`.
  - `data/accounting.db` and `desktop.json {"mode":"main"}` are created in the test app folder.
  - Navigating to `https://example.com` leaves the window on Netfare.
  - Calling the setup bridge from a Netfare page returns "Not allowed".
  - A second start goes straight to the books.
- **Connect path** (a temporary server on port 4391 as the office computer):
  - `ftp://office` gives "Use an http:// address".
  - An address with nobody listening gives "No Netfare answered at http://127.0.0.1:4399…".
  - `127.0.0.1:4391` opens the office Netfare and saves `{"mode":"connect","office_url":"http://127.0.0.1:4391"}`.
- **Packaged `Netfare.app`** (port 4395): "Start new books here" runs the bundled server and creates the books.
- **Suites:** `npm run check` 213 files OK, `npm test` 217 passed, `npm run test:e2e` 42 passed.
  - **Flaky test:** the new sign-in browser test failed once out of four runs (`not ok 41`). The rerun output did not capture the failing step, so it is still to be hardened.
- **Not tested:** "Start from a backup (.db)" (it needs the native file dialog), and running on a second physical computer.

Key files: `desktop/package.json`, `desktop/package-lock.json` (new), `desktop/main.js`, `scripts/build-desktop.js`, `package.json`, `package-lock.json`, `README.md`.

(The live server was restarted on better-sqlite3 13.0.3 after this entry: the backup was verified, and the process loads `prebuilds/darwin-arm64.node`.)

### Update notice and one-click download (step 5) — code commit `5f6123d`

The user has no Apple Developer account and will not get one. So the desktop app stays unsigned, and macOS asks "Open Anyway" once. An unsigned Mac app cannot replace itself (electron-updater and Squirrel need signing). The user chose "notification + one-click download" instead.

- **`server/services/updates.js`:**
  - **Feed:** reads `latest.json` (`version`, `released`, `notes[]`, `downloads{"mac-arm64":…}`, `page`) from the update address the admin sets. The address is stored in the new column `settings.update_feed`. It must be https, or http on this computer for testing.
  - **Checking:** at most once a day, cached in memory, with "Check now" to force it. It fetches with an 8-second timeout, no redirects and a 64 KB limit.
  - **Rules:** versions compare by number. Notes are trimmed and capped. Links must be https and others are dropped (a `javascript:` page link is never kept). The download picks the link for this platform, or falls back to the page.
  - **Errors** ("answered 404", "not valid JSON") show in the card, never as a crash.
- **API:** `GET /api/admin/updates` (with `?force=1`) and `PUT /api/admin/updates {feed_url}`. Both are admin-only.
- **App:** after the admin signs in, a banner shows when a newer version exists: "Netfare 1.1.0 is available. You have 1.0.0." with What's new, Download and Later.
  - Later hides that version in this browser.
  - What's new lists the notes and the three update steps (download, replace in Applications, Open Anyway). It says the books are not in the app and are backed up before an update.
  - In the desktop app, Download opens the normal browser.
- **Settings → Updates (admin):** the installed version, the status, the update address, Check now, and "How updating works".
- **One version source:** `package.json` `version` feeds `/api/health`, the JSON export, the About card (now `store.version`) and the update check. `scripts/build-desktop.js` copies it into `desktop/package.json`.
- **Releases:** `scripts/release-feed.js` (`npm run release:feed -- --download-base https://… --note "…" [--page https://…]`) writes `desktop/dist/latest.json` with the electron-builder `.dmg` name. README lists the release steps.
- **Hosting not chosen yet:** the project has no git remote and no website folder. Until the admin sets an update address, checking stays off.
- The dmg was rebuilt with this code: `desktop/dist/Netfare-1.0.0-arm64.dmg`, 143 MB, unsigned.

Key files: `server/services/updates.js` (new), `server/routes/{admin,index}.js`, `server/migrations.js`, `public/js/updates.js` (new), `public/js/views/updates-card.js` (new), `public/js/{app,store}.js`, `public/js/views/settings.js`, `public/css/styles.css`, `scripts/release-feed.js` (new), `scripts/build-desktop.js`, `package.json`, `README.md`, `test/updates.test.js` (new), `test/http-security.test.js`.

Verification:

- `npm run check`: 218 files OK.
- `npm test`: 223 passed.
  - **Unit (new):** numeric version order; feed cleaning (a bad key or an http link is dropped, a `javascript:` page is dropped, long notes are cut); address rules (http only on this computer, no credentials); status when off, available, cached for a day, up to date, invalid JSON and 404; the release script's feed is accepted by the parser and refuses http and missing notes.
  - **HTTP (new):** a real local `latest.json` (99.1.0) shows as available, with the download falling back to the page. A plain-http address on another host is refused. A staff user with Company settings Edit gets 403. `/api/health` reports the `package.json` version.
- `npm run test:e2e`: 42 passed.
- **Visual check on a throwaway server with a local feed (1.1.0):** the admin banner, What's new with the steps, Later hiding it across a reload, and the Updates card.
- Schema change: `settings.update_feed` (additive). Restart needed.

### Preparing to publish on GitHub — code commit `d2cc6e9`

The user created a public, empty repository: https://github.com/ShikraDeveloper/Netfare (account id 254118030).

- **History check before publishing** (all 111 commits, read-only):
  - no `.db`, backup, `.env`, key, PDF or spreadsheet files were ever committed (`data/` was always git-ignored);
  - no API keys, tokens or private keys;
  - passwords appear only as test values; phone numbers are demo `555` numbers; demo emails use `@example`;
  - no personal paths and no "Shikra Travel FZE" in the docs.
  - **Will be public:** the commit author `Shikra-Travel <shikratravel@gmail.com>` on the 111 existing commits.
- **User's decisions:**
  - keep the history as it is, since rewriting it would break the commit hashes in this file;
  - future commits use the GitHub noreply email: `git config user.email 254118030+ShikraDeveloper@users.noreply.github.com`, set in this repository only;
  - MIT license.
- **LICENSE:** added (MIT, © 2026 ShikraGroup). README's License section and `"license": "MIT"` in both `package.json` files point to it.
- **GitHub CLI:** Homebrew has no bottle for macOS 27, so gh **2.102.0** (released 2026-09-30) was downloaded from github.com/cli/cli releases. Its SHA-256 matched the official checksums file, and the binary is signed (Team VEKTX9H2N7). It is installed at `~/.local/bin/gh`, which is on PATH.

### Published on GitHub (2026-11-02)

- **Login:** `gh auth login` as **ShikraDeveloper** (token stored in the keyring; scopes `repo`, `read:org`, `gist`; no `workflow` yet). The first try sat at gh's "Authenticate Git?" prompt, so the login ran again with `< /dev/null` to print the device code straight away.
- **Remote:** `origin` = `https://github.com/ShikraDeveloper/Netfare.git`. Global git settings are untouched: pushes run with `-c credential.https://github.com.helper='!~/.local/bin/gh auth git-credential'`.
- **First push:** GitHub had made one "Initial commit" (`f4b7163`, a two-line README, author `riskcontrol96@gmail.com`). With the user's OK it was replaced with `git push --force-with-lease=main:f4b7163`; the README content is already covered by ours.
- **Checked on GitHub:** public; "MIT License" detected; 113 commits, the same as local; no `data/`; `desktop/` holds only source (no `node_modules`, `build` or `dist`).

### Release builds on GitHub Actions (Qadam 4) — code commits `2302df7`, `9ec4f82`

- **`.github/workflows/release.yml`:**
  - **Triggers:** a `v*` tag, or a manual run, which builds and tests only.
  - **Build matrix:** `macos-latest` builds arm64 and x64 `.dmg`; `windows-latest` builds the NSIS `.exe`.
  - **Steps:** `npm ci` (root with `--ignore-scripts`; `desktop/` with scripts, so Electron downloads itself). Unit tests run on the Mac runner. Then `scripts/build-desktop.js dist mac|win`, `scripts/smoke-desktop.js`, and upload of the installers.
  - **Release job** (tags only, `contents: write`): checks that the tag matches `package.json`, writes `latest.json` from the annotated tag's message lines (`scripts/release-feed.js --notes-from-tag`), and runs `gh release create` with the three installers, `latest.json` and install notes.
  - **Pinned actions:** checkout v7.0.1 (`3d3c42e…`), setup-node v7.1.0 (`949feb2…`), upload-artifact v7.0.2 (`cf430e0…`), download-artifact v8.0.2 (`9000827…`). Each is the newest release at least two weeks old.
  - Top-level permissions are `contents: read`, and steps run in `bash`.
- **Installer names never change:** `Netfare-mac-arm64.dmg`, `Netfare-mac-x64.dmg` and `Netfare-windows-x64.exe`, so `…/releases/latest/download/<file>` always points at the newest version.
  - The NSIS installer is per-user, with a choosable folder and a "Netfare" shortcut.
  - The Hide, Hide Others and Show All menu items exist only on a Mac.
- **`scripts/build-desktop.js`:** runs npm, Electron and electron-builder through node, so the same commands work on Windows; `dist` takes `mac` or `win`. The staged install uses `--ignore-scripts`: better-sqlite3 13 ships `win32-x64` and darwin prebuilds, and without the flag npm runs node-gyp, which needs Visual Studio on Windows.
- **`scripts/smoke-desktop.js` (new):** opens the packaged app (Mac or Windows) with a temporary app folder and port 4397, clicks "Start new books here", and checks `/api/health` and that `accounting.db` was created.
- **Update check:**
  - Netfare's GitHub releases are now the default address (`settings.update_feed` blank). `off` turns checking off, and Settings → Updates gained a "Check for new versions" switch.
  - Redirects are followed by hand, up to 5, https only; a 404 on the default address says "No Netfare release has been published yet".
  - `NETFARE_UPDATE_FEED` overrides the default; the test servers set it to `off`, so tests never reach the internet.
- **Workflow permission:** pushing workflow files needed the `workflow` scope (`gh auth refresh -s workflow`). The first device code was never authorized; the second (`79D1-1EC9`) worked.
- **Trial runs (manual):**
  - Run 41438222363 (`2302df7`): Mac passed. Windows built the `.exe`, but root `npm ci` had failed on node-gyp. PowerShell carried on, so the smoke test failed on a missing `playwright-core`. That led to `9ec4f82`.
  - Run 41439053865 (`9ec4f82`): **Success** on both. The artifacts were netfare-mac (276 MB) and netfare-win (125 MB), and the Windows smoke test passed.
  - During the runs `api.github.com` stopped resolving on this network for a few minutes while `github.com` worked. The result was read from the run page.
- **Local checks:**
  - `npm run check`: 219 files OK.
  - `npm test`: 224 passed.
  - `npm run test:e2e`: 42 passed.
  - Both Mac builds were made here, and the smoke test passed.
- **Not done yet:** publishing a real release (a tag), and a person opening the Windows app on a Windows PC.

### First public release: Netfare 1.0.0 (2026-11-02)

- **Tag:** with the user's OK, the annotated tag `v1.0.0` was made on `0190a32` with seven note lines (features), and pushed.
- **Release:** run 41439758691: Build (mac), Build (win) and Publish release all succeeded. https://github.com/ShikraDeveloper/Netfare/releases/tag/v1.0.0 holds:
  - `Netfare-mac-arm64.dmg` (142 MB);
  - `Netfare-mac-x64.dmg` (146 MB);
  - `Netfare-windows-x64.exe` (130 MB);
  - `latest.json`.
- **Checked after publishing:**
  - Each `https://github.com/ShikraDeveloper/Netfare/releases/latest/download/<file>` link redirects to `release-assets.githubusercontent.com` with HTTP 200.
  - `latest.json` holds version 1.0.0, the seven notes, versioned download links and the release page.
  - The app's own update check (`server/services/updates.js`, default address, temporary data folder) read it: latest 1.0.0, not newer than the installed 1.0.0, no error.
- **Not checked yet:** a person installing from the release on a Mac (Open Anyway) and on a Windows PC (SmartScreen → Run anyway).

### Website / landing page (Qadam 5) — code commits `8dca97f`, `9534076`

- **`website/` (plain HTML, CSS and JS, no build step, 940 KB):**
  - **Hero:** an OS-aware Download button. Mac Apple Silicon or Intel comes from userAgentData architecture or the WebGL renderer; Windows and phones are handled too. It links to the stable `releases/latest/download/` files.
  - **Sections:** a strip of key facts, nine feature cards, real screenshots captured from demo data on a throwaway server (invoices, booking, DSR, rights; JPEG), For your team, How it works (diagram), Download (three cards, with "your computer" highlighted), and install steps for Mac (Open Anyway), Windows (SmartScreen) and the first start.
  - **What's new:** read live from `api.github.com/repos/ShikraDeveloper/Netfare/releases/latest`, as text only. If that fails, built-in text shows.
  - **FAQ** and footer.
  - **Look:** brand fonts (Bricolage Grotesque, Quicksand) and colours, light and dark, a phone layout, and a strict meta CSP (fetch only to api.github.com).
  - **Checks:** desktop and phone, light and dark — no horizontal scroll, no script errors, axe WCAG 2.1 AA clean. 16 light-mode contrast issues were fixed by darkening the text accent to `#1a6a9e`.
- **Hosting:** the user will host the page on their own website, not GitHub Pages.
  - So the Pages workflow from `8dca97f` was removed in `9534076`.
  - `npm run website:zip` makes `netfare-website.zip` (751 KB, git-ignored).
  - README has the hosting checklist: keep the paths, use https, allow CSP `connect-src` for api.github.com, set `og:image` to a full address.
  - The zip was tested when served from a `/netfare/` sub-folder: no 404s, no errors, fonts load, the live version shows and the Download link is right.
- **Not pushed yet:** `8dca97f` and `9534076` are local only. The user chose not to publish via Pages, so a push is asked separately.

(`8dca97f`, `9534076` and `ae3eb84` were pushed later with the user's OK.)

### Netfare installed on the user's Mac (2026-11-02)

- **Found:** the user was running the desktop app from the build folder `desktop/dist/mac/Netfare.app`. That is the **Intel** build, running under Rosetta, and the build folder is wiped by every `desktop:dist`.
  - Its books are at `~/Library/Application Support/Netfare/data`: Shikra Travel FZE, admin `jamal`, 1 customer, 2 suppliers, 2 visas, 2 invoices, 2 payments, 3 bills, 8 entries; integrity ok on a copy.
  - The desktop app was listening on 127.0.0.1:4173. The old `npm start` server (project `data/`, nearly empty) was not running, so these are now two separate sets of books. The user was advised to use only the desktop app.
- **Install (user's OK):**
  1. Quit the app gracefully (`osascript … quit`); the WAL files disappeared.
  2. Made the safety copy `backups/netfare-2026-11-02T17-19-16-000Z-pre-install.db` (integrity ok, 2 invoices, 8 entries).
  3. Downloaded the v1.0.0 `Netfare-mac-arm64.dmg` from GitHub; its SHA-256 matched the release digest.
  4. Copied it with `ditto` to `/Applications/Netfare.app` (arm64) and opened it: health ok, `setup_needed: false`, and the same `accounting.db` is open.

### Mac signing fix and release 1.0.1 — code commit `7d77bf4`, tag `v1.0.1`

- **Problem:** the installed v1.0.0 failed `codesign --verify` ("code has no resources but signature indicates they must be present"). Only Electron's linker signature on the main binary (identifier "Electron") was present, because `CSC_IDENTITY_AUTO_DISCOVERY=false` skipped bundle signing. A browser-downloaded (quarantined) copy is then reported as **damaged**, without Open Anyway.
- **Fix:** `desktop/package.json` sets `mac.identity: "-"` (electron-builder 26 ad-hoc signing) and `hardenedRuntime: false`, which electron-builder documents as needed for ad-hoc signing; otherwise library validation rejects Electron's frameworks.
- **Local checks:**
  - both builds pass `codesign --verify --deep --strict`, identifier `com.shikragroup.netfare`, Signature=adhoc;
  - the smoke test passed;
  - a quarantined copy gets `spctl` "rejected" (not notarized, so Open Anyway works); `syspolicy_check distribution` only warns "Adhoc Signed App".
- **Version 1.0.1:** set in `package.json`, `package-lock.json` and `desktop/package.json`; README explains the signing. `npm run check` 220 files OK, `npm test` 224 passed, `npm run test:e2e` 42 passed.
- **Release:** tag `v1.0.1` (two note lines), run 41491088053: Build (mac), Build (win) and Publish release all succeeded. The assets are arm64 dmg 141 MB, x64 dmg 148 MB, Windows exe 130 MB, and `latest.json`.
- **Checked from GitHub:** both released dmgs match their digests, contain version 1.0.1 (arm64 and x86_64), pass deep verify (ad-hoc, `com.shikragroup.netfare`), and a quarantined copy is "rejected", not damaged. `latest.json` reports 1.0.1, which the update check counts as newer than the installed 1.0.0.

(The changes.md record above was pushed later with the user's OK. On the user's Mac the 1.0.1 dmg was downloaded in Safari and installed. macOS showed "Apple could not verify Netfare" — not "damaged" — and Open Anyway worked. Netfare 1.0.1 runs from /Applications on the same books.)

### Created by on documents, staff in the DSR — code commit `8536b1a`

- **Schema:** `created_by TEXT NOT NULL DEFAULT ''` (the signed-in user's full name) is added by migration to 21 tables: bookings, visa_applications, visa_groups, visa_deposits, invoices, payments, customer_advances, credit_notes, refunds, cancellations, bills, bill_payments, supplier_credit_notes, portal_topups, portal_refunds, portal_credits, cash_deposits, post_dated_cheques, card_settlements, petty_cash_counts and journal_entries.
- **Stamping:**
  - `postEntry` writes it for every posting. New `server/created-by.js` (`markCreated(db, table, id)`, limited to these tables) stamps the other 30 insert sites: 24 were found by script after `const X = Number(info.lastInsertRowid)`; 6 were done by hand in visa-deposits (3), advances, visas (groups) and cheques.
  - Records from before logins, and records made by scripts, stay blank. Sample data takes the name of the admin who loaded it.
  - It is a plain UPDATE after the insert, so `updated_at` (edit versions) is unchanged.
- **Pages:** booking, visa, invoice, bill, receipt, refund, credit note, cancellation and supplier credit subtitles end with "· by <name>" (`createdByText` in ui.js).
- **DSR:**
  - **Who made each sale:** each item has `staff` — the booking's or visa's creator, else the invoice's; for a cancellation, its own creator. "Not recorded" if blank.
  - **Display:** each ticket, visa, service and cancellation row shows "by <name>".
  - **Staff picker:** "Staff: All staff / names", shown when there are two or more names, and not printed. It sends `?staff=` and narrows sales and cancellations to that person. Money collected, refunds and money paid out stay for everyone, and the header shows the name.
  - **Sales by staff:** a table under the Summary (sales count, amount, gross profit with Show profit) always covers the whole period.
- **Tests:**
  - New `test/created-by.test.js`: every tracked table has the column; a signed-in posting carries the name while a script posting is blank; untracked tables are refused.
  - New HTTP test: a staff user's booking, its invoice and the invoice's journal entry carry her name, while the admin's booking carries the admin's; the DSR's staff totals and the staff filter are checked.
  - `npm run check` 222 files OK, `npm test` 227 passed, `npm run test:e2e` 42 passed.
- **Visual check on a throwaway server (demo data plus 3 bookings by two users):** the booking subtitle reads "… · Confirmed · by Omar Siddiqui"; the DSR shows the "by" lines, Sales by staff (Omar 2 · 4,400.00; Aisha 1 · -2,690.00 net of a demo cancellation), and the Omar filter (2 rows, name in the header). No errors.
- **Not yet in the desktop app:** the user runs the desktop app (1.0.1), so this reaches them only in a new release (1.0.2). Not pushed yet.

(`8536b1a` and `33fe5c5` were pushed without a tag at the user's choice, so 1.0.1 is still the latest release.)

### Second copy of backups — code commit `5b58d60`

Until now every backup sat on the same computer as the books.

- **`server/services/backup-mirror.js` (new):**
  - **Copying:** after every backup made by `createDatabaseBackup` (automatic, manual, Save locally, pre-demo/pre-reset), the file is copied to `<chosen folder>/Netfare backups/`. It is written as `*.copying`, then renamed and made owner-only. The newest 30 `netfare-*/ledgerly-*.db` there are kept.
  - **Missing folder** (unplugged USB, signed-out cloud app): the backup is still made, the error is saved in `settings.backup_mirror_error` and shown, and the 6-hourly auto-backup check copies the newest local backup once the folder is back. Download copies are not mirrored.
  - **Suggestions:** on a Mac, iCloud Drive, `~/Library/CloudStorage` (Google Drive "My Drive", OneDrive, Dropbox), `~/Dropbox`, and other volumes under `/Volumes` except the system disk. On Windows, OneDrive / Dropbox / Google Drive under the user folder, a Google Drive letter, and other drive letters.
  - **Rules:** the folder must be absolute, existing, writable (a test file is written and removed) and outside Netfare's own data folder.
- **Settings:** new columns `backup_mirror_dir`, `backup_mirror_at` and `backup_mirror_error`, added by migration. Scripts that open an older database without them are tolerated.
- **API (admin-only):** `GET`/`PUT /api/admin/backup-mirror` and `POST /api/admin/backup-mirror/copy`. Saving a folder makes a fresh backup and copies it at once. Changes are audited ("Backup copy" enable/disable).
- **Settings card "Second copy of backups":**
  - an amber warning while backups are only on this computer;
  - a picker (Not copied anywhere / the suggestions / Another folder… with a path field), Save and Copy now;
  - the status (where, last copy, how many kept, or the last error);
  - a note on how to restore from there (`npm run restore`, or "Start from a backup" in the desktop app).
- **Tests:**
  - New `test/backup-mirror.test.js`: folder rules; each backup is copied; only the newest 30 are kept (35 old files pruned); owner-only copy; with an unplugged folder the backup is still made and the error recorded; the copy catches up when the folder is back; nothing happens when the newest is already there; turning it off stops copying.
  - New HTTP test: staff get 403; a relative path gets 400; saving copies one backup at once; Copy now makes two; clearing turns it off.
  - `npm run check` 225 files OK, `npm test` 231 passed, `npm run test:e2e` 42 passed.
- **Visual check on a throwaway server:** on this Mac it suggests "iCloud Drive" and "Drive: Mac SSD". Nothing was saved to them. No errors.
- **Not in the desktop app yet:** it needs a release (1.0.2, with "Created by" and DSR staff). Not pushed yet.

## 2026-11-03

### Security audit run-2 (changed code since run-1)

A source-only audit of everything changed since run-1 (`e9124c3..ffc4270`), using the Cloudflare security-audit skill. 38 agents ran; nothing was executed and no real data was touched.

- **Result:** 0 confirmed findings and 9 "needs validation" leads. 7 of the 9 run-1 leads are now fixed in source.
- **Reports** (outside the repo): `~/security-audit-skill/ledgerly/run-2/REPORT.md` and `NEEDS-VALIDATION.md`.
- **The 3 staff-rights leads are fixed below.** The other 6 each depend on one office fact, so they are left as leads:
  - login lockout used to keep the admin out;
  - plain http on the office LAN;
  - a backup file from someone else (table definitions are kept);
  - the session cookie reaching other ports on the same Mac;
  - a custom Windows install folder;
  - another user holding port 4173 on a shared PC.

### Staff-rights bypasses closed — code commit `ae295f8`

Fixes the three audit leads that needed no special office setup. Each one let a staff user go beyond the rights the admin gave them.

- **`/VOID` in another case** (`server/permissions.js`): the void check was case-sensitive, but Express routes are not. So `POST /api/invoices/5/VOID` voided an invoice with only Edit rights. The check now ignores case.
- **Void under other names:** three actions undo or cancel records but did not need the void right. They now do:
  - `POST /visa-deposits/:id/void-last` (undo a deposit step);
  - `POST /visas/:id/reject` (the same cancellation as Cancel);
  - `POST /opening-balances` with no non-zero amounts, which reverses the posted entry the same way Clear does.

  Saving opening balances that have amounts, and deposit refunds, stay normal edits.
- **Encoded attachment id:** `GET /api/attachments/%35/download?entity_type=booking` skipped the lookup of the file's real area, because `req.path` is not decoded but the route's `:id` is. A staff user with bookings rights could open any file, passport scans included. An attachment id must now be plain digits, and the area always comes from the stored row.
- **UI** (`public/js/app.js`): staff without the void right no longer see these buttons:
  - the deposit "Void the latest step";
  - visa Reject;
  - opening-balance Clear.
- **Tests** (`test/permissions.test.js`): 3 new tests cover:
  - upper- and mixed-case void and cancel;
  - `void-last` and `reject`;
  - empty, zero and missing opening-balance saves;
  - encoded attachment ids on download and delete.
- **Checks:** `npm run check` 225 files OK, `npm test` 234 passed, `npm run test:e2e` 42 passed, all on a temporary data folder.
- **Not in the desktop app yet:** it needs release 1.0.2. Not pushed yet. (Both commits were pushed later with the user's OK.)

### Release 1.0.2 — code commit `64b4391`, tag `v1.0.2`

- **Version:** 1.0.2 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm run check` 225 files OK, and `npm test` 234 passed.
- **What it brings to the desktop app:**
  - "Created by" on documents;
  - staff in the DSR;
  - the second copy of backups;
  - the staff-rights fixes from audit run-2.
- **Release:** tag `v1.0.2` (three note lines), run 41618596717. Build (mac), Build (win) and Publish release all succeeded. The assets are:
  - arm64 dmg, 142 MB;
  - x64 dmg, 149 MB;
  - Windows exe, 131 MB;
  - `latest.json`.
- **Checked:** `releases/latest/download/latest.json` reports 1.0.2 with the three notes and the v1.0.2 download links. The 1.0.1 app on the user's Mac should now show the update banner to the admin.
- **Not checked:** the released dmgs were not downloaded and verified on this Mac this time.
- **On the user's Mac:** no banner appeared. The user updated to 1.0.2 through Settings → "Check for updates".

### Notification bell for updates — code commit `219733a`

- **Why the banner did not appear:** the app checks once when it opens, and the server kept the answer (and any error) for 24 hours. An app that was already open before 1.0.2 was published kept saying "up to date".
- **Fix** (`server/services/updates.js`, `public/js/updates.js`):
  - the server goes to GitHub at most every 3 hours, and retries a failed check (no internet) after 15 minutes;
  - the open app asks again every hour.
- **Bell instead of the banner** (`public/index.html`, `public/js/updates.js`, `public/css/styles.css`, a `bell` icon in `ui.js`):
  - a bell in the top bar, top right, for the admin only;
  - a red dot shows while there is a version the admin has not seen. Opening the bell removes the dot (stored per browser);
  - the panel shows "Netfare X is available", the current version and the release date, with What's new and Download. With nothing new it shows "No new notifications";
  - on a phone the bell stays next to the page title.
- **Tests:**
  - `test/updates.test.js` adds: a release published while the app is open shows within 3 hours, and a failed check is retried after 15 minutes;
  - `npm run check` 225 files OK, `npm test` 235 passed, `npm run test:e2e` 42 passed.
- **Visual check:** a throwaway server (temp data, a local test feed reporting 9.9.9), on desktop, at phone width and in dark mode. The dot, the panel and What's new all worked. The light-only hover colour of icon buttons was fixed for the bell.
- **Not in the desktop app yet:** it needs release 1.0.3. Not pushed yet. (Pushed later with the user's OK.)

## 2026-11-04

### Lockout per computer, safer restores, staff settings — code commit `fe4520c`

Three more leads from audit run-2. These ones don't depend on the office setup to be worth fixing.

- **Login lockout** (`server/services/auth.js`, `server/routes/auth.js`):
  - Old behaviour: 5 wrong passwords locked the account itself for 5 minutes. Anyone who could reach the sign-in page could keep the admin locked out with about one request a minute.
  - Now the count is kept per computer (the connection's address) and username. 5 wrong tries lock only that computer for that name. A computer that gets 20 wrong across any usernames is locked for 5 minutes as a whole.
  - The admin at the main computer, or at any other computer, still signs in.
  - Unknown and known usernames get the same answers. The counts are kept in memory, newest 5,000.
- **Restore** (`scripts/restore.js`, `server/services/auth.js`):
  - A backup whose `users` table makes new accounts admins by default is refused, with the message "backup has a changed users table (new users would become admins)".
  - `createUser` now sets `is_admin = 0`, `is_active = 1` and `must_change_password = 0` itself, instead of trusting table defaults.
  - Stored scrypt hashes above N 2^17, r 16 or p 4 are refused rather than computed, so a restored hash cannot stall sign-in.
- **Staff settings** (`server/routes/settings.js`): `GET` and `PUT /api/settings` leave these out for staff:
  - `backup_mirror_dir`, `backup_mirror_at`, `backup_mirror_error`;
  - `update_feed`;
  - `lan_enabled`, `lan_hosts`.

  The admin still gets everything. The client only reads them from admin endpoints.
- **Tests:**
  - `auth.test.js`:
    - a lock from one address does not stop another;
    - the lock ends after 5 minutes;
    - many usernames from one computer;
    - extreme hash costs are refused;
    - a table defaulting to admin still gives staff `is_admin = 0`.
  - `hardening.test.js`: restore refuses the changed users table.
  - `http-security.test.js`: staff do not see the admin-only settings.
  - `npm run check` 225 files OK, `npm test` 239 passed, `npm run test:e2e` 42 passed.
- **Audit leads still open:**
  - plain http on the office LAN (use Tailscale);
  - the session cookie reaching other ports when used in a browser;
  - a custom Windows install folder;
  - port squatting on a shared PC.

### Release 1.0.3 prepared — code commit `4e464c0`, tag `v1.0.3` (local only)

- Version 1.0.3 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm test` 239 passed.
- The annotated tag `v1.0.3` has three note lines (the bell; lockout per computer; restore and staff settings). Pushing the tag was held back: the user chose "Push only", so the commits are on GitHub but no release has been built. Pushing the tag starts the release.

### Website address — code commit `ab39af6`

- The user's site address is **https://shikragroup.com/netfare/**.
- `website/index.html`:
  - the share preview now uses absolute addresses: `og:url`, `og:image` (with 1200×630 size), `link rel="canonical"`;
  - `twitter:card` is `summary_large_image`.
- The app's Settings → About card has a **Website** row linking to the site. In the desktop app it opens in the browser.
- The README hosting notes give the address.
- `npm run check` OK, `npm test` 239 passed. The About card was checked on a throwaway server. `netfare-website.zip` was rebuilt (19 files).
- **Not live yet:** on 2026-11-04 every path on shikragroup.com (including `/netfare`) served a parking page that redirects to `/lander`. The user still needs to upload the zip's contents into a `netfare` folder there.

### Bank charges on top-ups, top-ups on credit portals — code commit `ab1b6df`

The user asked for bank charges on top-ups, and for top-ups on credit-account portals as well. They chose:
- on a credit portal, a top-up pays the oldest open bills first;
- bank charges are an optional field on each top-up.

- **Bank charges** (`server/services/portals/transactions.js`, migration `portal_topups.bank_charges_cents`):
  - the top-up form has the shared "Bank charges (optional)" field, which is hidden for Cash;
  - the portal gets the full amount, and the charges come out of the bank to 6700 Bank Charges in the same entry (Dr 1400 · Dr 6700 · Cr bank), so a void reverses both;
  - the wallet list shows "bank charges AED x".
- **Credit portals:**
  - `topUp` no longer refuses them. After posting the top-up, `payOpenBills` settles the supplier's received bills dated on or before the top-up date, oldest due first, through `settleBillFromPortal` (Dr 2000 · Cr 1400, a `Portal wallet` bill payment). Bills dated later wait.
  - Money left over stays as the portal balance (an advance). `autoSettleBill` now uses it for the next bills when a booking or visa is issued. With no advance it returns nothing, so there is no "portal has no balance" warning on credit.
  - Left-over money can be withdrawn. The Advances to Suppliers ledger check already counts every portal's balance.
  - Voiding a credit top-up that already paid bills says: delete those bill payments first, then void.
- **Credit portal page:**
  - a Top up button (in the header, for active portals);
  - a **Top-ups** card with Withdraw when money is left;
  - "· AED x advance" under Balance due;
  - the form subtitle shows the balance due, and after saving the toast says how many bills were paid.
- **Tests:**
  - new `test/portal-topups.test.js`:
    - charges and their void;
    - oldest-first payment across two top-ups;
    - the advance paying a later bill;
    - no warning on credit;
    - withdrawing the left-over;
  - the old test that expected credit portals to refuse top-ups was updated to the new rule;
  - `npm run check` 226 files OK, `npm test` 243 passed, `npm run test:e2e` 42 passed.
- **Visual check:** on a throwaway server, a credit portal with bills of 4,000 + 6,000 + 2,000 and a 9,000 top-up with 25 charges. Two bills were paid and the toast said "paid 2 bills". Balance due went to 3,000 and credit available to 47,000. The entry was 1400 Dr 9,000 / bank Cr 9,000 / 6700 Dr 25 / bank Cr 25.
- **Release note:** the local tag `v1.0.3` points at `4e464c0`, before this change. Before releasing, move the tag to the latest commit (`git tag -f -a v1.0.3 …`) so 1.0.3 includes it.

### Opening balance on new customers, suppliers and portals — code commit `83da538`

The user asked for an opening balance when a portal or supplier is created (admin only), and for customers too. They chose both directions, and an "As of" date that the admin picks.

- **Forms** (`public/js/opening-balance.js`, used by `views/parties.js` and `views/portals.js`):
  - the new customer, supplier and portal forms have a folded "Opening balance (optional, admin only)" section with who owes whom, the amount, and an As of date (default today);
  - staff never see it, and it is not on the edit forms.
- **Server** (`server/services/party-opening.js`, called from `POST /api/customers`, `/api/vendors`, `/api/portals` in the same transaction): each balance becomes an ordinary document against 3900 Opening Balance Equity, so it shows on statements and aging and is settled the normal way.

  | Who | Direction | Document | Entry |
  |---|---|---|---|
  | Customer | owes us | invoice | Dr 1100 · Cr 3900 |
  | Customer | we owe them | customer credit | Dr 3900 · Cr 2450 |
  | Supplier | we owe them | bill | Dr 3900 · Cr 2000 |
  | Supplier | owes us | supplier credit | Dr 1450 · Cr 3900 |
  | Portal | money held on it | portal balance (top-up, method "Opening balance") | Dr 1400 · Cr 3900 |
  | Portal | owed to its supplier | bill linked to the portal | Dr 3900 · Cr 2000 |

  - The documents use the normal numbering and carry one line "Opening balance" on 3900. They are audited as created.
  - The routes refuse an `opening` from staff with "Only the admin can enter an opening balance".
- **Not sales:** new column `is_opening` on invoices, bills, credit notes and supplier credit notes. The daily sales report (and so the DSR) leaves out opening invoices. Payments against them still appear as collections.
- **Tests:**
  - new `test/party-opening.test.js`:
    - an opening invoice is paid normally and is not a sale;
    - credit, bill and supplier credit;
    - portal balance and portal bill;
    - the books balance and every ledger check matches;
  - `http-security.test.js`: the admin creates a customer with an opening invoice; staff with customers/suppliers Edit are refused only when they send an opening balance;
  - `npm run check` 228 files OK, `npm test` 248 passed, `npm run test:e2e` 42 passed.
- **Visual check:** on a throwaway server, the customer form showed the folded section, the two choices, the amount and the As of date. A customer with AED 5,000 opening gave invoice INV-2026-0001 (sent, line "Opening balance / 3900"). A supplier with AED 2,500 gave bill BILL-2026-0001 (received). An opening invoice dated in the past shows as Overdue, as an old debt should.

### Receive payment: one payment for several invoices — code commit `9a31dd9`

The user asked how a customer's single payment of 700 for two visas (350 + 350) would show. Before this, each invoice had to be paid separately (two bank lines), or the money had to go through a customer advance by hand.

- **Customer balance page:** new **Receive payment** button (Record advance stays as a secondary button). The form has:
  - amount, date, method, received-into account, reference, and the shared "Bank charges (optional)" field;
  - the customer's open invoices with their visa, applicant or booking. Typing the amount shares it out oldest first, never more than each balance; the shares can be changed;
  - invoices dated after the payment cannot take a share;
  - "X not used for an invoice: it stays as the customer's advance".
- **How it is stored** (`receivePayment` in `server/services/advances.js`, `POST /api/advances/receipts`): the receipt is a customer advance with the new `is_receipt = 1`, applied straight away to each chosen invoice. That gives:
  - one bank entry for the full amount (Dr bank · Cr 2400, plus Dr 6700 · Cr bank for charges);
  - one Dr 2400 · Cr 1100 payment per invoice, shown with the receipt's own method and its number as reference.

  Voiding the receipt (void advance) undoes every share and the charges. Deleting one share on an invoice returns that money to the receipt as advance.
- **Advances in general:**
  - they now take bank charges (`customer_advances.bank_charges_cents`);
  - `applyAdvance` accepts an optional `amount_cents` cap.
- **Receipt:** new printable page `#/customer-receipts/:id` (`views/customer-receipt.js`, `GET /api/advances/:id/receipt`). It shows:
  - the amount in words;
  - every invoice paid, with its total, the amount paid now and the balance now;
  - any amount kept as advance.

  An invoice's receipt link (`#/receipts/:paymentId`) for a share opens this combined receipt. Receipts that still hold an advance link to it from the advances table. The number uses the advance series (ADV-…).
- **Tests:**
  - new `test/customer-receipts.test.js`:
    - 700 for 350 + 350 gives one receipt, a single bank line of 700, and both invoices paid;
    - chosen shares with the rest kept as advance, and bank charges;
    - refusals: a later-dated invoice, shares above the amount, a share above an invoice balance;
    - a void undoes everything;
    - the ledger checks match;
  - `npm run check` 231 files OK, `npm test` 251 passed, `npm run test:e2e` 42 passed.
- **Visual check:** on a throwaway server, a customer with two AED 350 visa invoices. Typing 700 filled 350 + 350. Record payment opened receipt ADV-2026-0001 (AED 700, "UAE Dirhams Seven Hundred Only", both invoices at balance 0). The invoice receipt link redirected to it.

### Customer nationality and documents; nationality type-ahead — code commit `1ea8c6f`

The user asked for a nationality on customers, documents per customer (Emirates ID, passport…), and nationalities that suggest themselves while typing.

- **Nationality on customers:**
  - new column `customers.nationality`, saved by `POST`/`PUT /api/customers` (max 80);
  - a Nationality field on the new and edit customer forms;
  - shown under the name on the customer's balance page;
  - on a visa, when the customer is the one travelling, their saved nationality fills an empty Nationality field.
- **Customer documents:**
  - a **Documents** card ("Emirates ID, passport and other papers for this customer") on the customer's balance page, built on the attachments component (which now takes a `title`);
  - attachments take the new entity type `customer`. The `attachments` CHECK constraint is widened by rebuilding the table once (the existing migration now checks for `'customer'`);
  - access follows the customers right (`ATTACHMENT_AREAS.customer = 'customers'`);
  - deleting a customer deletes their documents in the same transaction.
- **Type-ahead** (`public/js/nationalities.js`): one shared `<datalist>` of 194 nationalities, added to the page on first use. It is on the customer form, the visa form, group visa applicants and the invoice beneficiary. Typing "Pak" offers "Pakistani"; free text still works.
- **Tests:**
  - `http-security.test.js`:
    - nationality is saved and changed;
    - a passport PDF is uploaded and listed for a customer;
    - staff without customers rights get 403 on the download, staff with customers View get 200;
    - deleting the customer removes the file;
  - `npm run check` 232 files OK, `npm test` 252 passed, `npm run test:e2e` 42 passed.
- **Visual check:** on a throwaway server:
  - the customer form shows Nationality, and typing "Pak" matches "Pakistani" from the 194-item list;
  - a saved customer's balance page shows "Pakistani · 0 open invoices" and the Documents card with Add file.

### Release 1.0.3 — tag `v1.0.3` on `a01d313`

- The unpushed local tag `v1.0.3` was moved from `4e464c0` to the latest commit `a01d313`, so 1.0.3 includes everything since 1.0.2. Its six note lines:
  - the notification bell;
  - Receive payment;
  - top-up bank charges and credit-portal top-ups;
  - opening balances on new records;
  - customer nationality and documents;
  - the security fixes (lockout per computer, safer restores, admin-only settings hidden from staff).
- Release run 41723922990: Build (mac), Build (win) and Publish release all succeeded. The assets are:
  - arm64 dmg, 142 MB;
  - x64 dmg, 149 MB;
  - Windows exe, 131 MB;
  - `latest.json`.
- **Checked:** `releases/latest/download/latest.json` reports 1.0.3 with the six notes.
- **Next:** the user's 1.0.2 app has the old update check (once at start, cached 24 hours, no bell). To see 1.0.3 it needs a restart of the app, or Settings → Check for updates. From 1.0.3 on, the bell checks every few hours.
- **Not checked:** the released dmgs were not downloaded and verified on this Mac.

### Customers list opens the customer's page — code commit `fc71065`

- The user, on 1.0.3, could not find Receive payment or the customer documents. Both live on the customer's balance page (`#/customer-balances/:id`), and the Customers list had no link to it, only Statement, Edit, Archive and Delete.
- `public/js/views/parties.js`: on the Customers list, clicking a customer row (or Enter on the focused row) opens their page. A new Open icon (›, "Open customer: payments and documents") does the same. Suppliers are unchanged.
- Until the next release, in 1.0.3 the page is reached through Money back → Customer balances → the customer.
- Checks: `npm test` 252 passed, `npm run test:e2e` 42 passed. On a throwaway server, clicking "Bilal Ahmed" opened the balance page with Receive payment.

### Login lock cannot be dodged by changing address — code commit `5fa1bbe`

From the security check of everything since 1.0.2 (user: "jo abi changes kiye hy sub unka bus secuirty check ker lo"). One real weakness was found, plus two hardening notes that are not fixed.

- **Weakness (medium):** the 1.0.3 lockout counted per address and username. An attacker who keeps changing address escaped it, so password guessing had no cap:
  - other local users on Windows or Linux can use any 127.x address;
  - on the office LAN in office mode, a device can make new IPv6 addresses.

  Also, counts never expired, so a few typos spread over weeks added up to a lock.
- **Fix** (`server/services/auth.js`):
  - `sourceOf(address)` counts every loopback address (127.x, ::1, ::ffff:127.x) as one computer, and an IPv6 address by its /64 network;
  - a per-account cap across all other computers: 20 wrong passwords from elsewhere refuse that account from other computers for 15 minutes ("…or sign in at the main computer"). The main computer (loopback) still signs in. This map only tracks real accounts;
  - an unlocked count older than 5 minutes starts again.
- **Tests** (`test/auth.test.js`):
  - address grouping;
  - 127.0.0.2–6 lock 127.0.0.9;
  - 20 wrong from 20 different addresses lock the account for other computers but not for the main computer;
  - the account lock ends after 15 minutes;
  - 4 + 4 mistakes 7 minutes apart do not lock;
  - `npm test` 253 passed, `npm run test:e2e` 42 passed.
- **Hardening notes, not fixed:**
  - customer documents (passport, Emirates ID) are readable with Customers View;
  - the shared `/api/customers` picker list returns full rows (address, notes, nationality) to every staff user.
- **Accepted design, unchanged:**
  - staff with bookings/visas Edit can use Receive payment (as with advances before);
  - portals Edit staff can pay supplier bills through a credit-portal top-up (as with wallet settlement before).

### Release 1.0.4 — code commit `24d28d3`, tag `v1.0.4`

- Version 1.0.4 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm test` 253 passed.
- Two note lines: clicking a customer opens their page; the sign-in lock holds when the address changes.
- Release run 41727801559: all jobs succeeded. The assets are:
  - arm64 dmg, 142 MB;
  - x64 dmg, 149 MB;
  - Windows exe, 131 MB;
  - `latest.json`.
- **Checked:** `releases/latest/download/latest.json` reports 1.0.4.
- **First real bell test:** the user's 1.0.3 app has the bell, so a red dot should appear within 3 hours (or at once after restarting the app).
- **Not checked:** the released dmgs were not downloaded and verified on this Mac.

### Customer documents need Edit; customer picker list trimmed — code commit `a25a77a`

The two hardening notes from the 2026-11-04 security check, done at the user's request ("3 or 4 kero").

- **Documents** (`server/permissions.js`, `views/customer-balance-detail.js`):
  - listing, opening or adding a customer's documents (passport, Emirates ID) now needs Customers **Edit**. With View only, the server answers "You need Edit rights for Customers to open customer documents";
  - the Documents card is hidden from staff without Edit.
- **Picker list** (`server/routes/customers.js`, new `canViewArea` in `permissions.js`):
  - `GET /api/customers` is a shared read that every screen loads. Staff without any Customers right now get only `id`, `name`, `is_active` and `nationality` (nationality fills the visa form);
  - staff with Customers View or Edit, and the admin, get the full rows as before.
- **Tests** (`http-security.test.js`):
  - View-only staff get 403 on a customer document and on its list, and Edit staff get 200;
  - staff with no Customers right see exactly the four picker fields, while View staff still see email and balances;
  - `npm test` 253 passed, `npm run test:e2e` 42 passed.
- **Visual check:** on a throwaway server, a Customers View staff user opened a customer page and saw no Documents card.
- **Status:** user item 1 is done (1.0.4 update and bell). Item 2, checking the website, waits until the user puts it live.

### Guard against opening the old books; flaky sign-in test fixed — code commits `28333ea`, `afea7d2`

Pending items 3 and 4, at the user's request.

- **Old books guard** (`28333ea`, new `server/data-dir.js`): since the desktop app, the real books are in its own folder (`~/Library/Application Support/Netfare/data` on a Mac). Before this, `npm start`, `npm run backup`, `restore` and `reset-admin` still opened `data/` in this repo, the books from before the desktop app. Now one rule picks the folder for all of them (`db.js`, `services/backup.js`, `scripts/backup.js`, `scripts/restore.js`):
  - `LEDGERLY_DATA_DIR`, when set, always wins (the desktop app and every test set it);
  - otherwise, if the desktop app's `accounting.db` exists on this computer, they stop with a message naming both folders: "Stopped: your books are in the Netfare desktop app… Use the Netfare app instead";
  - `NETFARE_USE_REPO_DATA=1` opens the old folder on purpose;
  - with no desktop books, the old folder is used as before.

  On this Mac the message appears as intended. Checking it only tests whether the file exists; no database is opened. New `test/data-dir.test.js` covers the per-system folders and every branch, using pure checks only.
- **Flaky sign-in test** (`afea7d2`, `test/e2e/browser.test.js`): after the mismatched passwords, the test read `.modal-error` at once. The box is always in the modal (hidden and empty) and gets its text a moment later, so the read sometimes came back empty. It now waits for the visible box with "do not match". The test passed 10/10 runs on its own, and the full browser suite passed twice in a row.
- **Checks:** `npm run check` 234 files OK, `npm test` 255 passed, `npm run test:e2e` 42 passed (twice).

### Receipts numbered RCP-… — code commit `25d9455`

The user approved the optional item after an explanation: Receive payment receipts showed **ADV-…**, because they are stored as customer advances.

- **Numbers:** new series `receipt` in `services/numbering.js` (table `customer_advances`, counter `settings.next_receipt_number`, prefix `settings.receipt_prefix`, default `RCP`, both added by migration). `createAdvance(..., { receipt: true })` uses it.
  - Plain advances keep ADV-….
  - Existing receipts keep their old numbers.
- **Settings:** a "Receipt prefix" field next to the other prefixes. The example line reads "receipts like RCP-2026-0001". It is saved through `PUT /api/settings`.
- **Clear all data** resets `next_receipt_number`.
- **Tests:**
  - `test/customer-receipts.test.js`: a receipt is RCP-2026-…, an advance stays ADV-2026-…, and a Settings prefix "RV" gives RV-2026-…;
  - `npm test` 255 passed, `npm run test:e2e` 42 passed.
- **Visual check:** on a throwaway server, Settings showed "Receipt prefix: RCP".

### Release 1.0.5 — code commit `2d0cad5`, tag `v1.0.5`

- Version 1.0.5 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm test` 255 passed.
- Two note lines: RCP receipt numbers; customer documents need Edit, and the trimmed customer list. The old-books guard only matters for `npm start`, so it has no note.
- Release run 41808790500: all jobs succeeded. The assets are:
  - arm64 dmg, 142 MB;
  - x64 dmg, 149 MB;
  - Windows exe, 131 MB;
  - `latest.json`.
- **Checked:** `releases/latest/download/latest.json` reports 1.0.5.
- **Not checked:** the released dmgs were not downloaded and verified on this Mac.

### Attachments open and download in the desktop app — code commit `5dc7dd6`

The user reported that customer documents upload, but clicking one neither downloads nor previews it.

- **Cause:** the file name was a `target="_blank"` link to `/api/attachments/:id/download`. In the desktop app, `setWindowOpenHandler` denies every new window at Netfare's own address (it keeps the window on Netfare), so the click did nothing. This affected **every** attachment (customers, invoices, bills, bookings, visas…), not only customer documents. A normal browser was fine.
- **Server** (`server/routes/attachments.js`):
  - `?inline=1` serves PDF, PNG, JPEG, WebP and GIF with `Content-Disposition: inline`, and the Content-Type comes from the file name;
  - list rows carry `preview_url` for those files;
  - every saved (not previewed) file is now sent as `application/octet-stream`. Before, it used the type the uploader sent, which is untrusted.
- **Screen** (`public/js/attachments.js`):
  - a PDF or picture name opens the preview;
  - other names download;
  - every row has a Download icon (`<a download>`).
- **Desktop** (`desktop/main.js`):
  - a same-origin `/api/attachments/:id/download?inline=1` opens in a small viewer window: contextIsolation, sandbox, no Node, `plugins` on for the PDF viewer, no navigation, no new windows. It shares the sign-in;
  - every other same-origin window is still refused;
  - downloads ask where to save, starting in Downloads.
- **Checked:**
  - in a real Electron window (a throwaway script with playwright `_electron`, temp user data, `NETFARE_APP_DIR` = this repo): the PNG and the PDF each opened a viewer, and the main window stayed on Netfare;
  - Download fired `will-download` and the PDF was saved;
  - a `.txt` uploaded as `text/html` came back as octet-stream and attachment, even with `?inline=1`;
  - new HTTP test for these headers. `npm test` 256 passed, `npm run test:e2e` 42 passed.
- **Not checked:** the save dialog itself (it is native).

### Release 1.0.6 — code commit `08ed768`, tag `v1.0.6`

- Version 1.0.6 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm test` 256 passed.
- One note line: attachments open again (viewer for PDFs and pictures, a Download button on every file).
- The push hit GitHub "Internal Server Error" twice and went through on retry.
- Release run 41810555654: Build (mac), Build (win) and Publish release all succeeded. The local `gh run watch` exited 1 only because the network dropped while it was polling. The assets are:
  - arm64 dmg, 142 MB;
  - x64 dmg, 149 MB;
  - Windows exe, 131 MB;
  - `latest.json`.
- **Checked:** `latest.json` reports 1.0.6.
- **Not checked:** the released dmgs were not downloaded and verified on this Mac.

### Top menu option, search and New menu; side menu polished — code commit `1f1c63d`

The user asked about moving the side menu to the top with dropdowns. After three mockups (the third based on NN/g mega-menu research and Xero's navigation) they chose: build it, make Side or Top a choice in Settings, and polish the side menu the same way.

- **Shared menu** (new `public/js/menu.js`):
  - `MENU_GROUPS` gives each screen an icon and a one-line description, and each group its quick New actions (`?new=1` links, shown only with Edit on that area);
  - `SECTION_AREAS`, `canOpen` and `visibleGroups()` moved here from `app.js`. Rights still decide every link and action;
  - "More" is renamed **Bank and books**, Settings is its own group at the bottom, and Money back starts with Customer balances.
- **Choice** (Settings → Appearance → **Menu**: Side / Top):
  - saved per device in `netfare.menu`. `theme-boot.js` sets `html.menu-top` before the first paint;
  - phones (≤900 px) always use the side drawer and tab bar.
- **Top menu** (`#top-nav`, wide screens):
  - company and logo, Home, Travel, Sales, Money back, Suppliers, Bank and books, Reports;
  - groups open **on click** (NN/g: hover menus misfire and shut out keyboard users) into a panel with icon tiles and descriptions, quick New actions, and a **Recent** column of records opened on this device (`netfare.recent`, the last 20);
  - Escape or a click outside closes the panel, and `aria-expanded` is kept in step;
  - on the right: Search, + New, the update bell (moved in from the page header), Settings, and an account menu with change password and sign out;
  - the open screen's group is underlined, and its tile is highlighted.
- **Search:** "/" (or Ctrl/⌘ K) opens a box that finds screens, New actions, recent records, and customers, suppliers or portals by name (from the already-loaded lists, filtered by rights). Arrow keys and Enter work.
- **Side menu:** Search and + New at the top, descriptions as tooltips, a rounder active pill, Settings at the bottom.
- **Tests:**
  - new browser test: switching to Top hides the sidebar and moves the bell into the top menu;
  - a panel opens and closes with Escape, and an item navigates and marks its group;
  - "/" search goes to a customer;
  - the New menu shows; the top menu passes axe in light and dark;
  - switching back restores the sidebar and the bell;
  - the existing tests were updated for the "books" group key and the new item order;
  - `npm run check` 235 files OK, `npm test` 256 passed, `npm run test:e2e` 43 passed.
- **Visual check** (throwaway server with sample data, 1440 px and 375 px, light and dark):
  - the side menu with Search and New;
  - the top menu with the full-width Customer balances page;
  - the Travel, Suppliers and Bank and books panels (10 screens in three columns);
  - search for "rah" found the customer and the supplier;
  - the phone layout stayed the drawer and tab bar.

  Found and fixed: in dark mode an open group's name was too dark to read; and axe flagged two label mismatches (company link, account button).

### Release 1.0.7 — code commit `7326214`, tag `v1.0.7`

- Version 1.0.7 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm test` 256 passed.
- Two note lines: the Side or Top menu choice; search with / and + New.
- **Release run 41813948174:**
  - Build (mac) and Build (win) succeeded;
  - "Publish release" first failed with GitHub API **HTTP 502** while creating the release, with no draft left behind;
  - after a re-run of only the failed job (`gh run rerun --failed`), it succeeded using the same built artifacts.
- The assets are:
  - arm64 dmg, 142 MB;
  - x64 dmg, 149 MB;
  - Windows exe, 131 MB;
  - `latest.json`.
- The main push also hit one GitHub "Internal Server Error" and went through on retry.
- **Checked:** 1.0.7 is marked Latest, and `latest.json` reports 1.0.7 (for the first ~30 s the CDN still served 1.0.6).
- **Not checked:** the released dmgs were not downloaded and verified on this Mac.

### One contributor: history rewritten to ShikraDeveloper

- **Why:** The user wants GitHub Contributors to show only ShikraDeveloper. Claude appeared because 137 commits ended with a `Co-Authored-By: Claude` line, and Shikra-Travel appeared because 111 commits used `shikratravel@gmail.com`.
- **What changed:**
  - all 170 commits now have author and committer `ShikraDeveloper <254118030+ShikraDeveloper@users.noreply.github.com>`, with the Claude lines removed (`git filter-branch`);
  - dates, file contents and tag notes are unchanged; the final tree is identical;
  - tags `v1.0.0` to `v1.0.7` were moved to the rewritten commits;
  - every commit hash in this file was swapped for its new hash (116 places);
  - this repo's git identity is set to ShikraDeveloper, and new commits carry no Claude line.
- **Push:** main and the tags were force-pushed with the Release workflow disabled, so moving the tags did not rebuild or republish anything; the workflow was then turned back on.
- **Backup:** a bundle of the old history was kept outside the repo for this session.
- **Note:** any other clone of the repo must be cloned again. GitHub can take a while to refresh the Contributors list.

### Admin recovery key: forgot password and reset at the main computer — code commit `03285e3`

- **Why:** The sign-in screen had no "Forgot password?". A forgotten admin password could be reset only with `npm run reset-admin`, which the desktop app does not include. The user preferred a recovery key to security questions, so that a person at the main computer cannot reset the admin without the key.
- **Recovery key:**
  - The key looks like `NF-7KQM-4XTA-9PMW-2HRC`: 16 Crockford base-32 characters, 80 random bits.
  - Only a scrypt hash is stored, in new `users` columns: `recovery_key_hash`, `_created_at`, `_confirmed`, `_uses`.
  - Typed keys ignore case, dashes and spaces, and read O as 0 and I/L as 1.
- **When the admin sees it:**
  - The admin sees the key after the first sign-in, and on older books after updating. There are Copy and Print buttons (Print shows only the key sheet), and Continue unlocks after ticking "I saved the key".
  - A key that was shown but never ticked is replaced by a fresh one at the next sign-in.
- **Settings → Recovery key** (admin only):
  - shows when the key was made and how many times it was used;
  - "Make a new key" needs the admin password once a key is saved, and the old key stops working at once.
- **Sign-in → Forgot password?** tells staff to ask the admin and the admin to use Help → Reset admin password. On the main computer it also offers the reset button.
- **Reset** (`POST /api/auth/recovery/reset`):
  - accepted only from this computer (loopback); the office network gets 403;
  - five wrong keys lock it for 15 minutes;
  - on success: new password, unlock, other sessions end, the admin is signed in, and a new key is shown to save;
  - the audit log records it under the admin's name.
- **Desktop app:** Help → Reset admin password opens `/?reset=admin` on the main computer. On an office computer it says to go to the main computer. Help → Netfare on GitHub was added too.
- `npm run reset-admin` stays as the last resort. The README was updated.
- **Tests:** new `test/recovery-key.test.js` (4), an HTTP test for admin-only access and the reset, and e2e checks for Forgot password, the reset screen (with axe) and the Settings card.
  - The e2e setup saves the admin's key through the API.
  - `npm test` 261 passed, `npm run test:e2e` 43 passed.
- **Checked in the browser** on a temp data folder: the key after setup, a new key from Settings, the reset with a lower-case key typed with spaces, the new key after the reset, audit entries, and the dark Forgot box. There were no console errors.
- **Not checked:** the Help menu inside the built desktop app. It is checked when the next release is installed.

### Dashboard: "things pending" reminder — code commit `72b6107`

- **Why:** The Today box said "Nothing waiting. All caught up." while supplier bills, card money and other items were still open. The user asked for every pending item with its days pending, as one clean line that opens into categories (mockup approved).
- **What it shows:** one line with the count ("18 things pending"), how many are older than 30 days and the oldest. The count is red when something is over 30 days, otherwise amber; "All caught up" with a green tick when nothing is pending.
  - Click: the groups open, each with its count, total and oldest age.
  - Click a group: its oldest 5 items open, each linking to the record, plus "See all N".
  - Ages are grey for 0–7 days, amber for 8–30 and red for over 30; items not yet due show "due in N days".
- **Groups** (`server/services/reports/pending.js`, sent with `/api/reports/dashboard` as `pending`):
  - unpaid invoices and unpaid bills (counted from the due date);
  - card and payment link money still in 1030;
  - the settlement queue (refunds, credits, advances);
  - visa deposits to refund;
  - cheques dated today or earlier and not cleared, or bounced;
  - bank accounts not reconciled for over 31 days;
  - draft bookings, visas and invoices;
  - Compliance recurring bills due, and renewals or filings inside their reminder days.
- **Rights:** a staff user sees only the groups of areas they have a right to. Drafts are filtered by item.
- The old Today grid and its CSS were removed. `todo` stays in the dashboard data.
- **Tests:** new `test/pending.test.js` (5); the e2e dashboard check opens the line and a group, follows an item's link and runs axe. `npm test` 266 passed, `npm run test:e2e` 43 passed.
- **Checked in the browser** on demo data in a temp folder, in light and dark: 18 pending, oldest 180 days (the bank never reconciled). There were no console errors.

### Created by / last changed by on every record; "Prepared by" on prints — code commit `b38bf71`

- **Why:** The user wants a small line under everything created (customers, suppliers, invoices, bills and so on) saying who made it, and the same on documents (mockup approved). The user didn't choose whether "Prepared by" prints by default, so it is **on**.
- **What shows:**
  - **Detail pages** (invoice, bill, booking, visa, receipt, customer receipt, credit note, supplier credit, refund, cancellation, portal, customer balance): a line at the bottom saying "Created by Jamal · 4 Nov 2026, 3:12 pm · Last changed by Sara · …", in local time. The old "· by Name" in the page subtitle is gone.
    - `ui.js` `pageRecord()` places the line; it is put back if the page re-renders, and only while the address is still that page's.
  - **Edit forms** for customers, suppliers, portals and Compliance items show the same line.
  - **Uploaded files** show "… · by Sara".
  - **Printed invoice, receipt, customer receipt, credit note and refund** end with "Prepared by: Name" and a "Received by:" signature line. The screen line is hidden in print.
    - Settings → Invoicing defaults → **Print "Prepared by"**, a new column `settings.print_prepared_by`, default 1.
- **Server:**
  - `created_by` is now also kept for `customers`, `vendors`, `supplier_portals` and `compliance_items`.
  - New `changed_by` and `changed_at` columns on the ten versioned tables (`CHANGED_BY_TABLES` in `server/created-by.js`), stamped in `routes/index.js` on a successful `PUT /:kind/:id`, so the reply already carries them. A refused edit stamps nothing.
  - New column `attachments.uploaded_by`.
  - The customer balance page now returns `created_*` and `changed_*`.
- **Older records** keep a blank name and show only the date. Demo customers and suppliers are inserted directly, so they show only the date.
- **Phone fix:** a later `max-width: 900px` rule set the page's bottom padding to 44px, so the end of every page sat behind the bottom tab bar. It is 96px again.
- **Tests:** a new HTTP test (stamps, a refused edit, uploader, the print setting), an e2e check of the footer on a booking page, and `created-by.test.js` updated, because customers are now tracked on purpose. `npm test` 267 passed, `npm run test:e2e` 43 passed.
- **Checked in the browser** on a temp folder: the invoice footer with the Prepared by block in the page, the customer page and form after an edit, no stale footer after leaving a page, and no console errors.
- **Not checked:** an actual printout or PDF.

### Release 1.0.8 — code commit `97696b8`, tag `v1.0.8`

- Version 1.0.8 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm test` 267 passed.
- **What's in it:** the admin recovery key, the things-pending reminder, and the created-by / last-changed-by footers with "Prepared by" on prints. Three note lines.
- **Release run 41842860326:** Build (mac), Build (win) and Publish release all succeeded first time. Pushing main and the tag also went through first time.
- **Assets:**
  - arm64 dmg, 135 MB;
  - x64 dmg, 142 MB;
  - Windows exe, 125 MB;
  - `latest.json`.
- **Checked:** 1.0.8 is marked Latest, and `latest.json` reports 1.0.8.
- **Not checked:**
  - the installers on a real Mac or Windows PC;
  - the Help → Reset admin password menu in the built app;
  - a real printout of "Prepared by".

### Simplify, phase 1: dashboard, invoice page, New invoice form — code commit `6071fc7`

- **Why:** The user wants Netfare as simple as Linear or Apple Notes, every change good for UX, DX and AX without breaking anything. Before: 77 hints, 48 form notes, 75 card taglines, 79 page subtitles, 97 modal subtitles and 26 menu descriptions. The plan is pilot → buniyaad → screens group-wise → safai. The before/after mockup of 3 screens was approved ("Start Phase 1").
- **DESIGN.md** (new): the rules and the shared components, for people and agents. The rules:
  - no taglines or hints; fix the layout instead;
  - warnings that protect money stay;
  - one main action per screen, the rest in More;
  - detail on demand.
- **Check:** `scripts/copy-budget.js` counts hints, form notes, card taglines, `subtitle:` and menu `desc:` per browser file.
  - `npm run check` fails if a file goes over `scripts/copy-budget.json`. Helper text may only go down; lower it with `--write`.
  - Total went from 310 to 298.
- **ui.js:** `setHeader({ badge })`, plus the new `foldHtml` (folded section with a count) and `segmentedHtml`. **attachments.js:** `attachmentFoldHtml`.
- **Dashboard:**
  - no subtitle, and no page buttons: New is the one menu, shown in the page header on phones only;
  - 4 numbers (Cash, To collect, To pay, Profit · month), red when part is overdue, each linking to its screen;
  - ledger checks fold to one line with a ✓ count, open when something differs;
  - one chart (the expense donut is gone);
  - one Recent card with an Invoices · Bills · Bookings · Visas switch, offering only lists the user may open;
  - removed: the compliance callout (the pending list covers it), portal top-ups, and the gross profit and pipeline cards.
- **Invoice page:**
  - the status badge sits by the number, with no subtitle;
  - one main action (Record payment, or Edit + Send & post for a draft); Share, Booking/Visa, Print and Delete draft are in More;
  - no summary strip;
  - Payments, Ledger entry and Attachments fold to one line each with a count.
- **New invoice:**
  - the title is "New invoice", with no subtitle;
  - a Service · Booking · Visa switch replaces the long note (Booking and Visa open their forms, hidden without rights);
  - Traveller ("Same as customer") replaces the checkbox and its paragraph;
  - customer and date share a row; the button is Create.
  - The invoices list button is now "New invoice".
- **Phones:** the 4 numbers stay on one line (they overflowed and split the minus sign).
- **Tests:** the e2e tests were updated for the new places (open the Payments fold, Share via More, the ledger state, the New menu, the Recent switch, the Traveller field). `npm test` 267 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the browser** on demo data: desktop light and dark, phone, no console errors.

### Dashboard: Portal wallets instead of Profit — code commit `41d1e94`

- **Why:** The user checks portal balances several times a day. Asked which dashboard cards to keep, they chose "Profit ki jagah Portal wallets".
- The four numbers are now Cash, To collect, To pay and **Portal wallets** (the total held with portals; it links to `#/portals`). The month's profit is still in the P&L (Revenue & expenses → P&L).
- **Tests:** `npm test` 267 passed, `npm run test:e2e` 43 passed, `npm run check` OK. **Checked** in the preview on sample data.

### Release 1.0.9 — code commit `7195ebe`, tag `v1.0.9`

- Version 1.0.9 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm test` 267 passed, `npm run check` OK.
- **What's in it:** simplify phase 1 (dashboard, invoice page, New invoice form), with Portal wallets as the fourth number. Three note lines.
- **Release run 41848639633:** Build (mac), Build (win) and Publish release all succeeded first time. Pushing main and the tag also went through first time.
- **Assets:**
  - arm64 dmg, 135 MB;
  - x64 dmg, 142 MB;
  - Windows exe, 125 MB;
  - `latest.json`.
- **Checked:** 1.0.9 is marked Latest, and `latest.json` reports 1.0.9.
- **Not checked:** the installers on a real Mac or Windows PC.

### Simplify, phase 2 — Sales — code commit `2d5e48b`

- **Why:** The user said "phase 2"; this is the first group, Sales, done to `DESIGN.md`.
- **Invoices list:** no subtitle; empty states are a title only (the button reads "New invoice").
- **Invoice popups:**
  - Share: no subtitle or hint, and a new **PDF** button (it closes the popup and prints, so the file can be saved and attached).
  - Record payment: no "Balance due" hint, no cheque-date hint, no accounting note.
  - Payment link: no subtitle or notes; the label reads "Link for AED X".
- **Customers / Suppliers lists** (shared `parties.js`):
  - no subtitle or empty-state text;
  - the "Outstanding A/R/A/P" column is now "Outstanding";
  - the add form has no subtitle.
- **Customer page:**
  - the title is the customer's name, with no subtitle;
  - **Receive payment** is the main button; Record advance, Statement, Settlements and All balances are in More;
  - four numbers (To collect, red when overdue; Credit; Refund due; Net); the credit callout is gone;
  - Credit notes, Advances, Cancellation refunds and Documents fold to one line each with a count.
- **Customer balances list:** no subtitle; four plain numbers.
- **Advance / Use advance / Refund advance / Receive payment forms and receipts:** no subtitles, notes or "remaining" hints. Voided receipts keep only the heading.
- **Labels instead of hints:**
  - the bank charges field reads **Bank kept** (money received), **Bank charge** (money paid) or Bank charges (refunds);
  - the opening balance choices have no hints, and the 3900 note is moved to a code comment.
- **ui.js:** `numberCardHtml` and `foldsHtml`, now used by the dashboard, the invoice page and the customer page. `DESIGN.md` was updated.
- **Helper text:** 298 → 271; `scripts/copy-budget.json` was lowered.
- **Tests:** the e2e tests were updated (customer page title, Record advance via More, open the Advances fold). `npm test` 267 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked** in the preview on sample data.

### Simplify, phase 2 — Suppliers — code commit `dd04626`

- **Why:** The user said "Yes, Suppliers next". This applies `DESIGN.md` to bills, supplier credits and portals.
- **Bill page** (made like the invoice page):
  - the status badge sits by the number, with no subtitle;
  - one main action (Record payment, or Edit + Receive & post for a draft); Booking/Visa, Print, Delete draft, Supplier credit, Audit chain, All bills and Void are in More;
  - Payments, Ledger entry, Supplier credits and Attachments fold to one line each;
  - the payment form has no hints or note.
- **Bills list / bill form / quick expense:** no subtitles, empty-state text or notes.
- **Supplier credit page:**
  - the "Credit summary" and "Credit lines" cards are gone (the document already shows them), and so is the 1450 note;
  - the document's Bill and For entries link to the bill and the booking, visa or cancellation;
  - Applied to bills, Cash refunds, Moved to portals and Attachments fold;
  - Apply to bill is the main action, with the rest in More;
  - the Apply and Refund popups have no subtitles, notes or hints.
- **Supplier credits list / form:**
  - no subtitle, empty-state text, hints or note;
  - the labels are now Bill ("No bill"), Booking and Visa, without "(optional)".
- **Portals:**
  - the list and form have no subtitles or hints, and the vendor search hint shows only search results;
  - **Credit limit appears only when "Credit account" is chosen**;
  - "Never store passwords here" stays, because it protects data.
- **Portal page:**
  - **Top up** is the main button; Ledger, Reconcile, Print, Edit, Archive/Restore and All portals are in More;
  - plain numbers (Wallet, Topped up, Used on bookings, Supplier payable; on credit portals Balance due, Billed, Paid and Credit available, shown only with a limit);
  - no card taglines, empty-state text or period note.
- **Portal popups:** no subtitles or notes; the amount label shows "Amount · AED X available". The accounting explanations moved into code comments in `portal-detail/modals.js`.
- **Portal reconcile:**
  - no intro box, subtitle or card taglines;
  - the labels are now "Match window (days)" and "Or paste the rows".
- **Portal ledger:** no subtitle or note; when the ledger does not reconcile, one red line "Review the general journal before closing the period" stays.
- **copy-budget:** it also counts page notes (`stmt-hint`, `recon-intro`). Helper text 271 → 218, and the budget was lowered.
- **Tests:**
  - e2e: Supplier credit is opened via More.
  - `npm test` 267 passed. `npm run test:e2e` passed 43/43 on the second run; the first run had one dark-mode colour check on the top menu's New button fail mid theme switch. That button was not changed; it passed when the suite was re-run. `npm run check` OK.
- **Checked** in the preview on sample data: the bill page and folds, the portal page and the New portal form. Pictures were sent to the user.

### Simplify, phase 2 — Bookings and Visas — code commit `72e6cce`

- **Why:** The user said "Yes, Bookings/Visas".
- **Booking and visa pages:**
  - the status badge sits by the number, with no subtitle;
  - the summary strip keeps Total, Paid, Balance and Gross profit (Status and Customer were already shown elsewhere);
  - no card taglines (status history, invoice, bills, advances, payments, group) and no empty-state text; the cancellation card is titled "Cancellation CNC-…";
  - internal notes lose "Staff only · not printed" (the box is not printed anyway);
  - the Record payment, Record advance and Use advance popups have no subtitles.
  - Workflow buttons (Mark travelled / Mark approved / Reject) stay next to the main button.
- **Forms and lists:**
  - bookings: no list subtitle, empty-state text, form subtitle or wallet hint; the passenger-row hint is gone;
  - visas: no list subtitle or empty-state text; the costs label is now "Costs" and the duration placeholder "Not fixed"; the applicant hint is gone (the placeholder already says "Select a customer to fill this" or "Enter the visitor's full name").
- **Advance popups** (`job-modals.js`): the label reads "Amount · AED X due"; the Contract Liabilities notes are gone.
- **Visa group form:** no subtitle, applicant hint or deposit note.
- **Security deposit card:**
  - no tagline;
  - amounts show what is available after the label ("Amount · In hand AED …");
  - the wallet hint and the dynamic 1460 note moved into a code comment;
  - deductions are labelled "Supplier deductions (customer pays)".
- **Caught by tests:** removing the visa subtitle also removed `duration`, which the visa page still used, so the page broke (7 e2e failures). It was restored before committing.
- **e2e:**
  - the deposit checks read "Still held AED …";
  - the dashboard Recent check waits for the card;
  - the visa applicant checks read the placeholder;
  - the top-menu contrast check waits 400 ms after switching theme (it failed now and then mid colour transition, twice in this phase).
- `npm test` 267 passed, `npm run test:e2e` 43 passed, `npm run check` OK. Helper text 218 → 175.
- **Checked** in the preview: the booking and visa pages; pictures were sent to the user.

### Simplify, phase 2 — Banking — code commit `b94da64`

- **Why:** The user said "Yes, Banking next".
- **Banking / cash deposit:** no subtitle, empty-state text, Dr Bank / Cr Cash page note or form note. The cash balance line in the deposit form stays, because it is live data.
- **Petty cash:**
  - no subtitles, card taglines (Activity, Cash counts → 6900 note) or top-up note;
  - amounts carry their note in the label ("Amount · to the float of AED …", "Float (topped back up to)");
  - the count difference line starts empty and still shows "Short by …".
- **Card settlements:** no subtitle, card taglines or posting note; the empty state is a title only.
- **Bank reconciliation:**
  - no subtitle, empty-state text, modal subtitle, "only tick statement lines" hint or bank-charge note;
  - the number captions are gone (Last reconciliation shows only the account name).
- **Cheques:**
  - no subtitles, register page note, batch note or hints; the count label reads "Number of cheques (1–60)";
  - the linked-to-a-payment warning and note stay, because they protect data.
- **Compliance:**
  - the list has no subtitle or empty-state text;
  - the item form has no hints, and the labels are now "Supplier", "Expense account", "End date" and "Remind (days before)";
  - the generate-bill popup has no subtitle, hint or note.
- Number cards in banking, cheques and compliance show only their value (the `kpi-meta` lines are gone).
- **Tests:**
  - e2e: the bank-debit compliance check no longer reads "(optional)" on the supplier label; saving without a supplier still proves it isn't needed.
  - `npm test` 267 passed, `npm run test:e2e` 43 passed, `npm run check` OK. Helper text 175 → 138.
- **Checked** in the preview: petty cash and the compliance form; pictures were sent to the user.

### Fix: the dashboard Recent switch showed every list at once — code commit `7734a04`

- **Found by the user** in the preview (they selected the switch: "this may not work proper").
- **Cause:** `.mini-list` sets `display: flex`, which beats the browser's own rule for the `hidden` attribute, so all four lists stayed on screen and the switch only moved the highlight. The bug was in 1.0.9.
- **Fix:** a shared `[hidden] { display: none !important; }` in `theme.css`, so `hidden` always hides in every component.
- **Tests:** the e2e dashboard check now clicks Bills and asserts that only the bills list shows. `npm test` 267 passed, `npm run test:e2e` 43 passed.

### Release 1.0.11 — code commit `cc8d8dd`, tag `v1.0.11` (1.0.10 never published)

- **v1.0.10** (`0928fbd`) was tagged and pushed, but its run 41861361819 waited about 25 minutes for a GitHub Mac machine. It was cancelled before publishing, so the fix above could go out with it; **no 1.0.10 release exists**.
  - Moving the v1.0.10 tag (delete and re-push) was blocked, because it needs the user's explicit OK. The user chose "Release as 1.0.11".
  - The v1.0.10 tag stays on GitHub without a release.
- **1.0.11 contains:** simplify phase 2 (Sales, Suppliers, Bookings/Visas, Banking) and the Recent switch fix. Four note lines.
- **Version:** 1.0.11 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`.
  - `isNewer` compares versions as numbers, so 1.0.11 > 1.0.9; this was checked.
  - `npm test` 267 passed.
- **Run 41893769288:** Build (mac), Build (win) and Publish release all succeeded.
- **Assets:**
  - arm64 dmg, 135 MB;
  - x64 dmg, 142 MB;
  - Windows exe, 125 MB;
  - `latest.json`.
- **Checked:** 1.0.11 is marked Latest, and `latest.json` reports 1.0.11.
- **Not checked:** the installers on a real Mac or Windows PC.

### Website live; new screenshots named Shikra Travel — code commit `7fa8daa`

- **Website check** (the user put `shikragroup.com/netfare/` live):
  - **works:** the page and the version (it reads 1.0.11 from GitHub); the 3 download links resolve to the 1.0.11 installers; images (two lazy-load on scroll); og/share tags with a 1200×630 image; no sideways scroll on a phone; HSTS header; `/netfare` and `www.` both open.
  - **To fix in Cloudflare** (the user's settings): (1) `http://` is not redirected to `https://`, so turn on SSL/TLS → Edge Certificates → **Always Use HTTPS**; (2) Cloudflare Web Analytics injects a beacon that the page's CSP blocks, with a console error and no counting, so turn Web Analytics off (recommended), or allow it in the CSP and re-upload.
- **Screenshots** (the user asked for new ones and "skyline name ki jaga shikra travel use kero"):
  - new `scripts/website-screens.js` (`npm run website:screens`) takes invoices, booking, daily sales report (last month) and the rights checklist at 1440×900 JPEG;
  - the shots come from a temp copy with the demo loaded, the company renamed **Shikra Travel** with no email or phone (Dubai address only), and a staff user "Sara Counter".
- **Sample data:** the booking and visa notes no longer say "Skyline Travels" ("Corporate group: keep the seats together." / "Passport collected at the office."). The demo company itself is still Skyline Travels.
- **Fix found while checking the shots:** the invoices, bills, bookings, visas, refunds, journal and audit-log lists wrote their old "N invoices · AED … outstanding" line back into the subtitle on every filter. Those lines and the totals they used are removed.
- **Website zip:** `netfare-website.zip` was rebuilt (566 KB) for the user to upload to `shikragroup.com/netfare/`. The DSR title and the rights popup still have a subtitle; they belong to the Reports and Settings groups, which are not simplified yet.
- **Tests:** `npm test` 267 passed, `npm run test:e2e` 43 passed, `npm run check` OK.

### Website screenshots with made-up names — code commit `d275911`

- **Why:** The user keeps the old pictures on the live site for now ("mene hud wahi rakho photos"). For the repo they want the new ones kept, but with random names for the user and the agency.
- `scripts/website-screens.js` now names the agency **Blue Dune Travel** and the admin **Karim Aziz** (made-up, and not used in the demo data). The staff user is still "Sara Counter". The four screenshots were retaken.
- `netfare-website.zip` was rebuilt. It only goes live if the user uploads it; the live site keeps the old pictures by choice.
- **Website status:** HTTPS redirect (301) ✓ and no Cloudflare analytics beacon ✓; both were checked on 2026-11-05.

### Simplify, phase 2 — the rest (reports, money back, books, settings, menu) — code commit `2f79d71`

- **Why:** The user said "Simplify ka baqi kaam". This finishes phase 2 across every remaining screen.
- **Reports:** the 10 report descriptions are gone from the home cards and report pages, along with the subtitles and the empty-state text in margins, DSR and portal wallets.
- **Money back:**
  - removed: the subtitles, card taglines, list empty-state text and Dr/Cr notes in cancellations, refunds and credit notes; the "Payment refunds only" note on the Refunds list;
  - "Available AED X" hints moved into the amount label;
  - refund and credit note pages show a status badge;
  - **kept**: the cancellation's "This cannot be undone. For a mistake, void instead." and its live money summary, and the credit note line "Converting a cancellation refund? Use Convert to credit…" (so revenue is not reduced twice);
  - the cancellation supplier field reads "Supplier credit · up to AED X"; its empty state reads "Supplier cost kept in full";
  - refund accounting notes moved into code comments; the refund search hint stays because it is a live result count.
- **Books:**
  - journal, accounts, audit log and audit chain: no subtitles, taglines or notes;
  - opening balances: a **Saved** badge replaces the subtitle; the date label is "Opening date (the day before you started)"; the intro callout and notes are gone, and the live debit/credit difference line stays.
- **Settings:**
  - no page subtitle, card taglines (Danger zone keeps "These actions cannot be undone"), payment-terms hint, document-number note or About note;
  - the appearance options lose their captions and the two "saved on this device" notes;
  - users: the rights note and two modal subtitles are gone; the password and username rules stay, and so do the sign-out warnings;
  - office network: "Extra names (Tailscale)", and the note cut to "Takes effect after Netfare restarts. Office Wi-Fi is not encrypted: staff working from home should use Tailscale.";
  - backups: the note cut to "A cloud folder … is safest: it leaves the building."; updates and recovery key lose their hints and taglines;
  - the backup safety note now reads "A safety backup is made before Clear all data and Load sample data." (`data/backups` was wrong for the desktop app).
- **Menu:**
  - the 26 item descriptions are no longer shown in the top menu panels; they are renamed `keywords` and kept for search (a search for "gateway" still finds Card settlements);
  - the sidebar tooltip shows the item name.
- **Statement / settlement queue:** no subtitles or number captions. The printed customer statement keeps "not part of the amount due above" (a money note for the customer).
- **copy-budget** also counts `theme-note`. Helper text **138 → 41** (310 at the start of the simplify work).
- **Website:** screenshots retaken (no subtitles on the DSR or rights popup) and the zip rebuilt. The live site keeps the user's chosen pictures until they upload.
- **Tests:** three e2e checks were updated (settlement choice without the 2500 line, the top-menu panel without descriptions, the credit refund label with "available"). `npm test` 267 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked** in the preview: Reports home and Settings.

### Simplify, phase 3 — cleanup — code commit `639d7f2`

- **Why:** The user said "Next kero" after phase 2. This is the cleanup step of the simplify plan, done before release.
- **One token file:** `styles.css` had a `:root` block of 28 tokens that `theme.css` (loaded after it) defined again, so it never applied. It is removed, and the three motion tokens (`--t-fast`, `--t-base`, `--t-ease-out`) moved into `theme.css`. Every token now lives in `theme.css`, and `styles.css` holds only layout and components. `DESIGN.md` was updated.
- **Unused CSS:**
  - a one-off script found rules whose every selector names a class no browser file mentions, counting classes built from a prefix at run time (`badge-${…}`) as used;
  - 15 rules were removed, among them `.charts-grid`, `.dash-grid`, `.stmt-hint`, `.recon-intro*`, `.quick-stat`, `.form-section-title`, `.tabs`, `.daily-summary .summary-tile .sub`, `.theme-note`, and the report day head/total rows;
  - section comments were kept, and a second run finds 0. CSS is 2,560 lines (2,614 before).
- **Unused code:** `longMonth` (ui.js), `chartMoney` (dashboard) and `activePortals` (store) are removed, along with four unused imports (bookings, accounts, portal-reconcile, compliance/modal).
- **Nothing visible changed:** `npm run website:screens` before and after gave byte-identical invoices, booking and rights pictures; the DSR differs only in its "printed" time. The repo keeps the earlier pictures.
- **Tests:** `npm test` 267 passed, `npm run test:e2e` 43 passed (axe light/dark included), `npm run check` OK.

### Release 1.0.12 — code commit `beae103`, tag `v1.0.12`

- **What's in it:** simplify phase 2 (the rest: reports, money back, books, settings, menu) and phase 3 cleanup. Four note lines.
- Version 1.0.12 is set in `package.json`, the root of `package-lock.json`, and `desktop/package.json`. `npm test` 267 passed.
- **Run 42380191308:** Build (mac), Build (win) and Publish release all succeeded.
- **Assets:**
  - arm64 dmg, 135 MB;
  - x64 dmg, 142 MB;
  - Windows exe, 125 MB;
  - `latest.json`.
- **Checked:** 1.0.12 is marked Latest, and `latest.json` reports 1.0.12.
- **Not checked:** the installers on a real Mac or Windows PC. Windows still needs signing (Smart App Control; see Next session).

### Visa rejection review (no code change yet)

- **Why:** The user asked to check the Reject flow: a rejection by immigration is not a cancellation, and sometimes money comes back, sometimes not.
- **How it works:** `rejectVisa` runs the cancellation flow with status `rejected`.
  - The whole invoice is voided.
  - Money received moves to 2500 Refund Liabilities.
  - "Cancellation charges" move what is kept to 4330.
  - Supplier credits per bill reduce 5120.
- **Tried on a temp database** (sale 400 + fee 100, cost 350):
  - (A) paid in full with the defaults: a full 500 refund becomes due;
  - (B) charges 500: nothing is refunded, 500 goes to 4330 and the cost stays;
  - (C) as B with an immigration refund of 200: the cost drops to 150;
  - (D) unpaid with the defaults: the customer's 500 debt is cleared.
- **Gaps put to the user:**
  1. The default refunds everything or clears the debt; for a rejection it should start from "refund to customer = 0".
  2. The wording says cancellation; it should read rejection.
  3. No clean path when the immigration refund arrives weeks later and should go to the customer.
  4. The kept fees show as Cancellation Fee Income, not visa sales (left as is unless the user wants it changed).

### Visa rejection fixes 1–3 — code commit `386a19d`

- **Why:** The user chose "Fix 1, 2, 3" after the visa rejection review.
- **1. Safe default:**
  - Reject asks **"Refund to customer · up to AED X"** with a default of 0. `rejectVisa` accepts `refund_to_customer_cents`, checks that it is at most the invoice total, and passes `customer_charges_cents = total − refund` to the cancellation flow.
  - A paid customer gets back only what is entered. An unpaid customer still owes the fees: a charges invoice replaces the voided one.
  - Old API calls with `customer_charges_cents` work as before.
- **2. Rejection wording:**
  - the form says Rejection date, Kept by us, Customer still owes, and "Refund from the supplier · up to X"; the reason placeholder is "e.g. Rejected by immigration";
  - the note for a rejected visa shows a **Rejected** badge, "Rejection note", Rejection date, Reason, "Kept by us" and "Refund from suppliers";
  - cancellations keep their wording;
  - the "How this was recorded" accounting paragraph is gone from every note.
- **3. Later supplier refund:** a new **Supplier refund** button on cancellation and rejection notes (`POST /api/cancellations/:id/supplier-refund`, `recordSupplierRefund`). It takes the job's bill, amount, date, "Received into" (a bank or cash account, or "Not received yet: keep as credit with the supplier") and "Give to the customer".
  - It creates a supplier credit on the bill (lowering cost 5120). It clears an unpaid bill first, or moves to a prepaid portal.
  - What is left comes into the chosen account (Dr bank · Cr 1450).
  - The customer part, up to what was kept from the customer's money, moves 4330 → 2500 and raises the refund due, which is paid or converted from the note as usual.
  - The bill's creditable limit still applies. An audit entry is recorded.
- **Tests:** new `test/visa-rejection.test.js` (6): kept by default, partial refund, unpaid still owes, refund cap, later refund with a pass-through (cost −200, bank +200, refund due 150, over-limit refused), books balanced and every ledger check matched. `npm test` 273 passed, `npm run test:e2e` 43 passed.
- **Checked** in the preview: the reject form (0 default, the live summary), a rejection, the note with its rejection wording, and a supplier refund of 200.
- **Not done:** when the customer paid nothing, "Give to the customer" is off. Lowering what they still owe would need a credit note.

### Visa rejection keeps the invoice — code commit `558f7ab`

- **Why:** The user asked whether a visa rejection should void the invoice, and agreed it should not. A rejection by immigration is a service that was performed; only a cancellation should reverse the sale.
- **New flow** (`cancellations.rejectVisa`, called by `visas.rejectVisa`):
  - the invoice stays `sent`, and the sale stays in 4320/4300 (nothing moves to 4330);
  - there is no charges invoice; an unpaid customer still owes the same invoice;
  - the rejection note (a `cancellations` row) records the date, reason, money received, "kept by us" and supplier refunds, with `refund_due_cents` 0;
  - **Refund to customer** (default 0) becomes a credit note on the invoice (`credits.createCreditForRejection`, Dr the invoice's main sale account · Cr 2450). It is applied first to what is still owed; any part already paid stays as customer credit, refunded from the credit note;
  - supplier refunds at rejection time and later (**Supplier refund**) lower the cost as before. The part given to the customer is another credit note, capped at what was kept (paid or not).
- **Old records:** cancellations, and rejections made before this change (their invoice is void), work as before. `keeps_invoice` on a note tells them apart (its invoice is still `sent`). A visa with no open invoice falls back to the cancellation flow.
- **Other changes:**
  - Statements show the invoice once: no "cancelled by", charges or cancellation-credit rows for a rejection whose invoice stays.
  - A rejected visa shows its payment status again (it can still be owed money).
  - The visa page links to the rejection note.
  - The reject form shows: invoice stays, paid, customer still owes, to pay back, refund from suppliers, retained cost.
  - The rejection note shows the invoice, the refund to the customer (credit note), refund from suppliers and "Kept by us", with a Credit notes card; the Refunds paid card and charges invoice are hidden.
- **Tests:** `test/visa-rejection.test.js` was rewritten (8 tests):
  - the invoice and sale stay;
  - a refund becomes a credit note and is then paid out;
  - unpaid: one invoice, less the refund;
  - the statement shows the invoice once;
  - the refund cap;
  - a later supplier refund passed on (paid, and unpaid);
  - all ledger checks match.

  `collections.test.js` now expects a partly paid rejected visa to stay "partial". `npm test` 275 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in a temp preview:**
  - a paid visa rejected with a refund of 300: the invoice stays sent and a 300 credit note is issued;
  - a later supplier refund of 200 with 100 to the customer: a second credit note, refund due stays 0.

### Real profit on the visa list and page — code commit `d8c1c64`

- **Why:** In the demo, the user rejected VIS-2026-0006 (sale 1,000, cost 600), recorded a supplier refund of 250 and gave 200 to the client. The Visa profit report showed 450 (+50), but the visa list and page still showed 400.
- **Change:** `jobCosts.withSettledResult` adds `result` (kept sale, cost after supplier credits, profit), the figures the profit report uses. It also sets `margin_cents` for any visa with a rejection or cancellation note. `listVisas` and `getVisa` use it.
  - The list shows the kept sale, the cost and the profit.
  - The page adds "Sale after refund to customer" and "Cost after supplier refund" under the typed totals. Gross profit and margin use the real figures.
  - The typed sale and cost lines are unchanged.
- **Tests:** a profit check was added to `test/visa-rejection.test.js` (kept 350, cost 150, profit 200). `npm test` 275 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked** in the demo: VIS-2026-0006 shows gross profit 450 on the page and the list.
- **Not done:** cancelled bookings still show the typed figures on the booking list and page; their profit report is right.

### Deep review of the visa rejection work — code commit `8d125a5`

- **Why:** The user asked for a deep check that everything done for visa rejection and refunds is correct.
- **Reviewed:** the whole diff since v1.0.12, with every place that reads cancellations:
  - statements, customer balances, the settlement queue, the ledger checks;
  - job profit, the daily sales report, the pending list;
  - the invoice void guard and the credit note void.
- **Found and fixed:**
  1. **Daily sales:** the invoice of a rejection that keeps it was shown as "cancelled" with balance 0. The rejection line also showed money going out (−paid) that never moved. Now the invoice stays open with its real balance; the "Rejection CNC-…" line has the refund (−sale), the supplier refund (−cost) and paid 0. The day's net is unchanged.
  2. **Voiding a refund credit note** left the note's "kept by us" too low, so the profit was too low. `voidCredit` now adds the amount back when the note's invoice is still sent.
  3. **Rejection note "Paid by the customer"** was a snapshot from the rejection date; it now reads the invoice (`invoice_paid_cents`).
  4. **Visa list "Sales" total** left rejected visas out; it now counts what was kept (`saleOf`).
  5. Stale comments in `visas.rejectVisa` and `recordSupplierRefund` were updated.
- **Checked and correct:**
  - the ledger and every ledger check;
  - refund remaining (0) and the 2500 check;
  - the customer statement;
  - the customer balance (credit counted once);
  - the settlement queue (the credit shows to pay out);
  - the profit report;
  - the visa invoice cannot be voided directly;
  - old rejections (void invoice) keep the old view.
- **Known, left as is:**
  - The refund credit note books against the invoice's largest sale line (usually 4320 Visa sales). If the refund is bigger than that line, the split between 4320 and the service fee account is off; the total is right.
  - The settlement queue and customer balance say "From cancellation CNC-…" for a rejection's credit.
- **Tests:** 5 new tests in `test/visa-rejection.test.js` (13 in all):
  - daily sales;
  - partly paid with a refund above what is owed;
  - payment after rejection;
  - void of the credit note;
  - invoice void blocked.

  `npm test` 280 passed, `npm run test:e2e` 43 passed, `npm run check` OK. Daily sales was checked on the demo for VIS-2026-0006 (sale 1,000 · rejection −200 / −250 · net profit 450).

## 2026-11-09

### Simple visa rejection and refunds — code commit `dcf2e27`

- **Why:** The user found the rejection system too complex: four documents (rejection note, credit note, supplier credit, refund), a long reject form, and special cases in statements, daily sales, credit note void and profit. They chose three plain steps and asked to delete the earlier system.
- **Removed** (never released):
  - the rejection note for new rejections (`cancellations.rejectVisa`, `keeps_invoice`) and `credits.createCreditForRejection`;
  - the Supplier refund button on notes (`recordSupplierRefund`, `POST /api/cancellations/:id/supplier-refund`);
  - the reject branch of the cancellation form;
  - the statement and daily sales special cases.

  `cancellations.js`, `credits.js`, `statements.js` and the cancellation routes are back to 1.0.12. The cancellation note keeps the rejection wording for rejections made before this change.
- **New flow:**
  1. **Reject** (`visas.rejectVisa`): asks only for the date and the reason (default "Rejected by immigration"). The status changes and the status history and audit log record it; nothing is posted. The invoice, the sale and what the customer owes stay. The visa page shows "Application rejected · date · reason".
  2. **Refund customer** (`visa-refunds.refundCustomer`, `POST /api/visas/:id/refund-customer`):
     - asks for an amount (up to the invoice less earlier refunds), a date, and "Paid from" (a bank or cash account, or "Keep as customer credit");
     - creates a credit note on the invoice's main sale account and sets the new `credit_notes.visa_id`;
     - applies it first to what is still owed; the rest is refunded from the chosen account or stays as credit;
     - the form shows "Lowers what they owe by X · Y goes back to them".
  3. **Supplier refund** (`visa-refunds.supplierRefund`, `POST /api/visas/:id/supplier-refund`):
     - asks for the bill, an amount, a date, and "Received into" (an account, or "Not received yet: keep as credit with the supplier");
     - creates a supplier credit on the bill, which clears the unpaid bill first (or moves to a prepaid portal); the rest is refunded into the account.
  - Both buttons are on a new **Refunds** card on any visa with an open invoice. The card lists the credit notes and supplier credits.
- **Profit:** `jobCosts.withActualResult` and `valueJobs` take the sale as the invoice less refunds to the customer, and the cost as the bills less supplier credits. Rejected visas with an open invoice stay in the profit report. Daily sales shows the visa sale net of refunds dated by the period end. The visa list "Sales" total counts rejected visas.
- **Tests:** `test/visa-rejection.test.js` was rewritten (12):
  - reject posts nothing;
  - paid customer refunded from the bank; refund kept as credit (shows in the queue); unpaid customer's debt lowered; part paid;
  - refund cap;
  - supplier refund with the money in and profit 200; supplier refund on an unpaid bill;
  - daily sales net and an earlier period unchanged;
  - statement;
  - void of a refund credit note;
  - ledger checks.

  `npm test` 279 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in a fresh demo:** VIS-2026-0006 was rejected (date and reason), refunded 200 to the customer (owed 1,000 → 800) and refunded 250 by the supplier (bill due 600 → 350). The visa page, the list, the Visa gross profit report and daily sales all show sale 800, cost 350 and profit 450.

### Receive a supplier refund from the statement — code commit `cf1373f`

- **Why:** The user said supplier refunds usually come through the supplier's statement or portal, and asked for a button there to take the money into a bank or cash account, with a bank charges field (mockup approved with that change).
- **Supplier statement:**
  - When the supplier holds credit for us, the header shows **"Receive refund · AED X"**.
  - The form asks for the amount (up to the credit, filled in), the date, "Received into" and **Bank charges**, and shows "X lands in the account".
  - `supplierCredits.receiveVendorRefund` (`POST /api/vendors/:id/receive-refund`) refunds the oldest open supplier credits first. The bank charges go on the largest part.
- **Bank charges:** `refundSupplierCredit` now takes `bank_charges_cents` and posts Dr 6700 · Cr the bank in the same entry, stored on the refund, so a void reverses both. The visa Supplier refund form has the field too.
- **Statement rows:**
  - The supplier statement now shows each supplier credit when it is issued (less any part moved to a prepaid portal wallet), instead of when it is applied to a bill.
  - It also shows each refund received from a credit.
  - The balance is the net position; a negative closing reads "Credit with supplier". The note under the table reads "Credit with supplier: X". Same-day rows run bill, payment, credit, refund.
- **Portals:** unchanged; the portal page already has Withdraw for wallet money.
- **Tests:**
  - visa supplier refund with bank charges: bank +95, 6700 +5;
  - receive refund across two credits with charges of 3: bank +197, 6700 +3;
  - the statement before and after (closing −250 → −50, row order);
  - over-limit refused.

  `npm test` 281 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo:**
  - paid Dubai Visa Services bill BILL-2026-0012 (610);
  - recorded a 250 supplier refund on VIS-2026-0003, kept as credit;
  - the statement showed "Receive refund · AED 250.00"; it was received into 1010 with 5 bank charges ("AED 245.00 lands in the account");
  - the button went away, 6700 rose by 5, and the rows run credit, then refund.

### Supplier refunds stay with the supplier — code commit `611a1d4`

- **Why:** The user said every refund from a supplier first sits with the supplier (or as a plus in the portal wallet). It should only reach the bank or cash when they ask the supplier to pay it out, and then they record it as received.
- **Change:**
  - The visa **Supplier refund** form now asks only for the bill, amount and date; "Received into" and "Bank charges" are gone.
  - `visa-refunds.supplierRefund` creates the supplier credit, which clears the unpaid bill first, then goes to a prepaid portal wallet or is held as credit with the supplier. An `account_id` from an old caller is ignored.
  - The money comes in only through **Receive refund** on the supplier statement (with bank charges) or **Withdraw** on the portal.
  - The visa Refunds card shows where each supplier refund sits: "X off the bill", "X in the portal wallet", "X with the supplier" or "X received". `getVisa` returns `applied_cents`, `portal_settled_cents`, `refunded_cents` and `held_cents` for each.
- **Tests:**
  - the supplier refund test now checks the bank is unchanged and 250 is held, then received through `receiveVendorRefund`;
  - the visa bank charges test was removed (bank charges are covered by the receive refund test).

  `npm test` 280 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo:** VIS-2026-0007 (Oman, cost 300 paid from the prepaid Emirates Consolidator wallet) was rejected and refunded 200 by the supplier. The wallet went from 1,950 to 2,150, and the Refunds card reads "AED 200.00 in the portal wallet".

### Daily sales dates refunds; leftover cleanup — code commit `240318e`

- **Why:** The user asked to clean any leftover of the old refund system, to check the new system again with new entries, and to make sure work done on a date (and refunds made later) appears in that date's daily sales and reports.
- **Leftovers:** a scan of every changed file found no unused imports or functions.
  - Removed: `cancelSource`'s `finalStatus` option (only the old reject used it), and the exports `customerRefundMap` and `customerRefundedCents` (used only inside their files).
  - Kept on purpose: the "Rejection note" wording on the cancellation note, for rejections recorded before 1.0.13.
- **Daily sales:**
  - Before this change, a refund lowered the visa's sale line, so it only showed on the sale day.
  - Now each refund to the customer (credit note with `visa_id`) and each refund from the supplier (supplier credit on the visa, not from a cancellation) is its own line under **E · Cancellations and refunds** on its own date: "Refund to customer" (−sale) and "Refund from supplier" (−cost).
  - The sale line keeps the cost of its day (supplier refunds are added back), so a past day's report never changes.
  - Cash flow labels: "Supplier refunds received" (`refund`) and "Credit note refunds" (`customer_credit_refund`).
  - The column reads "Cancellation or refund", the total reads "Total · N", and the empty text reads "No cancellations or refunds in this period".
- **Checked:**
  - The test "daily sales: the sale stays on its day; refunds are lines on their own dates" covers the sale day, the refund day, the supplier refund day, the empty reject day, and the month net matching the profit report.
  - A full scenario on a temp database passed every check:
    - per-visa profit on the page, list, report and DSR;
    - customer and supplier balances, statements and aging;
    - trial balance, P&L, cash and bank, ledger checks, the settlement queue;
    - the DSR day by day: the sale on 1 Nov, nothing on the reject day, refunds to customers on 6 Nov, refunds from suppliers on 7 Nov, and on 8 Nov 250 into the bank with a 5 charge.
  - The demo DSR shows CR and SCN lines under section E.
- **Tests:** `npm test` 280 passed, `npm run test:e2e` 43 passed, `npm run check` OK.

### Refunds card on bookings — code commit `86e3420`

- **Why:** The user asked whether bookings need the same refund system. On checking:
  - booking cancellation (invoice void, charges in 4330, cancellation note) is correct as it is;
  - but bookings had no path for an airline refund that comes after the cancellation, nor for a part refund to the customer (for example one passenger);
  - and a later supplier credit changed a past day's daily sales.

  The user said "do it".
- **Server:**
  - `visa-refunds.js` became `job-refunds.js`: `refundCustomer(db, sourceType, jobId, payload)`, `supplierRefund(db, sourceType, jobId, payload)` and `refundLists`, for bookings and visas. Bookings got the routes `POST /api/bookings/:id/refund-customer` and `/supplier-refund`.
  - `credit_notes.booking_id` was added (schema and migration).
  - `getBooking` returns `customer_refunds` and `supplier_refunds`. `getBooking` and `listBookings` use `withActualResult`, and `customerRefundMap` now covers bookings.
- **Daily sales:** for both bookings and visas, every supplier credit not from a cancellation (refund, reissue, goodwill) is its own "Refund from supplier" line on its date, and every customer refund credit note is a "Refund to customer" line. The sale line keeps its day's cost.
  - The M3 test in `reports-privacy.test.js` was updated: the sale line cost stays 800, there are two dated credit lines (−150, −50), and the month nets to cost 600 and margin 400.
- **UI:**
  - New shared `public/js/views/job-refunds.js` (`refundsCardHtml`, `bindRefunds`), used by the visa and booking pages; the visa page's own copy was removed.
  - The booking page shows the card for any non-draft booking. Refund customer appears only while the invoice is open; a cancelled booking shows only Supplier refund.
  - The booking totals show "Sale after refund to customer" (or "Sale after cancellation") and "Cost after supplier refund" when they differ.
  - The Bookings list shows the sale and cost after refunds, and its Sales total counts what was kept.
- **Tests:** new `test/booking-refunds.test.js` (3):
  - one passenger refunded from the bank, an airline refund held then received with bank charges, profit on the page, list and report, and daily sales day by day;
  - a cancelled booking with an airline refund 3 weeks later: earlier days unchanged, a dated line, the report and page;
  - ledger checks.

  `npm test` 283 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo:** on cancelled BK-2026-0007, a supplier refund of 300 went "off the bill" (the bill was unpaid), today's DSR showed "Refund from supplier", and the card showed only Supplier refund.

### Release 1.0.13 — `bbb4d21`, tag `v1.0.13`

- **Why:** The user said "Push and release 1.0.13".
- **Version:** 1.0.13 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`. The commit is `bbb4d21 Version 1.0.13`, with an annotated tag `v1.0.13` whose four lines are the release notes:
  - visa rejection is simpler;
  - the Refunds card on visas and bookings;
  - Receive refund on the supplier statement with bank charges;
  - daily sales dated refunds and the real profit.
- **Pushed:** `main` and `v1.0.13` on the first try.
- **Release run** 42613677630 succeeded in about 3 minutes.
- **Assets:**
  - Netfare-mac-arm64.dmg, 135 MB;
  - Netfare-mac-x64.dmg, 141 MB;
  - Netfare-windows-x64.exe, 124 MB;
  - `latest.json`.
- **Checked:** the release is not a draft, and `releases/latest` is v1.0.13. `latest.json` reports version 1.0.13, released 2026-11-09, with the four notes.
- **Not checked:** the installers on a real Mac or Windows PC. Windows is still unsigned (Smart App Control; see Next session).

### Dashboard: chart and Recent side by side — code commit `5909ea2`

- **Why:** The user found the Revenue and expenses chart too wide and asked to put the Recent card beside it.
- **Change:**
  - The chart and Recent sit in one `.dash-row` (`1.6fr` and `1fr`, gap 16). The chart card stretches to the row's height.
  - Below 1100px the row becomes one column; at 375px both cards are full width with no sideways scroll.
  - The chart uses `cubicInterpolationMode: 'monotone'` instead of `tension: 0.35`, so the line no longer dips below zero between July (0) and the months around it.
  - The axis labels are one short style through `axisMoney` (AED 0, AED 5K, AED 10K, AED 15K), at most 6 ticks.
- **Note:** a negative tick still shows when a month really is negative. In the demo, November's expenses are −45 because supplier refunds exceeded bills that month.
- **Checked:** the demo at 1188px (both cards 449px tall) and at 375px. `npm test` 283 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### Reminders — code commit `a89bda0`

- **Why:** The user asked for a reminders app inside Netfare: upcoming reminders, a dashboard card, and a bell sound when one is due. The mockup was approved and they said "Proceed".
- **Server:**
  - New `reminders` table, created by `schema.js` on start: `title`, `notes`, `due_at` (local `YYYY-MM-DDTHH:MM`), `repeat` (never, daily, weekly, monthly), `for_all`, `owner_user_id`, `link_type` and `link_id` (booking or visa), `status` (open or done), `done_at`, `done_by`, `created_by`.
  - `services/reminders.js` and `routes/reminders.js`: list, create, update, done, snooze, reopen and delete.
  - Each user sees their own reminders and those for everyone. Only the maker or the admin edits or deletes; anyone who sees one can mark it done or snooze it.
  - Done on a repeating reminder moves it to the next time still ahead, skipping missed days (monthly keeps the day, capped at the month's end); a one-off one closes.
  - `permissions.refusal` lets every signed-in user use `/reminders`.
- **App:**
  - `public/js/reminders.js` holds the form, the labels ("Today 10:00", "late 45 min") and the alerts.
  - Every 20 seconds it checks open reminders. For each new due one it shows an alert (top right) with Snooze 10 min and Done, plays a two-tone bell three times (Web Audio, unlocked on the first click or key), and shows a system notification when the window is not focused (permission asked on the first save).
  - Late reminders alert as soon as Netfare opens.
  - **Reminders page** (Home menu, `#/reminders`): Upcoming and Done, with late rows in red and actions Snooze, Done, Edit, Delete and Open again.
  - Booking and visa pages: **More → Add reminder**, linked to that job.
  - Dashboard: a **Reminders** card (the next 5; late ones in red) above Recent in the right column. It updates when reminders change.
- **Tests:**
  - new `test/reminders.test.js` (6): visibility, done and repeat (daily skipping missed days, weekly, monthly on the 31st), snooze and shared done, owner-only changes, input checks, staff without rights;
  - the e2e staff menu now lists Reminders.

  `npm test` 289 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo:**
  - a reminder from VIS-2026-0007 a minute ahead raised the alert at 16:25, with the visa link;
  - Done cleared the alert and the dashboard card and moved it to Done ("by Demo Admin");
  - a reminder 50 minutes late alerted on reload;
  - the page showed late, today and tomorrow (daily) rows.
- **Not checked:** the sound by ear, and the system notification in the desktop app.
- **Not pushed or released.**

### Release 1.0.14 — `ac2929b`, tag `v1.0.14`

- **Why:** The user said "Push and release 1.0.14".
- **Version:** 1.0.14 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`. The commit is `ac2929b Version 1.0.14`, with an annotated tag whose three lines are the notes:
  - Reminders;
  - the bell with Snooze and Done;
  - the dashboard Reminders card and the chart beside Recent.
- **Pushed:** `main` and `v1.0.14` on the first try.
- **Release run** 42619443223 succeeded in about 3.5 minutes.
- **Assets:**
  - Netfare-mac-arm64.dmg, 135 MB;
  - Netfare-mac-x64.dmg, 141 MB;
  - Netfare-windows-x64.exe, 124 MB;
  - `latest.json`.
- **Checked:** the release is not a draft, and `releases/latest` is v1.0.14. `latest.json` reports 1.0.14, released 2026-11-09, with the three notes.
- **Not checked:** the installers on a real Mac or Windows PC, the reminder sound by ear, or the system notification in the desktop app. Windows is still unsigned.

### Date and time order everywhere; customer and supplier numbers — code commit `defc871`

- **Why:** The user wants every entry ordered by date and time everywhere, each entry to show its time, and numbers for customers and suppliers. Their example: in a statement, a top-up, then a bill taken from it, then another top-up on the same day must read in that order.
- **Audit first:**
  - single-table lists were already ordered by date and then entry order;
  - 7 merged views grouped same-day lines by type: customer statement (and its deposit and advance parts), supplier statement, the wallet ledger (server and portal page), the credit portal ledger, the daily sales rows and money received, and the settlement queue;
  - Customer balances had no order.
- **Numbers:** `customers.number` and `vendors.number` (CUS-0001, SUP-0001), with unique partial indexes.
  - Existing rows are numbered on start in id order, and new ones when created (`party-numbers.js`: customers and vendors routes, quick-expense and bank-debit suppliers, demo).
  - A trigger was tried first and dropped, because backup restore refuses triggers.
  - Shown in the Customers and Suppliers lists (and searchable), beside the customer page title, as "Customer no." or "Supplier no." on statements, on the invoice print and on the bill page.
- **Order:** the merged views now sort by date, then `created_at`, then the old type order only as a same-second tie-break. In the DSR money-received list, a payment still comes first within the same second.
- **Customer balances:** owing customers first (oldest unpaid due date, then the larger amount), then customers we owe (larger first), then the rest by name.
- **Entry time shown:** `fmtEntryTime` and `entryTimeHtml` in ui.js show "14:32" when a record was entered on its date, or "added 9 Nov, 14:32" when it is back-dated.
  - In list sub-lines: Invoices, Bills, Bookings, Visas, Refunds, Cancellations, Supplier credits.
  - As a second line in the date cell: Credit notes, Journal, statements (all parts), the portal page and portal ledger, and Banking deposits.
- **Tests:** new `test/date-time-order.test.js` (4):
  - numbering;
  - the wallet ledger top-up → bill → top-up giving balances 5,000 → 3,800 → 5,800;
  - the customer statement in entry order;
  - customer balances with the older debt first.

  The e2e customer page title now expects the number. `npm test` 293 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo:** customers and suppliers are numbered; the Invoices list shows "Oct 22, 2026 · added Nov 9, 14:53"; Aisha Khan's statement shows "Customer no. CUS-0002" and times under the dates.
- **Not pushed or released.**

### Customers and Suppliers lists sorted by number — code commit `9e478bf`

- **Why:** The user asked for the supplier and customer lists to be sorted by their numbers.
- **Change:** `parties.js` sorts the Customers and Suppliers lists by `number` (numeric compare, then id), so they read CUS-0001, CUS-0002 … and SUP-0001 …, the order they were added. The API stays in name order, so the customer and supplier pickers in forms are still alphabetical.
- **Checked:** the demo lists run CUS-0001 Rahul Menon … CUS-0005 Corporate Travel Co, and SUP-0001 Emirates Consolidator … SUP-0005 Desert Safari Tours. `npm test` 293 passed, `npm run test:e2e` 43 passed.
- **Not pushed or released.**

### Release 1.0.15 — `7f7ec38`, tag `v1.0.15`

- **Why:** The user said "OK PUSH & RELEASE".
- **Version:** 1.0.15 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`. The commit is `7f7ec38 Version 1.0.15`, with an annotated tag whose three lines are the notes:
  - customer and supplier numbers;
  - same-day lines in entry order;
  - entry times and the Customer balances order.
- **Pushed:** `main` and `v1.0.15` on the first try.
- **Release run** 42627876214 succeeded in about 3.5 minutes.
- **Assets:**
  - Netfare-mac-arm64.dmg, 135 MB;
  - Netfare-mac-x64.dmg, 141 MB;
  - Netfare-windows-x64.exe, 124 MB;
  - `latest.json`.
- **Checked:** the release is not a draft, `releases/latest` is v1.0.15, and `latest.json` reports 1.0.15, released 2026-11-09, with the three notes.
- **On first start of 1.0.15:** the migration numbers existing customers and suppliers in the order they were added. Netfare backs up the books before it updates them.
- **Not checked:** the installers on a real Mac or Windows PC. Windows is still unsigned.

## 2026-11-10

### Void, correct and delete for the admin only — code commit `c4a5732`

- **Why:** The user wants correction, delete and void on every transaction (top-ups, received payments and so on) for the admin only.
- **Server (`permissions.js`):** every `/void`, `/void-last`, `/correct` and `DELETE` request, and clearing opening balances, is refused for staff, in any letter case, with "Only the admin can void, correct or delete". Removing a file from a record still follows Edit rights.
- **Cancel and reject:** cancelling a booking or visa and recording a rejection need the staff right now called **Cancel & reject** (`permissions.cancel`). The old `void` right is read as `cancel`, so no staff user loses the right to cancel.
- **App:** `ADMIN_ONLY_SELECTORS` hides void, correct and delete buttons from staff, and `CANCEL_SELECTORS` follow the Cancel right. The rights form shows "Cancel & reject", and the user audit summary says the same.
- **Tests:** the permission tests were rewritten (admin-only paths in any case, DELETE paths, the cancel right, opening balances), and the HTTP rights test now covers delete refused, cancel needing the right, granting cancel, and delete still refused.

### Void bookings, visas and cancellation notes — code commit `be7d268`

- **Why:** These had no Void. A confirmed booking or visa could only be cancelled, which makes a note and charges, and a wrong cancellation could not be undone.
- **New columns:** `voided_at` and `void_remarks` on `bookings`, `visa_applications` and `cancellations`. The bookings and visas status CHECK is not rebuilt: a voided job stays `cancelled` with `voided_at`, and shows as Void (`status_display`).
- **`job-void.js` `voidJob`** (`POST /api/bookings/:id/void`, `/api/visas/:id/void`):
  - reverses the job's refund credit notes;
  - voids its invoice with the payments and credits on it (`voidInvoice`, option `fromWorkflow`);
  - voids its supplier credits, and its bills with their payments (`voidBill`, `fromWorkflow`);
  - a reason is required, and the status history and audit log record it;
  - refused for drafts (delete instead), for a job with a live cancellation note (void the note first) and for a visa with a security deposit.
- **`cancellations.voidCancellation`** (`POST /api/cancellations/:id/void`):
  - voids the refunds and credit notes made from the note, its charges invoice and the supplier credits it raised;
  - reverses its `cancellation_received` and `cancellation_charge` entries;
  - restores the original invoice by reversing the cancellation's reversal entry (found by `reversal_of_id` and the memo);
  - puts the job back to its status before the cancellation (from the status history);
  - marks the note void with its amounts cleared (the audit metadata keeps them). Credits that were applied to the original invoice stay free to apply again.
- **Readers:** voided notes are left out by `getCancellationForSource`, the "already has a cancellation" check, the invoice's source cancellation, `job-costs`, customer balances, statements (`ON_STATEMENT`, related, cancellation and charge rows) and daily sales.
- **UI:**
  - booking and visa pages: More → "Void (entered by mistake)" with the void dialog;
  - the visa outcome reads "Application void · reason";
  - cancellation note: a Void button, and the Void badge when voided;
  - the Cancellations list shows Void; booking and visa lists show Void.
- **Tests:** new `test/admin-void.test.js` (4), each comparing **every account balance** before and after:
  - booking with payment, bill payment, a customer refund and a supplier refund;
  - visa: draft refused, deposit refused, then void;
  - cancellation with a paid refund and a converted credit, then cancelling again;
  - cancellation with a charges invoice (paid) and supplier credits.

  `npm test` 298 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo (admin):**
  - BK-2026-0004 voided from the page: Void badge, invoice and bill void, ledger checks all matched;
  - CNC-2026-0001 voided: BK-2026-0007 back to Confirmed with its invoice sent, the note shows Void and the Void button is gone.
- **Not done yet (part 3):** Correct (void and re-post in one step) on every transaction, and Edit details on posted bookings and visas.
- **Not pushed or released.**

### Correct, part 3a — payments, top-ups, advances, cash deposits — code commit `814eb64`

- **Why:** Part 3 of the admin plan: correct any posted transaction in one step.
- **`corrections.js` `correct(db, kind, id, payload)`:** voids the original (reason "Corrected · …") and posts the corrected one in one database transaction. If the new one cannot post, nothing changes.
  - Values not sent keep the original's.
  - The audit action is `correct`, with both numbers, the reason and the values before and after.
- **Kinds and routes:**
  - `payment` (`POST /invoices/payments/:id/correct`) and `bill_payment` (`/bills/payments/:id/correct`);
  - `topup` and `portal_refund` (`/portals/topups/:id/correct`, `/portals/refunds/:id/correct`);
  - `advance` (`/advances/:id/correct`) and `cash_deposit` (`/cash/deposits/:id/correct`).
- **Refused (void and record again instead):** a payment made from an advance or a visa deposit, a bill paid from a portal wallet, an advance already used or refunded, and a customer receipt.
- **App:** `public/js/corrections.js` adds a Correct form (amount, date, method, account, reference, bank charges, cheque, notes, Why) next to Void on invoice and bill payments, portal top-ups and withdrawals, booking and visa advances, and Banking deposits.

### Correct, part 3b — invoices and bills — code commit `3825e3e`

- **`correctDocument` (`POST /invoices/:id/correct`, `/bills/:id/correct`):**
  - the old document is reversed on its own date and voided;
  - the corrected one is posted (same date unless changed);
  - payments, credit applications, supplier credits and refunds move across unchanged, so receipt and payment numbers stay the same.
- **Refused:** a new total below what was paid or credited; a customer or supplier change while money sits on it; job, cancellation-charges and opening documents.
- **All corrections now reverse the original on its own date** (`reverseOnOriginalDate`), so that day and month show only the corrected amount. The test checks cash and bank as of the payment date.
- **App:** the invoice and bill forms have a Correct mode (title "Correct …", Why, Save correction), opened from More → Correct (`data-action="correct-document"`, admin-only).

### Correct and Edit details for bookings and visas — code commit `bb0d8a8`

- **`job-correct.js` `correctJob` (`POST /bookings/:id/correct`, `/visas/:id/correct`):**
  - the job keeps its number and status;
  - its invoice and bills are reversed on their own dates and voided;
  - the corrected lines are written and new documents posted on the job's date;
  - payments, credit applications, refunds and deposit steps move to the new invoice, and each bill's payments, applications, supplier credits and refunds move to the new bill of the same supplier;
  - a prepaid portal then settles only what is still due (`postJobDocuments` has a new `autoSettle` option).
- **Refused with nothing changed:** a total or supplier cost below what was paid, a paid supplier dropped, or a customer change while money sits on the invoice.
- **Refactor:** `writeBooking` and `postBookingDocuments`, and `writeVisa` and `postVisaDocuments`, are shared by the draft edit, confirm or submit, and the correction.
- **`job-details.js` (`POST /bookings/:id/details`, `/visas/:id/details`, Edit rights, not admin-only):**
  - covers travel and return dates, destination, PNR, reference, notes, passenger names, supplier references and passport details;
  - nothing is posted, and the audit log keeps each change before and after;
  - an invoice already printed keeps its text.
- **App:** booking and visa pages have More → Edit details, and Correct (admin), which opens the full form with Why.
- **Tests:**
  - `test/corrections.test.js` (6): payment amount and account with as-of dates, all or nothing, bill payment, top-up, withdrawal, advance and cash deposit, invoice and bill;
  - `test/job-correct.test.js` (4): booking fare and cost with payment numbers kept and the DSR on its day; refusals with nothing changed; a visa on a prepaid wallet charging only the extra; edit details.

  `npm test` 308 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo (admin):**
  - PMT-2026-0011 corrected to 400 by PMT-2026-0020;
  - service invoice INV-2026-0015 corrected to 250 by INV-2026-0016, with its payment PMT-2026-0021 kept;
  - BK-2026-0002's service charge corrected 250 → 300: invoice INV-2026-0017, three bills re-posted with their payments (the wallet was not charged again), ledger checks matched;
  - Edit details changed the PNR without a new invoice.
- **Not covered yet (void and record again for now):** credit notes, refunds, supplier credits, journal entries, cheques, card settlements, petty cash counts and portal credits.
- **Not pushed or released.**

### Correct, part 3d — credit notes, supplier credits, refunds, journal entries — code commit `54b7158`

- **`correctCredit` (`POST /credits/:id/correct`, `/supplier-credits/:id/correct`):**
  - the old credit is reversed on its own date and voided;
  - the new one is posted for the same customer or supplier, keeping its booking, visa and bill links (supplier credit lines are split from the bill again, or the single line is rescaled);
  - its applications, refunds and portal-wallet credits move to the new one unchanged.
- **Refused:** a new amount below what was already used, a date after the first use, a job refund above the invoice less other refunds, credits from a cancellation note, and opening balances.
- **`refund` kind (`POST /refunds/:id/correct`):** voided and posted again from where it came (payment, cancellation note, credit note, advance or supplier credit). Visa deposit refunds stay on the deposit card.
- **`journal` kind (`POST /journal-entries/:id/correct`):** manual entries only; lines not sent are kept. The create moved into `journalService.createManualEntry`.
- **Cheques:** nothing new; they are already edited in place, and a cheque on a payment is corrected through the payment.
- **App:** Correct (admin) on the credit note, supplier credit and refund pages, and on manual rows in the General journal (the entry form opens filled, with Why).
- **Tests:** `test/credit-corrections.test.js` (4): credit note with its application and refund moved, supplier credit with its application moved, a credit-note refund moved to the bank, journal lines and memo with a document entry refused; all with ledger checks. `npm test` 312 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo (admin):** visa refund CR-2026-0001 → CR-2026-0002 (250, the 200 applied kept; 99,999 refused by the invoice limit); visa supplier refund SCN-2026-0003 → SCN-2026-0006 (220, the 200 in the wallet kept); REF-2026-0001 → REF-2026-0002; journal entry #94 corrected to 350 by #96 through the form. Ledger checks matched after each.
- **Not covered (void and record again):** card settlements, petty cash counts and portal credits.
- **Not pushed or released.**

### Release 1.0.16 — `5f81c48`, tag `v1.0.16`

- **Why:** The user said "Release 1.0.16".
- **Version:** 1.0.16 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`. The commit is `5f81c48 Version 1.0.16`, with an annotated tag whose four lines are the notes:
  - void, correct and delete for the admin only;
  - void bookings, visas and cancellation notes;
  - Correct on every posted transaction;
  - Edit details on posted bookings and visas.
- **Pushed:** `main` and `v1.0.16` on the first try.
- **Release run** 42799783634 succeeded.
- **Assets:**
  - Netfare-mac-arm64.dmg, 135 MB;
  - Netfare-mac-x64.dmg, 141 MB;
  - Netfare-windows-x64.exe, 124 MB;
  - latest.json (version 1.0.16, dated 2026-11-10, four notes).
- **`releases/latest`** points at v1.0.16.

## 2026-11-11

### Two ponytail audits (another session) — 17 commits, reviewed here

- **Why:** The user ran two code audits in a separate terminal session, which fixed what they found and committed locally. The user asked for a deep check and a push recommendation.
- **First audit (A):**
  - `8a92572` office network addresses other than Tailscale are marked as not encrypted;
  - `ef85efe` removed attachments are written to the audit log;
  - `400fab1` automatic backups are kept daily for 14 days, then one a week to 90 days;
  - `221b750` the audit log date filter uses the local date;
  - `3553eb5` every change to a versioned record stamps `updated_at` to the millisecond, so two edits in one second are still caught;
  - `e61e92c` a backup folder that only shares a name prefix with the data folder is accepted;
  - `e68321f` body-parser 1.20.9 (denial-of-service advisory).
- **Second audit (B):**
  - `a4cfb9c` aging reports as they stood on a past date;
  - `69466a9` advances, credits and deposits cannot be used before they or the invoice exist;
  - `a30bf64` voiding a supplier refund on a bill payment also voids the supplier credit it made;
  - `936d7e7` portal wallets cannot go below zero on any date (top-ups, withdrawals, settlements, deposit steps);
  - `5c1a268` the hard-delete route for manual journal entries is removed (void only);
  - `ebacc9a` "This year" follows the fiscal year start month;
  - `d4ca3fe` every refund kind can be corrected; advance and cancellation refunds refuse bank charges;
  - `6bcc178` visa deposit events move to the corrected invoice;
  - `eb91b7e` **Books closed through** (admin, Settings): nothing is posted on or before it, including a correction's reversal (`reverseOnOriginalDate` checks it); voids dated today still work;
  - `60f7f87` **Netfare → Restore from backup…** in the desktop app: restarts, saves a pre-restore copy, then restores before the server opens the books.
- **Review here:** every diff read. `npm test` 327, `npm run test:e2e` 43, `npm run check` OK, `npm audit --omit=dev` 0. On a scratch database: a payment in a closed month cannot be recorded or corrected into it, a void still works, the closed months keep the same entries; a supplier refund corrected 50 → 40 leaves 1450 at zero. **Not run:** the desktop restore end to end (needs the built app).

### Voids on archived accounts and the credit date check — code commit `1dc3b46`

- **Why:** Two bugs from the audit in this session, confirmed on a scratch database.
- **Archived accounts:** `postEntry` refused every line on an archived account, so a payment into a bank archived later could not be voided or corrected. Reversals (`reversal_of_id`) may now post to an archived account; new postings are still refused.
- **Credit date:** Correct for credit notes and supplier credits counted voided refunds and portal credits as "first used". Only paid refunds and posted portal credits count now (applications are deleted when undone).
- **Tests:** two in `test/credit-corrections.test.js`. `npm test` 329 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### Correct for card settlements, petty cash counts and portal credits — code commit `6ca6d1c`

- **Why:** The user asked for it. Voiding and entering again gave the same totals, but the void is dated today, so an earlier month's report showed both the wrong and the right amount.
- **New kinds in `corrections.js` `correct`:**
  - `card_settlement` (`POST /card-settlements/:id/correct`): bank amount, date, bank, reference, notes; the same card items are settled again (`defaults` reads them from `card_settlement_lines`);
  - `petty_cash_count` (`POST /petty-cash/counts/:id/correct`): amount counted, date, notes; refused when a later count exists, since later counts were measured against this one;
  - `portal_credit` (`POST /portals/credits/:id/correct`): amount, date, notes; same portal, bill and supplier credit. A credit already spent may be corrected: `voidPortalCredit` skips its own usage checks when `correcting`, and the correction then refuses if the wallet would go below zero on any date (`assertWalletNotLower`).
- **`check(row, values, db)`:** the check hook now also gets the database.
- **App:** Correct (admin) on Card settlements, Petty cash counts and the portal page's wallet credits. The shared form gained `amountField`, `amountLabel`, a bank-only mode (`bank`), and `credit` is renamed `simple`.
- **Tests:** `test/more-corrections.test.js` (3), with ledger checks: a settlement's bank amount (October shows only the corrected amount), a count corrected and an older count refused, a spent portal credit corrected with a too-low amount refused. `npm test` 332 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo (admin), through each screen's Correct button:** CS-2026-0001 → CS-2026-0002 (195 → 194), count #1 → #2 (480 → 485), PCR-2026-0001 → PCR-2026-0002 (50 → 40). Ledger checks matched.
- **Not pushed or released.**

### Void and Correct for advances on the customer page — code commit `025249c`

- **Why:** The user found no Void for a customer advance. Booking and visa pages had it, but the customer page listed advances with only Use for invoice and Refund, and only while money was left. An advance recorded from the customer page, or one fully used, could not be voided anywhere.
- **Customer page:** each advance row has Void (admin), and Correct while nothing is used (not for receipts). Used advances and receipts are listed too, open ones first; a used receipt reads "Receipt" instead of "Left from a receipt".
- **`customerAdvances`** (`server/services/customer-balances.js`) returns every live advance with all its columns, so the Correct form gets the method and account.
- **Shared:** the advance Void dialog moved to `customer-advance-modals.js` `voidAdvance`, used by the booking, visa and customer pages (two copies removed).
- **Tests:** `test/phase2.test.js` now expects a used advance to stay listed with nothing left. `npm test` 332 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo (admin), on Corporate Travel Co's page:** ADV-2026-0003 (fully used on an invoice) voided with its application reversed; ADV-2026-0002 corrected 300 → 250 by ADV-2026-0004. Ledger checks matched.
- **Not pushed or released.**

### Opening balance editable after creation, locked by the closing date — code commit `7ad7e30`

- **Why:** The user could not change a supplier's opening balance after creating the supplier. It could only be entered on the New form; Correct on the opening bill was hidden and its message pointed to the Opening balances page, which does not take customer or supplier accounts. The user chose the closing date as the lock.
- **`party-opening.js`:** `openingStatus(db, kind, id)` (amount, side, date, document, paid or used, locked) and `setOpening(db, kind, id, {opening, remarks})` for customers and suppliers:
  - add when there is none; change amount, date or side; or remove (empty amount);
  - the old opening document is reversed on its own date and voided; payments, credit applications, supplier credits, refunds and portal credits on it move to the new one;
  - refused: no reason, a new amount below what was paid or used, a side change or removal while something is paid or used, a date after the first payment or use;
  - **lock:** `assertOpenDate` on the old and the new date, so an opening dated on or before **Books closed through** cannot be added, changed or removed.
- **Routes:** `GET` and `POST /vendors/:id/opening`, `/customers/:id/opening` (POST admin only).
- **App:** the Edit customer or supplier form (admin) shows the Opening balance section, filled in, with a warning and a Why field; when locked it shows 🔒 "Locked. The books are closed through …" and no fields. The Correct message on opening invoices and bills now points to the Edit form.
- **Not covered:** portal opening balances (a portal top-up or a portal bill) are unchanged.
- **Tests:** `test/party-opening-edit.test.js` (3): a supplier opening bill changed after a payment (payment moved, October shows only the new amount), refusals; a customer opening added, switched side, removed; the closing-date lock. `npm test` 335 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo (admin):** Opening Test Supplier 1,000 → 1,200 from the Edit form (BILL-2026-0015 → BILL-2026-0016; refused first without a reason); with Books closed through 31 Oct the form shows the lock and no fields. Ledger checks matched.
- **Not pushed or released.**

### Full closing-date lock; portal opening balances editable — code commit `7d719da`

- **Why:** The user asked for portal opening balances to be editable like suppliers, and for the closing date to lock the whole system: nothing changed or voided once it is set.
- **Lock (`server/accounting.js`):** `postEntry` refuses a reversal (`reversal_of_id`) of any entry dated on or before **Books closed through** ("Locked: … is dated … Move the closing date in Settings first."). This covers every void, correct, delete, credit un-apply, deposit step undo, cancellation-note void and the Opening balances page. It is checked before the date check, so the message is the lock's.
  - **Exception:** a real cancellation of an older booking or visa (`voidInvoiceForCancellation` and its credit reversal pass `allowClosed`) still works, as a new event dated today.
  - **Reconciliations:** reopening one dated on or before the closing date is refused.
  - Not locked: non-money details (PNR, names, notes) and attachments.
- **Portal opening (`party-opening.js`):** `PARTIES.portal`. Money held on the portal is an opening top-up (method "Opening balance", from 3900); what we owe is an opening bill on the portal. Change, add or remove from the portal's Edit form (admin), with the same warning, Why and lock; the change is refused if the wallet would go below zero on any date. Routes `GET` and `POST /portals/:id/opening`.
- **README:** the closing date paragraph is updated (voids no longer pass).
- **Tests:** `test/closing-lock.test.js` (3): closed-period invoice, payment, payment correction and journal void refused while an October payment voids; a September sale cancelled after closing; a portal opening changed within the wallet, refused below zero, locked when closed. `npm test` 338 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo (admin):** with the books closed through 31 Oct, Void on VIS-2026-0002 showed the Locked message and nothing changed, and correcting its October payment was refused; a portal opening changed 750 → 800 (TOP-2026-0003 → TOP-2026-0004) from the Edit form. Ledger checks matched.
- **Not pushed or released.**

### No signature lines on printed documents — code commit `15bd208`

- **Why:** The user does not need customers to sign anything ("zarorat nai hy is ki sign etc ki").
- **Removed:** the "Received by" line under printed invoices, credit notes and refunds (`ui.js` `pageRecord`), and the "Received by" and "Customer signature" lines on both receipt pages, with their CSS.
- **Kept:** "Prepared by: (staff name)", now small and grey (8pt) in print; Settings → Print "Prepared by" still turns it off.
- **Tests:** `npm test` 338 passed, `npm run test:e2e` 43 passed, `npm run check` OK. Checked in the demo: INV-2026-0006 and receipt PMT-2026-0002 show only Prepared by.
- **Invoice redesign (not built yet):** mockups shown for a travel-style table (Passenger, Route, Ticket no., Amount; Qty and Unit price only when a quantity is above 1), logo, customer TRN, How to pay (bank, IBAN, QR), terms; stamp dropped. Waiting for the user to say whether the agency is VAT registered.
- **Not pushed or released.**

### New invoice layout (Phase A, no VAT) — code commit `3700873`

- **Why:** The user approved the clean invoice mockup and said "start phase A". VAT (Phase B) waits until the user says whether the agency is VAT registered; the QR code was left out (the payment link prints as text) to avoid adding a library.
- **Layout (`invoice-detail.js`, `styles.css`):**
  - header: logo or initial, company name, address, email · phone; right: kind, number, "issue · due";
  - Bill to: name, customer number · address, email · phone, **TRN**; right: **Trip** (route, dates, passengers, booking number) on ticket invoices, or a service invoice's own payment terms;
  - table: ticket invoices show **Passenger, Route / service, Ticket / PNR, Amount** (the ticket number from the passenger's cost line, else the booking PNR); other invoices show Description and Amount; **Qty and Unit price only when some line's quantity is not 1**; lighter table styling for every document;
  - totals: Subtotal only when it differs, Total, **Paid** with one line per payment (date · method, receipt number and reference small) and per applied credit note, refunds added back, then Balance due; amount in words on the left;
  - **How to pay** (bank, account name, IBAN, payment link) while something is due; **terms** from Settings in small print; Prepared by as before.
  - Removed: the Amount due line in the header, the separate trip box (`tripDetailsHtml`, `sourceMetaHtml`).
- **Settings:** logo upload (made at most 480 px wide, PNG or JPG under 300 KB; only `data:image/png|jpeg|webp` accepted), bank, account name, IBAN, terms under every invoice (`company_logo`, `bank_name`, `bank_account_name`, `bank_iban`, `invoice_terms`). The logo replaces the initial on every printed document (`companyMark`).
- **Customers:** `trn` column and a TRN field on the customer form.
- **Bookings:** the passenger line field is "Ticket no. / PNR" (empty uses the booking PNR).
- **Tests:** `test/http-security.test.js` refuses SVG, HTML, `javascript:` and oversized logos and saves bank and terms; the e2e ticket-invoice test checks Passenger, the ticket number and no Unit price. `npm test` 338 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Checked in the demo:** INV-2026-0014 (BK-2026-0009, Corporate Travel Co) shows the logo, customer TRN, Trip, Ali Khan with 176-2401234567, Sara Khan with the booking PNR K7QX2M, the service fee ×2 with Qty and Unit price, two payments (cash; payment link with reference), Balance due 2,000, the bank line and the terms.
- **Not pushed or released.**

### Invoice follow-ups: logo, no Qty on ticket invoices — code commits `deae565`, `2081f99`, `fff6aa7`

- **Logo** (`deae565`, `fff6aa7`): centered beside the contact lines and a little larger (52 px high, up to 180 px wide). When a logo is set, every printed document shows the logo with the address, email and phone, and no company-name text (the user: "logo and rest of details except company name"); the logo's alt text carries the name. Then (`287f36b`), at the user's request, the address and contact lines sit below the logo instead of beside it.
- **Ticket invoices** (`2081f99`): never show Qty or Unit price; a line with another quantity prints "Service fee · 2 × AED 50.00" in the Route / service column. Service invoices keep Qty and Unit price when some quantity is not 1.
- **Tests:** `npm test` 339 passed, `npm run test:e2e` 43 passed, `npm run check` OK. Checked in the demo on INV-2026-0014.
- **Not pushed or released.**

### Print preview and PDF sharing in the desktop app — code commit `cacd626`

- **Why:** The user asked for a preview on Print, and for the PDF to go along when sharing to WhatsApp. A wa.me link cannot carry a file, so the desktop app makes the PDF and hands it to the system.
- **Desktop (`desktop/main.js`, `preload.js`, `config.js`):** a second bridge, `netfareDocs` (`preview`, `save`, `share`), answered only for the main window while it shows Netfare (`fromNetfarePage`). The PDF is the page as it prints (`webContents.printToPDF`, A4).
  - `docs:preview` writes the PDF to a private temp folder (0700/0600) and opens it in the plain file-preview window (the PDF viewer has print and save);
  - `docs:save` asks where to save, starting in Downloads;
  - `docs:share`: on macOS a `ShareMenu` with the PDF and the message (WhatsApp, Mail, Messages, AirDrop); on Windows and Linux the PDF is saved to Downloads and shown, and the WhatsApp chat or email opens (`isShareUrl` allows only `https://wa.me/…?text=` and `mailto:`);
  - the temp folder is removed when the app quits; `pdfName` turns "INV-2026-0014 · Netfare" into `INV-2026-0014.pdf` with no folders.
- **App:** `ui.js` `printPage` uses the preview when the bridge is there, else `window.print()`; the Print buttons of invoices, receipts, refunds, cancellations, bills, bookings, visas and supplier credits use it. The invoice Share window shows "INV-….pdf goes with WhatsApp and Email" in the desktop app; WhatsApp and Email close it, then share; "Save PDF" saves. In a browser nothing changes.
- **Tests:** `test/desktop-config.test.js` (file names, allowed share links). `npm test` 340 passed, `npm run test:e2e` 43 passed, `npm run check` OK; the browser Share window is unchanged.
- **Not checked:** the preview, Save PDF and the Mac share menu in the built desktop app (they need Electron); try them once in the next build.
- **Found, not fixed:** `public/js/views/supplier-credits.js` has an inline `onclick` on the bill link, which the CSP blocks (console error on the Supplier credits list).
- **Not pushed or released.**

### Second ponytail audit (this session): six fixes — code commit `e61d712`

- **Why:** The user ran /ponytail-audit on today's changes and said "Fix all 6".
- **1. Bank details are admin-only** (`server/routes/settings.js`): a staff member with Settings rights could change the IBAN printed on invoices, unlogged. Now bank name, account name and IBAN changes are refused for staff ("Only the admin can change the bank details printed on invoices"), each admin change is written to the audit log (old → new), and the fields are read-only for staff in Settings.
- **2. Passengers kept after Edit details** (`invoices.js`, `job-details.js`): the invoice matched "current destination – passenger", so changing the destination (confirmed on INV-2026-0014) or a name dropped passengers and ticket numbers. It now matches the name only (`description.endsWith(' – ' + name)`), and renaming a passenger renames the invoice line text too (exact match, so "Mali Khan" is untouched when "Ali Khan" is renamed).
- **3. One move list** (`server/services/document-moves.js`, new): `MOVES` per kind (invoice, bill, credit note, supplier credit) with `moveLinks` and `firstUse`, used by `correctDocument`, `correctCredit`, `job-correct` and `party-opening` (four copies removed). An opening invoice now takes its visa deposit events along; a replaced bill now also takes its portal credits and post-dated cheques. `test/document-moves.test.js` lists every table with an `invoice_id`, `bill_id`, `credit_note_id` or `supplier_credit_note_id` column and fails unless it moves or is left out with a reason.
- **4. Test:** a portal "we owe" opening (an opening bill on a credit portal) changed after a payment; the payment moves and the supplier's own opening bill stays.
- **5.** The inline `onclick` on the Supplier credits bill link is removed (the CSP blocked it; the row handler already ignores links).
- **6.** A PDF shared to Downloads on Windows gets "(2)", "(3)" … instead of replacing a file (`config.freeName`).
- **Tests:** `npm test` 345 passed, `npm run test:e2e` 43 passed, `npm run check` OK. Demo: changing BK-2026-0009's destination keeps Ali Khan and 176-2401234567 on INV-2026-0014; the Supplier credits page has no inline handlers and its bill link opens the bill; ledger checks matched.
- **Not pushed or released.**

### Cleaner Daily Sales Report — code commit `2384c8a`

- **Why:** The user asked for a better DSR, approved the mockup and the print preview mockup ("ok do it").
- **Layout (`public/js/views/reports/daily-sales.js`):**
  - totals first (`overviewHtml`): tiles for total sales (with counts), received (cash, card and bank, sales and older invoices), on credit, refunds paid, and gross profit (only with Show profit); "How the money came in" as a bar with Cash / Card & payment link / Bank, advance or credit used and visa deposits; "Cash and bank" opening, in, out, closing;
  - each kind of work is a section that folds (`data-dsr-fold`), with its count and total in the header: tickets and bookings, visas and service income start open; cancellations and refunds, money collected for older invoices, money paid out and by staff start folded;
  - the five Cash, Card, Bank, Other and Credit columns become **Paid by** (small chips, e.g. "Cash 3,000.00", "Card 1,500.00", "Advance / credit") and **Due**; Fare and Fee columns are gone (fee under the total; a visa deposit as "+ deposit"); collections use the same Paid by chips;
  - section letters (B–H), the duplicated titles and the long note are gone; the meta line says who printed it;
  - kept: `data-dsr`, `data-dsr-table`, `data-dsr-section` (summary is the overview), `data-dsr-summary`, the staff picker and Show profit.
- **Print:** the Print button uses `printPage` (the desktop preview); every section prints open; the DSR page is A4 portrait with "Page n of m" at the bottom (`@page dsr` margin box); the desktop PDF now follows each page's own print rules (`preferCSSPageSize`).
- **Tests:** the two e2e DSR tests now check Paid by and Due, the totals first, and a folded section opening on a click. `npm test` 345 passed, `npm run test:e2e` 43 passed (including the accessibility audit), `npm run check` OK. Checked in the demo.
- **Not checked:** the printed DSR and its page numbers in the built desktop app.
- **Not pushed or released.**

### Third ponytail audit (DSR): five fixes — code commit `d9471e3`

- **Why:** The user ran /ponytail-audit on the new DSR and said "Fix all 5".
- **1. Every bank account** (`server/services/reports/dsr-sections.js`): Cash and bank and Money paid out read only 1000 and 1010, so a second bank's money was missing. Now every `is_cash` account except petty cash (1020) and card clearing (1030) counts: 1000 is Cash, the rest add up in Bank ("Bank accounts" when there are several).
- **2. Paid-out total:** the section header leaves out transfers between your own accounts (`cash_deposit`) and says so ("own transfers not counted"); the lines inside are unchanged.
- **3. Counts:** the Total sales tile counts cancellations and supplier refunds apart ("1 cancellation · 2 supplier refunds").
- **4. Tests:** `test/dsr-sections.test.js` puts a payment into a second bank and checks Bank in, label and closing; the e2e DSR test checks Received equals the cash, card and bank amounts in the legend.
- **5.** The old summary styles (`.dsr-summary`, `.dsr-sum-box`, `.dsr-sum-row`) are deleted.
- **Tests:** `npm test` 346 passed, `npm run test:e2e` 43 passed, `npm run check` OK. Checked in the demo: "3 sales · 1 cancellation · 2 supplier refunds", Bank accounts with Old ENBD, Money paid out 1,761.00 without the 500 transfer.
- **Not pushed or released.**

### Invoices on A4 — code commit `8fad410`

- **Why:** The user asked that the invoice fit A4 properly.
- **Checked first:** invoices printed to A4 PDF with Chrome (Playwright `page.pdf` with the page's own print rules, as the desktop app does): INV-2026-0014 fits one page; a 22-passenger invoice (INV-2026-0015) ran to two pages with the table header repeated and no row cut.
- **Changed (`styles.css`, print):** tighter rows (6 px), so 21 passengers fit on page one instead of 16; How to pay and the terms are kept whole like the totals; every printed page shows "Page n of m" at the bottom right in a sans font (the DSR's centered page number uses the same font).
- **Tests:** `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### Logo size guide in Settings — code commit `d5f0470`

- **Why:** The user asked to show the best logo dimensions next to the logo field.
- **Settings:** the label reads "Logo on invoices and receipts · best: PNG, transparent background, 480 × 160 px (3 : 1), under 300 KB" (the print shows it 52 px high and up to 180 px wide; uploads are made at most 480 px wide). The preview, file picker and Remove sit on one line.
- **Tests:** `npm run test:e2e` 43 passed (including the accessibility audit), `npm run check` OK.
- **Not pushed or released.**

### Polished document style — code commit `0d2a3c3`

- **Why:** The user approved the new invoice mockups and asked for the same style on every document, without initials avatars.
- **All documents (`styles.css`):** a thin brand line along the top (on paper it sits above the content); the company block is kept narrow; item tables in a light bordered box; totals in a light grey card. Receipts, refunds and bills pick this up too.
- **Invoices (`invoice-detail.js`):** the status pill sits next to the number, with Issued and Due under it. Bill to on the left; opposite it, Trip (ticket), Application (visa: number, Ref, Group) or Service for. How to pay and the terms sit side by side.
- **Visa invoices:** columns Passenger, Passport no. (masked, with expiry), Visa type, Amount; the first line names the applicant, nationality, country and days. A refundable security deposit shows in its own card (Held, Returned or Settled, with received and returned dates), never in the total (`invoices.js` adds `visa_deposit`).
- **Settings:** separate terms under ticket invoices and visa invoices (new settings `invoice_terms_ticket`, `invoice_terms_visa`); the old terms are used for other invoices and when these are empty.
- **Checked:** A4 prints of a visa invoice with a deposit, a ticket invoice and a service invoice each fit one page; a receipt, a refund and a 22-line bill look right. Receipts now leave a gap after "Amount in words".
- **Tests:** `npm test` 346 passed, `npm run test:e2e` 43 passed (two visa tests now read the passenger table), `npm run check` OK.
- **Not done:** the booking, visa and service forms in the new style (mockup approved) are a separate step.
- **Not pushed or released.**

### Brand line colours in Settings — code commit `9f7c8cd`

- **Why:** The user asked whether the brand line takes the logo's colour; it was fixed to Netfare's navy and light blue. The user chose colour pickers in Settings.
- **Settings:** "Brand line on documents" has two colour pickers (main and second colour), a live preview and "Use Netfare colours". New settings `doc_color_dark`, `doc_color_light`; empty means Netfare's colours.
- **Server:** only `#rrggbb` is accepted (a colour goes into the page's style, so nothing else may pass).
- **App:** `applyDocColors()` in `app.js` sets `--doc-dark` and `--doc-light` when the app loads and after a save; every document's line uses them, on screen and in print.
- **Checked:** a maroon and gold pair saved and showed on the A4 print of INV-2026-0012; "Use Netfare colours" saves empty values.
- **Tests:** `npm test` 346 passed (the settings test checks bad colours are refused), `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### Forms in the new style — code commit `b2e38f9`

- **Why:** The user approved the booking, visa and service form mockups and asked for them after the document style.
- **All three forms:** uppercase section titles; under the customer picker one line with the customer number, first address line and TRN (or phone), from `public/js/customer-hint.js`; no initials avatars; a bar along the bottom (sticky while scrolling) with Sale, Cost, Profit and the margin, or Total and the number of lines; payment due and note on invoice in view; internal notes fold away.
- **Booking (`bookings.js`, `booking-passengers.js`):** Trip section (booking, travel and return dates; Route; Booking PNR). Passenger rows are Passenger | Ticket no. / PNR | Supplier | Cost | Sale; the ticket no. is no longer behind ⋯ (only quantity and accounts are); Passengers shows a count.
- **New visa (`visa-group-form.js`):** Visa section (application date, country, type, days, embassy/portal ref, travel date; days and ref no longer under More details); Applicants with a count; the security deposit (received by, received into) in a light blue card that shows when a deposit is entered; Deposit held in the bar. Applicant columns were narrowed so the table fits without scrolling at desktop width.
- **Visa edit (`visas.js`):** Customer, Visa, Applicant (name, nationality, passport, expiry, date of birth in a card), Price and Supplier cost sections.
- **Service invoice (`invoices.js`):** Invoice date and Payment due side by side; Service for (name, nationality, passport; the last two show once a name is typed); lines with Qty, Unit price, Income type and Amount. The compact line rows and their ⋯ were removed from `line-items.js`; a new line keeps the account of the line above (bills too).
- **Dark mode:** passenger and applicant table headers now use the theme colour (they were white).
- **Tests:** `npm test` 346 passed, `npm run test:e2e` 43 passed (booking, service invoice and Service for tests updated to the new layout), `npm run check` OK. Checked by eye at desktop and phone width, light and dark.
- **Not pushed or released.**

### Fourth audit fixes — code commit `366e76b`

- **Why:** `/ponytail-audit` of the work since the last audit found 4 things; the user said "Fix all 4".
- **1. Ticket no. lost (`booking-passengers.js`):** the ticket no. is saved on the cost line, so a row with a ticket no. and a sale but no cost saved without it. The form now stops with "Row n: enter the supplier cost to keep the ticket no." (or supplier ref for other items).
- **2. Phone forms (`styles.css`):** the form bar used the desktop padding (22 px) while phones use 17 px, so forms scrolled 5 px sideways; the phone block now matches. Checked: body 341 px wide, no sideways scroll, bar flush at the edges.
- **3. Test (`test/e2e/browser.test.js`):** the deposit test submits the visa, opens its invoice and checks the deposit card (Held, AED 4,000.00 collected, Returned AED 1,500.00), that the total is the sale only, and that the visa terms print (settings restored after). The booking test checks the ticket no. warning.
- **4.** Removed the unused `.bk-section-title` CSS.
- **Tests:** `npm test` 346 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### Release 1.0.17 — `7c53ec2`, tag `v1.0.17`

- **Why:** The user said "push and release".
- **Version:** 1.0.17 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`. The commit is `7c53ec2 Version 1.0.17`, with an annotated tag whose eight lines are the notes: the new invoice look and visa deposit box; Settings terms per kind, brand line colours and logo size; the new booking, visa and service forms; print preview and PDF share, A4 with page numbers; the cleaner DSR; the closing date and Restore from backup; opening balances changeable later and more Correct; fixes from four code audits.
- **Pushed:** `main` and `v1.0.17` on the first try.
- **Build:** the Release workflow (run 43025354852) passed: Build (win), Build (mac), Publish release.
- **Checked:** the release is public (not draft or pre-release) with `Netfare-mac-arm64.dmg`, `Netfare-mac-x64.dmg`, `Netfare-windows-x64.exe` and `latest.json`; `releases/latest` is v1.0.17 and `latest.json` says version 1.0.17, released 2026-11-11.

### Documents white in dark mode — code commit `64522af`

- **Why:** The user sent two screenshots of INV-2026-0020 (print preview, and the app in dark mode) and said "check the bugs", then "do test before fix", "Number should below email" and "in dark mode invoices & where ever documents remain in white only".
- **Tested before the fix (demo, INV-2026-0012):** in dark mode the table header and totals card were near white (rgb 246,248,251) with light text, so "Total AED …" vanished; the table box border was bright; the amount column had 0 px padding and touched the box edge (light mode too); printing from dark mode gave black page margins. The new e2e checks failed on the old CSS.
- **Fixed:**
  - `theme.css`: in dark mode `.doc` and `.statement-card` keep the light colours (white paper, dark text). This covers invoices, receipts, refunds, bills, bookings, visas, cancellations, supplier credits, portal ledgers and statements; a script found no unreadable text in any of them.
  - `styles.css`: the table box, its header and the totals card use theme colours instead of fixed ones; the last column keeps 12 px inside the box.
  - `theme.css` (print): `color-scheme: light !important`, because `theme.js` sets the colour scheme inline and the dark one painted the page margins black.
  - `invoice-detail.js`: the company phone is on its own line under the email, like the other documents.
- **Checked:** A4 prints from light and dark mode match (white margins, one page).
- **Tests:** `npm test` 346 passed, `npm run test:e2e` 43 passed (the visa deposit test now also checks white paper in dark mode, the amount gap and the light print colour scheme), `npm run check` OK.
- **Not pushed or released.**

### Receive payment posts a receipt, not an advance — code commit `b28f77c`

- **Why:** The user asked why a payment received from the customer page shows as an advance, and then said "Haan, theek karo" to the correct way.
- **Before (checked on the demo):** `receivePayment` saved the whole amount as an advance (Bank Dr / Customer Advances 2400 Cr), then applied it to each invoice (2400 Dr / Trade Receivables Cr). Balances were right, but the customer page listed the receipt under Advances as "Unallocated", the statement showed "Advance received" and "Advance used", the DSR counted the shares as paid by Other and listed the whole receipt as an advance, and 2400 carried every receipt in and out.
- **Now (`advances.js` createAdvance/receivePayment):** one entry per receipt, source type `receipt`: Bank Dr the full amount (bank charges as before), Trade Receivables Cr per invoice share, Customer Advances Cr only for the leftover. The share payments point at that entry and carry `from_receipt = 1`.
- **Voids:** voiding one share (`invoices.js` deleteInvoicePayment) keeps the money as the customer's advance (Trade Receivables Dr / 2400 Cr), as before. Voiding the receipt reverses its entry, with extra lines in the same reversal for shares voided earlier (`reverseEntry` takes `extraLines`), so card settlements still see a true reversal. Old two-step receipts void as before.
- **Migration:** `payments.from_receipt`; the shares of earlier receipts are marked (same date, saved within 5 seconds of the receipt). On a copy of the live books it marked all 6 shares of the 3 receipts; voiding an old receipt and an old share on that copy kept the books balanced with every check matched (copy deleted).
- **Display:** customer page lists a receipt under Advances only while part of it is unused; the receipt page has Void for the admin (receipt wording in the dialog); statement shows only the leftover as "Advance received"; DSR counts shares by their method, lists them as payments, the leftover as "Advance · left from receipt", and labels the money in "Customer receipts".
- **Checked on the demo:** RCP-2026-0002 for 1,800 (1,550 to INV-2026-0011, 250 kept) posted one entry (1010 Dr 1,800 / 1100 Cr 1,550 / 2400 Cr 250); customer page, statement and DSR showed it as above; Void from the receipt page made INV-2026-0011 owe 1,550 again.
- **Tests:** new `test/receipt-entry.test.js` (failed before the fix): one entry, only the leftover through 2400, statement and DSR, share void then receipt void back to the start. `npm test` 348 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### Fifth audit fixes — code commit `528ef73`

- **Why:** `/ponytail-audit` of the dark-mode and receipt changes found 2 things; the user said "Haan, dono fix karo".
- **1. Payment void route (`server/routes/invoices.js`):** `DELETE /api/invoices/payments/:id` passed the whole request body to `deleteInvoicePayment`, so a request could set `withReceipt` (voids a receipt share without its entry) or `fromDeposit` (skips the visa deposit guard). Shown on a temporary database: the Receivables and Customer Advances checks stopped matching. The route now passes only the reason (`remarks`, or `reason`).
- **2. Receipt leftover used later (`advances.js` applyAdvance):** the payment copied the receipt's method, so an invoice showed e.g. "Dec 1 · Bank transfer" when the bank money came on Nov 12. It now reads "Advance applied" like every advance (the branch is deleted).
- **Tests:** `test/http-security.test.js` sends both switches through the real route and checks the books still match; `test/receipt-entry.test.js` checks the later use reads "Advance applied". Both failed before the fix. `npm test` 350 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### State rules, step 1: one advance status, one invoice status — code commit `14653e2`

- **Why:** The user asked for the app's implicit state machines (report given: bookings, visas, advances, invoices, bills, void stored two ways, deposits and smaller ones) and chose "Step 1 se shuru": the two inconsistencies first.
- **Advance status (`advances.js` advanceStatus):** written in five places (`advances.js` x3, `invoices.js` deleteInvoicePayment, `refunds.js` voidRefund) with three rules, so 70 applied + 30 refunded read "refunded" or "applied" by order. Now one function: open while money is left; once used up, refunded if any went back, otherwise applied. The migration brings older rows in line with the same rule (voided rows untouched). On a copy of the live books none of the 8 advances changes (copy deleted).
- **Customer page invoice badge (`customer-balances.js`, `customer-balance-detail.js`):** the page had its own rule (Overdue, else Sent), so a part-paid invoice not yet due read "Sent" there and "Partial" everywhere else. The server now sends `status_display` (from `invoiceDisplayStatus`) and the page shows it. Checked on the demo: INV-2026-0014 and 0015 read Partial, overdue ones Overdue.
- **Tests:** new `test/state-rules.test.js` (both tests failed before the fix). `npm test` 352 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Next (from the report):** step 2, visa and booking workflow tables with `allowed_actions` driving the buttons; step 3, invoice, bill and advance actions; step 4, `isVoid` and `/api/workflows`.
- **Not pushed or released** (1.0.18 is tagged and waiting in the GitHub Actions queue; this is not in it).

### State rules, step 2: booking and visa workflows — code commit `0845bda`

- **Why:** Step 2 of the state machine plan; the user said "Haan, step 2".
- **New `server/workflows.js`:** one table per job with every move (booking: edit, delete, confirm, travel, cancel, edit_details, correct, void; visa: edit, delete, submit, approve, issue, reject, cancel, edit_details, correct, void), the statuses that allow it, and the refusal message. `assertCan`, `can`, `allowedActions`. A void job allows nothing.
- **Services use it, same messages:** `bookings.js` (edit, delete, confirm, travel), `visas.js` (edit, delete, submit, approve, issue, reject), `cancellations.js` (cancel), `job-details.js` (edit details), `job-void.js` and `job-correct.js` (their own `open` lists are gone). Checks that need data stay where they were: the travel date, an existing cancellation note, a visa security deposit.
- **Records carry `allowed_actions`;** the booking and visa pages draw their buttons from it (the travel-date and visa cancellation-note conditions stay as extra conditions on the page).
- **Checked:** `test/workflows.test.js` pins what each status allows and the messages (test 2 failed before the change). On the demo all 16 bookings and visas (every status, void included) show exactly the buttons the old rules showed.
- **Tests:** `npm test` 354 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Next:** step 3 (invoice, bill and advance actions), step 4 (`isVoid` helper and `/api/workflows`).
- **Not pushed or released.**

### State rules, step 3: invoices, bills and advances — code commit `78828c7`

- **Why:** Step 3 of the state machine plan; the user said "Haan, step 3".
- **`server/workflows.js`** now also has invoice (edit, delete, finalize, record_payment, payment_link, correct, void), bill (edit, delete, finalize, record_payment, correct, void) and advance (apply, refund, correct, void). A rule's `when` narrows a move by the record's own fields: money still due, owned by a booking, visa or cancellation, an opening balance, an advance still unused and not a receipt. `when` shapes `allowed_actions`; `assertCan` checks the status only, so every server message stays the same and the services keep their own owner and amount checks.
- **Services:** `invoices.js` and `bills.js` use `assertCan` for edit, delete, finalize, record payment (and the invoice payment link); invoices, bills and advances carry `allowed_actions` (also the advances listed on bookings, visas and the customer page).
- **Screens:** the invoice, bill, booking, visa and customer pages draw those buttons from `allowed_actions`; the old `canVoid`/`canRecordPayment` flags are gone.
- **Checked:** `test/workflows.test.js` pins what each kind of record offered before (19 cases) and that records carry the list (that test failed before the change). On the demo all 33 invoices and bills and every advance show exactly the buttons the old rules showed.
- **Tests:** `npm test` 356 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Next:** step 4 (`isVoid` helper and `GET /api/workflows` for agents).
- **Not pushed or released.**

### State rules, step 4: isVoid and GET /api/workflows — code commit `34a1016`

- **Why:** The last step of the state machine plan; the user said "Haan, step 4".
- **`isVoid(record)`** (`server/workflows.js`): a void is stored as `status = 'void'` (invoices, bills, payments…) or as a `voided_at` date (bookings, visas, advances, deposits, cancellations). The workflow check and the places that show a booking, visa or advance as void (`bookings.js`, `visas.js`, `advances.js`, `audit-chain.js`) use it. Same results as before.
- **`GET /api/workflows`** (`server/routes/index.js`): the whole table as plain data, for each of booking, visa, invoice, bill and advance its states and every move (`from`, `to`, `message`, and `condition` in words where a rule has one). The code behind a condition is not sent. Every signed-in user may read it (added to the shared reads in `permissions.js`); the rules are not private.
- **Tests:** `test/workflows.test.js` (isVoid, a void record allows nothing) and `test/http-security.test.js` (the route as admin and as staff with no rights); both failed before. `npm test` 358 passed, `npm run test:e2e` 43 passed, `npm run check` OK. Checked on the demo: the route answers with the five kinds.
- **The state machine plan is done:** step 1 (`14653e2`), step 2 (`0845bda`), step 3 (`78828c7`), step 4 (this). Not covered on purpose: post-dated cheques, compliance items, reminders and the desktop setup states.
- **Not pushed or released.**

### Sixth audit fixes: allowed_actions keeps its promise — code commit `8ef10cf`

- **Why:** `/ponytail-audit` of the state rules found 3 things; the user said "Haan, teeno fix karo".
- **1. Mark travelled (`workflows.js`, `booking-detail.js`):** `allowed_actions` listed `travel` before the travel date, but the server refuses it then (BK-2026-0010 on the demo). The rule now has `when` + condition "on or after the travel date". The page no longer checks the date itself: a confirmed booking that may not travel yet shows the button greyed out with "Available from the travel date (…)", as before.
- **2. Void of a visa with a deposit (`workflows.js`, `visas.js`):** every visa now carries `holds_deposit` (any non-void deposit, the same test `job-void.js` uses). The void rule refuses while it is set, so VIS-2026-0006 (deposit SD-2026-0001) no longer offers Void.
- **3. Visa page (`visa-detail.js`):** the extra `!visa.cancellation` on Correct and Void is gone; an active cancellation note always means the visa is cancelled, which already removes them.
- **Checked on the demo:** BK-2026-0010 lists no `travel` and shows the greyed button with the date; VIS-2026-0006 lists no `void` and has no Void button.
- **Tests:** `test/workflows.test.js` (failed before the fix). `npm test` 359 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### Simple design, phase 4 — code commit `a76a789`

- **Why:** The user asked for Linear / Apple Notes simplicity ("cut taglines, helper text and secondary labels"); report first, then "Do all six".
- **Check:** `scripts/copy-budget.js` also counts grey prose, paragraphs, callout text, sentence placeholders (not "e.g. …") and long tooltips. Counted that way: 46.
- **Settings:** backup rows are a title and a button; the Danger zone tagline, bank-detail tooltips and label notes are gone; "Terms under other invoices" is "Default terms".
- **One menu:** the top menu is removed (`menu.js`, `app.js`, `index.html`, `theme-boot.js`, `theme.css`, Settings). Anyone who chose it gets the side menu.
- **Pop-ups:** void asks only for a Reason; refund and cancellation keep the money notes only.
- **Code:** `.callout.warning/.danger/.success` and `.form-note.danger` replace inline colours; `internalNotesHtml()` in `ui.js` is shared by bookings and visas; DESIGN.md updated.
- **Tests:** `npm test` 359 passed, `npm run test:e2e` 43 passed, `npm run check` OK; Settings, void pop-up and callouts looked at in light and dark.
- **Not pushed or released.**

### Release 1.0.19 — `057e866`, tag `v1.0.19`

- **Why:** The user said "push & Release". 1.0.18 (tag `v1.0.18`, `d23d8ad`) was never built: its run stayed queued during a GitHub Actions incident, so 1.0.19 carries its changes too.
- **Checked first:** the committed code, including the two "simple design phase 4" commits (`a76a789`, `95e80f1`, made outside this session), passed `npm run check`, `npm test` (359) and `npm run test:e2e` (43) in a clean worktree. Another session's unsaved edits (`visa-detail.js` greyed Void, `changes.md`) were left out and untouched.
- **Version:** 1.0.19 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`; commit `057e866 Version 1.0.19`; annotated tag with six notes: receipts not advances, buttons from one set of server rules, one menu and less helper text, documents white in dark mode, one advance status and real invoice status, fifth and sixth audit fixes.
- **Pushed:** `main` and `v1.0.19` on the first try. Build run 43194569606 passed: Build (mac), Build (win), Publish release.
- **Checked:** the release is public (not draft or pre-release) with `Netfare-mac-arm64.dmg`, `Netfare-mac-x64.dmg`, `Netfare-windows-x64.exe` and `latest.json`; `releases/latest` is v1.0.19 and `latest.json` says 1.0.19, released 2026-11-12.
- **Open:** the 1.0.18 run (43097815041) still shows queued with no jobs; GitHub refuses cancel and force-cancel ("has not been queued yet"). If it ever ran it would publish 1.0.18 after 1.0.19. Deleting the `v1.0.18` tag would stop it; that needs the user's OK.

### Printed documents on white paper in the desktop app — code commit `b2a8403`

- **Why:** The user sent INV-2026-0033.pdf (printed from the desktop app) and said the invoice print is not good. The A4 margins and the space under the invoice were light blue-grey, and the "S" letter square had a soft shadow.
- **Cause:** the PDF painted the margins `#f3f6fa`, the desktop window's background colour (`desktop/main.js`). Electron's `printToPDF` fills the margins with the window colour; Chrome uses white, so the earlier Chrome print checks looked fine. Reproduced with this repo's Electron: window `#f3f6fa` gave tinted margins, window white gave white.
- **Fixed:** `printPdf()` (used by Print preview, Save PDF and Share) sets the window white while the PDF is made and restores `WINDOW_COLOUR` afterwards, also when printing fails. Print CSS (`theme.css`) removes the `.brand-mark` shadow (screen keeps it).
- **Test:** `scripts/smoke-desktop.js` (run on every release build, Mac and Windows) now calls the app's own Print preview and fails if the PDF has the `#f3f6fa` tint. It failed on the old build and passed after rebuilding the Mac app with the fix. `npm test` 359 passed, `npm run test:e2e` 43 passed.
- **Not data bugs:** the passenger name on that invoice was typed in small letters, and its Ref says "Urgent".
- **Slip, put right:** while adding this entry a script emptied the working `changes.md` (opened for writing before reading). The committed file was restored from git, and another session's unsaved entry ("State rules, step 5") was rebuilt word for word from that session's log; it stays unsaved, as before.
- **Not pushed or released.**

### Logo lined up with the address on documents — code commit `f478a1e`

- **Why:** The user asked for the Shikra Travel logo for Netfare, then said it should line up properly with the address.
- **Logo file (for the user, not in the repo):** made from `ShikraTravel Website Final/logo/png/shikratravel-horizontal-transparent-navy-text.png` (the kit says horizontal is for invoices): transparent edges trimmed, 480 × 110 px, transparent PNG, about 13 KB.
- **Layout (`styles.css`):** on documents the logo kept a fixed 52 px box and a wide logo was drawn 180 × 42 inside it, with empty space above and below. Now `.doc-brand .brand-logo` is `height: auto; max-height: 52px; max-width: 220px`, so the box is the logo. Checked on the demo: the logo starts at the address's left edge (both 49 px), shows 220 × 50, the gap to the address is 13 px; the demo's own 160 × 60 logo still shows 52 px high; the sidebar logo is a different element and does not change. A4 print checked.
- **Tests:** `npm run test:e2e` 43 passed, `npm run check` OK.
- **Not pushed or released.**

### Release 1.0.20 — `158dea4`, tag `v1.0.20`

- **Why:** The user said "Haan, release karo" after the white-paper print fix and the logo alignment.
- **Checked first:** the committed code passed `npm run check`, `npm test` (359) and `npm run test:e2e` (43) in a clean worktree; another session's unsaved edits were left out.
- **Version:** 1.0.20 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`; commit `158dea4 Version 1.0.20`; tag notes: documents print on white paper in the desktop app; the logo lines up with the address and a wide logo shows larger; the letter square prints without a shadow.
- **Pushed:** `main` and `v1.0.20` on the first try. Run 43201339122 passed (Build mac, Build win, Publish release); the first watcher stopped early on a network hiccup, the build itself was fine. The smoke test printed "prints on white paper" on both Mac and Windows.
- **Checked:** public release (not draft or pre-release) with both Mac `.dmg`s, the Windows `.exe` and `latest.json`; `releases/latest` is v1.0.20 and `latest.json` says 1.0.20, released 2026-11-12.
- **Still open:** the ghost 1.0.18 run (43097815041) still shows queued; deleting the `v1.0.18` tag would stop it for good and needs the user's OK.

### Customer page: a Receipts list — code commit `4d66f7f`

- **Why:** From the pending list; the user said "Customer page par Receipts ki list. do this first clean". Since `b28f77c` a receipt that went fully to invoices was not under Advances, so the customer page showed nothing for it and the user could not find it to void it.
- **Server (`customer-balances.js`):** `getCustomerBalance` returns `receipts`: every non-void receipt (`is_receipt = 1`) of the customer, newest first, with method, amount, what is left as advance and the invoices it paid (posted payments from it).
- **Page (`customer-balance-detail.js`):** a "Receipts" fold, first among the folds, with Receipt (number, date), Method, Invoices paid, Amount, Left as advance; a row opens `#/customer-receipts/:id` (Print, Void). Advances keeps only money that is still an advance.
- **Checked on the demo:** Corporate Travel Co shows Receipts (1): RCP-2026-0001, Bank transfer, INV-2026-0013, AED 100.00; the voided RCP-2026-0002 is not listed; the row opens the receipt page with Void.
- **Tests:** `test/customer-receipts.test.js` (failed before the change). `npm test` 360 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Committed alone:** the uncommitted top-menu restore and another session's unsaved edits were left out of this commit.
- **Not pushed or released.**

### Bank charges & card fees report; card and payment-link fees in 6710 — code commit `d0b18bc`

- **Why:** From the pending list. The user asked first why the monthly 99 bank fee has a "Bank Account (bank debits)" supplier and how charges are tracked (explained: every expense is a bill and needs a supplier; for a fee the bank takes itself, Netfare makes the bank's own supplier; the bill is paid by "Bank debit" at once, so its balance is always 0), then said "yes alag banao card and payment link and rest".
- **New account 6710 Card & Payment Link Fees** (`default-accounts.js`, `SYSTEM_CODES.CARD_FEES`): added on start where 6710 is free (it was free in the live books, checked on a deleted copy). Card settlements post the fee there; a 6710 the user made for something else is refused with a clear message, never used. The 5 older live settlements (fees 219.36) stay in 6700; history is not rewritten.
- **Report (`server/services/reports/bank-charges.js`, `GET /api/reports/bank-charges`, Reports → For your accountant → "Bank & card fees"):** every line on 6700 and 6710 in the period, from the ledger, with what it was on: customer payment, receipt / advance, supplier payment, portal top-up, refund, card & payment-link fee (settlement, payments, fee %), bank fee (bills of the "(bank debits)" supplier: Compliance and Bank reconciliation), expense bill, journal entry. Customer or supplier, bank account, link to the document; totals for 6700, 6710 and both, by kind and by month. An entry and its reversal both in the period are left out (voids and corrections); anything else stays, so the total equals the ledger.
- **Fee share:** each card or payment-link payment shows "Settled in CS-… · fee share …" (the settlement's fee split by amount, last line takes the rounding; a card receipt's line is split over its invoices). The card settlements list shows the fee as a percent.
- **Receipt and refund pages** now show their bank charge. Invoice payments from a receipt no longer say "From advance".
- **Checked on the demo:** 6710 was created on start; a payment-link payment (PMT-2026-0021, 1,500) settled as CS-2026-0003 at 2.5% shows 37.50 in 6710, the report lists it with "1 payment · 1500.00 in, fee 2.50%" (and an older 6700 settlement as a card fee), INV-2026-0014 shows "Settled in CS-2026-0003 · fee share AED 37.50", the settlements list shows 2.50%.
- **Tests:** new `test/bank-charges-report.test.js` (failed before), `card-settlements.test.js` expects 6710, the reports home now counts 11 reports. `npm test` 363 passed, `npm run test:e2e` 43 passed, `npm run check` OK.
- **Committed alone:** the uncommitted top-menu work and another session's unsaved edits were left out.
- **Not pushed or released.**

### Top menu back — code commit `a28218c`

- **Why:** The user asked "top menu q hatam kiya ?" (it was removed in simple design phase 4, `a76a789`, made in another session) and then "Haan, wapas lao".
- **What came back:** only the menu parts of `a76a789`, reversed: `menu.js`, `app.js`, `index.html`, `theme-boot.js` as they were, the top-menu CSS in `theme.css` (the new callout tones stay), the Side/Top choice in Settings (the other helper-text cuts stay), and the browser test "menu: Settings switches to the top menu…" with its accessibility check. A choice saved before (`netfare.menu`) works again. DESIGN.md now says the choice is back.
- **Checked:** Top shows Home, Travel, Sales, Money back, Suppliers, Bank and books, Reports with the bell in the bar; a panel opens; Side brings the side menu back. Reviewed with `/ponytail-review` (one finding, the DESIGN.md line, fixed). `npm test` 363, `npm run test:e2e` 43 passed.

### Visa page: Void greyed out while a deposit is held — code commit `3a958a6`

- **Why:** Made in another session as "State rules, step 5", whose unsaved log entry described the same travel-date and deposit rules already recorded under the sixth audit fixes (`8ef10cf`); the user said to include all work. This entry keeps what was new in it.
- **What:** an open visa that may not be voided only because a security deposit belongs to it shows Void greyed out with "Settle or void the security deposit first" (like Mark travelled before the travel date), instead of no button.
- **Still outside the workflow table (on purpose):** post-dated cheques (status chosen freely in the edit form; a bounced cheque goes back to issued when presented again), compliance items (active/paused/done), reminders (open/done), refunds (paid/void), and visa deposit status (worked out from its events).
- **Checked:** VIS-2026-0006 on the demo shows the greyed button with that reason. Tests as above.
- **Not pushed or released.**

### Release 1.0.21 — `05da5c1`, tag `v1.0.21`

- **Why:** The user said "Haan, release karo" after all work was committed.
- **Checked first:** a clean worktree of the committed code passed `npm run check`, `npm test` (363) and `npm run test:e2e` (43).
- **Version:** 1.0.21 in `package.json`, `package-lock.json` (lines 3 and 9) and `desktop/package.json`; commit `05da5c1 Version 1.0.21`; six tag notes: the customer Receipts list; the Bank & card fees report; card and payment-link fees in 6710 with fee shares; bank charges on receipt and refund pages; the top menu back; the greyed visa Void.
- **Pushed:** `main` and `v1.0.21` on the first try. Run 43520010353 passed (Build mac, Build win, Publish release); the smoke test printed "prints on white paper" on both.
- **Checked:** public release with both Mac `.dmg`s, the Windows `.exe` and `latest.json`; `releases/latest` is v1.0.21 and `latest.json` says 1.0.21.

### Old GitHub releases deleted

- **Why:** The user said "old walay release delete ker do just 5 old release rakho" and confirmed the list.
- **Deleted (release pages, notes and installers):** v1.0.15, v1.0.14, v1.0.13, v1.0.12, v1.0.11, v1.0.9, v1.0.8, v1.0.7, v1.0.6, v1.0.5, v1.0.4, v1.0.3, v1.0.2, v1.0.1, v1.0.0.
- **Kept:** v1.0.21 (latest), v1.0.20, v1.0.19, v1.0.17, v1.0.16. All 22 version tags stay, so any old version can be rebuilt from its tag.
- **Checked first:** the website and the app's update check use `releases/latest` only; after the deletion `latest.json` still says 1.0.21.

### Next session

1. Start from the latest `main`. The tags `v1.0.0` to `v1.0.12` exist (v1.0.10 has no release). The user's Mac runs the 1.0.2 desktop app; its books are in `~/Library/Application Support/Netfare/data`. Never touch that folder in tests: use `NETFARE_USER_DATA` and `LEDGERLY_DATA_DIR` pointing at temp folders.
2. The user's Mac runs 1.0.4 (the bell worked); 1.0.5 is published and should show in the bell.
3. **Release 1.0.22** is published (2026-11-14): searchable dropdowns, a calendar for every date field, two-line visa applicants, the paid-by filter and list totals, the pending bar and Cash card breakdown, no future dates on money and posted documents, the petty cash count and DSR deposit fixes, the backup warning, smaller photos, and the desktop crash message. 1.0.21 before it: the customer Receipts list, the Bank & card fees report, card fees in 6710, the top menu back. Nothing is waiting to be released. Ask the user to check in the office: the Shikra Travel logo, the new dropdowns and calendar, the list totals, Print preview and Share, reminders, and Restore from backup once in the built app. Card fees made before 1.0.21 (307.26 on the user's books) are still in 6700; a journal entry Dr 6710 / Cr 6700 would move them if the user wants. VAT (Phase B) waits on the user.
4. **Website:** live at `shikragroup.com/netfare/`. HTTPS redirect and analytics are fixed. The user keeps the old screenshots live by choice; the repo has new ones (Blue Dune Travel / Karim Aziz) for a later upload. Re-run `npm run website:screens` after more screens are simplified.
5. **Still open:**
   - the 4 remaining audit leads (see `NEEDS-VALIDATION.md` in run-2; login lockout and restore are fixed);
   - testing the installers by hand on Mac and Windows;
   - testing "Start from a backup" in the desktop app by hand.
6. Use a disposable database for review; never modify live data. Append the next change under a new date heading before committing.
7. **Windows signing (the user decides later):** On a real Windows PC (2026-11-07) the user found that Smart App Control blocks the unsigned Netfare installer; after turning it off, the app works, but the installer shows "Unknown publisher".
   - **Options:** (a) the Microsoft Store, which is free for individuals (ID and selfie check), MSIX signed by Microsoft, with no SAC block or warning; (b) a paid OV code-signing certificate (Sectigo, SSL.com, Certum, about US$100–400 a year) with cloud signing in the release workflow; (c) leave it unsigned, which is not advised.
   - Azure Artifact Signing is not open to individuals in the UAE.
   - The user was advised not to turn SAC off on other office PCs: KB5127648 (October 2026) can grey out turning it back on.
