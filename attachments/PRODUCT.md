# Product: Student Billing System (frontend prototype)

Status: **Approved at Gate 2 on 2026-11-28**
Last updated: 2026-11-28

## 1. Product framing

**Problem.** Students don't have an easy way to see what they owe or to pay it. Cashiers record payments by hand. Admins have no up-to-date view of how much has been billed, collected and is still outstanding.

**Target users.** These are the students, cashiers and admins of one school.

**Success criteria** (from the brief):

1. A student can see their balance and every invoice without visiting the office.
2. A cashier can record a payment and produce a receipt in under one minute.
3. The dashboard figures match the invoice and payment data.

**Non-goals.** This phase has no real backend, authentication or payment gateway. It also excludes accounting or a general ledger, payroll, multiple campuses, a native app, and SMS or email.

## 2. Main user journeys

| ID  | Journey                                                                                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| J1  | A **student** signs in, sees their balance, opens an invoice, pays the full or a partial amount through the simulated checkout, and gets a receipt. |
| J2  | A **cashier** signs in, searches for a student, sees their open invoices, records a cash or bank payment, and prints the receipt.            |
| J3  | An **admin** sets up the fee structure for a term, generates invoices for a class, watches the dashboard, and follows up overdue invoices.  |
| J4  | An **admin** creates a cashier or student account and hands over a one-time password-reset link.                                             |
| J5  | **Any user** forgets their password, resets it with a link, and signs in.                                                                     |

## 3. Permissions matrix

✅ allowed · 👤 only their own data · ❌ not allowed

| Action                                             | Student                     | Cashier             | Admin |
| -------------------------------------------------- | --------------------------- | ------------------- | ----- |
| View invoices and invoice details                  | 👤                          | ✅ all students     | ✅    |
| View payments and receipts                         | 👤                          | ✅                  | ✅    |
| Pay an invoice online (simulated)                  | 👤                          | ❌                  | ❌    |
| Record a counter payment                           | ❌                          | ✅                  | ✅    |
| Void a payment (with a reason), _if F-26 is selected_ | ❌                       | Request             | ✅    |
| View the summary dashboard                         | 👤 own account summary      | ✅ collections and school summary | ✅ full |
| Manage students (create, edit, deactivate)         | ❌                          | ❌                  | ✅    |
| Manage fee structures, generate or cancel invoices | ❌                          | ❌                  | ✅    |
| Manage staff users                                 | ❌                          | ❌                  | ✅    |
| Settings (school, currency, receipt prefix)        | ❌                          | ❌                  | ✅    |
| Own profile and change password                    | ✅                          | ✅                  | ✅    |

> In the prototype these checks run in the browser only (ADR-001). The backend phase enforces them on the server.

## 4. Suggested features

Size: S = a few hours or less, M = about a day, L = several days and must be split.

### Must

| ID   | Feature                                                                                                     | User value                         | Size | Depends on | Risk |
| ---- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------- | ---- | ---------- | ---- |
| F-01 | Sign in (simulated): email and password against demo accounts, error on wrong details, redirect by role    | Entry to the app                   | S    | F-06       | Low  |
| F-02 | Sign out                                                                                                    | Safe shared computers              | S    | F-01       | Low  |
| F-03 | Forgot and reset password (simulated: a reset link is shown on screen instead of emailed)                   | Users can recover access           | S    | F-01       | Low  |
| F-04 | Profile and change password                                                                                 | Users control their account        | S    | F-01       | Low  |
| F-05 | App shell: collapsible sidebar with role-based navigation, header with breadcrumb, user menu, light and dark mode, "Demo prototype" banner, mobile drawer | Consistent, professional navigation | M | –   | Low  |
| F-06 | Mock data layer: typed data functions, seeded fake school (about 120 students, 3 classes, 2 terms), `localStorage` persistence, "Reset demo data" | Realistic demo; contract for the backend | M | – | Med  |
| F-07 | Student dashboard: balance due, next due date, paid this term, overdue warning, recent payments             | Student knows where they stand      | M    | F-06, F-08 | Low  |
| F-08 | Student invoices: list with status badges, plus a detail page with line items, payments and balance          | "See my own invoices"              | M    | F-06       | Low  |
| F-09 | Student pays an invoice: simulated checkout (card or mobile money), full or partial amount, success and failure paths | "Students pay their fees"   | M    | F-08       | Med  |
| F-10 | Receipts: receipt page with sequential number (`RCT-2026-000123`), print or save as PDF through the browser  | Proof of payment                   | S    | F-09, F-13 | Low  |
| F-11 | Student payment history                                                                                     | Track what was paid                | S    | F-09       | Low  |
| F-12 | Cashier: find a student (by name or student ID) and see their account (invoices, balance, payments)         | Fast lookup at the counter         | M    | F-06       | Low  |
| F-13 | Cashier records a payment: amount, method (cash, bank deposit, card machine), reference, chosen invoice. Blocks overpayment and confirms before saving | "Cashiers accept payments" | M | F-12 | Med |
| F-14 | Cashier dashboard: today's collections (theirs and everyone's), count, split by method, recent payments, plus school key figures | Cashier sees the day at a glance | M | F-13 | Low |
| F-15 | Admin dashboard: total billed, collected, outstanding, collection rate, overdue count; collections trend chart; outstanding by class chart; recent payments; overdue list | Decisions on follow-up | L (2 tasks) | F-06 | Med |
| F-16 | Invoices table (admin and cashier): search, filter by status, term and class, sort, pagination, link to detail | "View student invoices"         | M    | F-06       | Low  |
| F-17 | Payments table (admin and cashier): filter by date range, method and cashier, link to receipt                | Find any payment                   | M    | F-13       | Low  |
| F-18 | Students management (admin): list, create, edit, deactivate                                                  | Keep student records current       | M    | F-06       | Low  |
| F-19 | Fee structures (admin): fee items (tuition, lab, library…) with amounts per class and term                   | Standard fees in one place         | M    | F-06       | Low  |
| F-20 | Invoice generation (admin): bulk generate for a class and term from its fee structure, with preview and confirmation; create a single invoice; cancel an invoice | Billing a term in minutes | M | F-19 | Med |
| F-21 | Settings (admin): school name, currency, receipt prefix, terms, reset demo data                              | Configure without code             | S    | F-06       | Low  |

### Should

| ID   | Feature                                                                                                 | User value                         | Size | Depends on | Risk |
| ---- | ------------------------------------------------------------------------------------------------------- | ---------------------------------- | ---- | ---------- | ---- |
| F-22 | Staff user management (admin): list, create cashier or admin, deactivate, generate a one-time reset link | Admins create the accounts (A6)    | M    | F-18       | Low  |
| F-23 | CSV export of the invoices and payments tables (filtered view)                                          | Share with accounting              | S    | F-16, F-17 | Low  |
| F-24 | Reports: collections by period, class and method; outstanding aging (0–30, 31–60, 61–90, 90+ days)      | Spot problem areas                 | M    | F-15       | Med  |
| F-25 | Student statement of account: printable, with a date range                                              | Students and sponsors get one summary | S | F-08       | Low  |
| F-26 | Void a payment with a required reason (admin), shown as voided, never deleted                           | Fix cashier mistakes safely        | M    | F-13       | Med  |
| F-27 | Audit history: who created, paid, voided or changed what, and when                                      | Trust and accountability           | M    | F-13       | Low  |

### Could

| ID   | Feature                                                                       | User value                          | Size |
| ---- | ----------------------------------------------------------------------------- | ----------------------------------- | ---- |
| F-28 | Command palette and global search (`Ctrl+K`) for students, invoices and receipts | Speed for cashiers                | M    |
| F-29 | In-app notifications: invoice due soon, overdue, payment received              | Fewer surprises                     | S    |
| F-30 | Cashier end-of-day cash-up: expected against counted amount, by method        | Daily reconciliation                | M    |

### Stretch (later, after the backend)

| ID   | Feature                                           | Size |
| ---- | ------------------------------------------------- | ---- |
| F-31 | Discounts and scholarships                        | M    |
| F-32 | Automatic late fees                               | M    |
| F-33 | Installment plans                                 | L    |
| F-34 | Parent or guardian portal (pay for a child)       | L    |

### Product quality (built into every feature, no extra ID)

Every feature includes:

- loading skeletons
- empty states with a main action
- error messages with retry
- disabled buttons while saving, so nothing is submitted twice
- success toasts
- confirmation dialogs for destructive actions
- a "no permission" page
- filters kept in the URL
- currency and date formatting with `Intl`

## 5. Version 1 selection

Chosen by the product owner on 2026-11-28: **all Must features (F-01–F-21), plus F-22 and F-23.** That is 23 features and about 24 tasks (F-15 is split in two).

**Fit against time.** There is no deadline. The estimate is about 3–4 weeks of part-time work, including review. Build order follows the dependencies: foundation, then sign-in, then student, then cashier, then admin.

### Shared billing rules (used by every feature)

- Money is stored as **integer cents** and shown with `Intl.NumberFormat` in the currency from Settings.
- Invoice **total** = the sum of its line items. **Paid** = the sum of its payments. **Balance** = total − paid.
- Invoice **status**, checked in this order:
  1. `Cancelled` if it was cancelled.
  2. `Paid` if the balance is 0.
  3. `Overdue` if the balance is above 0 and the due date has passed.
  4. `Partially paid` if paid is above 0.
  5. Otherwise `Unpaid`.
- A payment can never be more than the invoice balance. Payments are never edited or deleted in v1.
- Receipt numbers are sequential and unique: `<prefix>-<year>-<6 digits>`, for example `RCT-2026-000123`.
- Dates are shown in the browser's time zone with date-fns.
- These rules are pure functions in `service.ts` files, with Vitest unit tests.

## 6. Stories and acceptance criteria

The prototype rule from ADR-001 applies throughout. "Not allowed" means the page shows a no-permission screen and none of the data. The check runs in the browser only.

### Foundation

**F-05 App shell.** As any user, I want consistent navigation, so that I can find every page quickly.

- The sidebar shows only the links allowed for the signed-in role. It collapses to icons, and below 768 px it becomes a drawer.
- The header shows a breadcrumb, a theme toggle (light, dark or system) and a user menu (profile, sign out).
- A "Demo prototype, fake data only" banner is always visible.
- Opening a route the role may not use shows the no-permission page.
- Everything works by keyboard, with a visible focus outline.

**F-06 Mock data layer.** As the team, we want realistic fake data behind typed functions, so that the screens behave like the real system and the backend can replace the functions later.

- On first load, seed data is created: 1 school, 3 classes, 2 terms, about 120 students, invoices in every status, and payments spread over the last 90 days.
- Data persists in `localStorage` across reloads. "Reset demo data" restores the seed after a confirmation.
- Screens never touch `localStorage` directly. They call only the functions in `src/lib/data/`.
- Writes are validated with Zod. An invalid write returns `{ ok: false, error, fieldErrors }` and changes nothing.
- If the stored data is corrupt or from an older version, the app falls back to a fresh seed and shows a toast.

### Sign-in and account

**F-01 Sign in.** As any user, I want to sign in with email and password, so that I see my role's pages.

- The demo accounts (one student, one cashier, one admin) are listed on the sign-in page.
- After signing in, users go to their dashboard: `/student`, `/cashier` or `/admin`.
- A wrong email or password shows one generic message, "Email or password is incorrect", without saying which was wrong.
- Empty or invalid fields show inline errors linked to the field.
- A deactivated user can't sign in and sees "This account is deactivated".
- A signed-out user who opens any app page is sent to sign-in, then returned to that page afterwards.

**F-02 Sign out.** As any user, I want to sign out, so that the next person can't use my account.

- Sign out clears the session and goes to the sign-in page.
- After signing out, the Back button doesn't show app data.

**F-03 Forgot and reset password.** As any user, I want to reset a forgotten password, so that I can get back in.

- "Forgot password" takes an email address and always shows the same confirmation, whether or not the account exists.
- In the prototype, the reset link is shown on screen, and also in Admin, Users for staff (F-22).
- The reset page needs a new password of at least 8 characters, and a confirmation that matches.
- A link expires after 1 hour and works only once. An expired or used link shows a clear message and a way to ask again.

**F-04 Profile and change password.** As any user, I want to see my profile and change my password.

- The profile shows name, email and role. Students also see their student ID and class.
- Changing the password needs the current password and a valid new one. A wrong current password shows an error.
- A success toast confirms the change.

### Student

**F-07 Student dashboard.** As a student, I want to see what I owe at a glance.

- Cards show the total balance due, the next due date and amount, and the amount paid this term.
- An alert shows when any invoice is overdue, with a link to it.
- It lists the 5 most recent payments, each linked to its receipt.
- A student with no invoices sees an empty state, "No invoices yet".
- It shows **only** the signed-in student's own data.

**F-08 Student invoices.** As a student, I want to see my invoices and their details.

- The list shows invoice number, term, issue date, due date, total, balance and a status badge. It can be filtered by status.
- The detail page shows line items, totals, payments with receipt links, and the balance. A "Pay" button appears when the balance is above 0 and the invoice isn't cancelled.
- Opening another student's invoice by URL shows "not found".

**F-09 Student pays an invoice.** As a student, I want to pay an invoice online, so that I don't need to visit the cashier.

- The amount defaults to the full balance and can be lowered for a partial payment. Zero, negative and over-balance amounts are rejected.
- The payment method is card or mobile money. The fields are fake, and card test values are shown on the page.
- A simulated "processing" step runs before the result.
- A defined test value causes a declined payment. It shows an error, and no payment is recorded.
- On success, the payment is recorded, the invoice status and balance update, and the student goes to the receipt.
- The Pay button is disabled while processing, so the student can't pay twice.

**F-10 Receipts.** As a payer or staff member, I want a receipt as proof of payment.

- The receipt shows the school name, receipt number, date, student, invoice, amount, method, reference, who received it (cashier or "Online"), and the balance left after the payment.
- "Print" opens a print-friendly layout, so the browser can print or save it as PDF.
- Students can open only their own receipts. Staff can open all receipts.

**F-11 Student payment history.** As a student, I want to see everything I have paid.

- The list shows date, receipt number, invoice, method and amount, newest first, each linked to its receipt.
- There is an empty state when the student has made no payments.

### Cashier

**F-12 Find a student.** As a cashier, I want to find a student quickly.

- Search by name or student ID shows results as you type, after 250 ms.
- The student account page shows details, total balance, invoices with their statuses, and payments.
- A search with no match shows "No students found" and a "clear" option.

**F-13 Record a payment.** As a cashier, I want to record a counter payment, so that the student's balance is correct.

- Start from a student's open invoice, then choose the amount, the method (cash, bank deposit or card machine), an optional reference (required for bank deposits) and the payment date (today by default).
- Zero, negative and over-balance amounts are rejected with field errors.
- A confirmation dialog shows the student, invoice, amount and method before saving.
- On save, a receipt number is assigned, the balance updates, a success toast shows, and the receipt opens.
- Cancelled or fully paid invoices can't take a payment.
- The Save button is disabled while saving, so the same payment can't be saved twice.

**F-14 Cashier dashboard.** As a cashier, I want to see today's collections.

- Cards show today's total collected (mine and everyone's), the number of payments today, and today's total by method.
- School key figures are shown read-only: outstanding total and overdue count.
- A table lists my recent payments, linked to their receipts.
- A "Record payment" primary action opens the student search.

### Admin and shared staff pages

**F-15 Admin dashboard** (2 tasks: F-15a figures and charts, F-15b panels). As an admin, I want to see billing performance, so that I can decide on follow-up.

- Key figure cards for the selected term:
  - total billed
  - collected
  - outstanding
  - collection rate (collected ÷ billed)
  - overdue invoice count and amount
- Each card shows the change against the previous term, using an arrow and a word, never color alone.
- A collections trend chart (area) shows the last 30 or 90 days, or the whole term, with a toggle.
- A bar chart shows outstanding amount by class.
- Panels show recent payments and the top overdue invoices, linked to their details.
- The term filter is kept in the URL. Each figure matches a hand-checked total from the seed data, which a unit test checks.

**F-16 Invoices table** (admin and cashier). As staff, I want to find any invoice.

- Columns: number, student, class, term, due date, total, paid, balance and status.
- It can be searched (number or student) and filtered by status, term and class. Columns sort, and it pages 20 rows at a time.
- Filters, sort and page are kept in the URL. A view with no matches shows a "clear filters" option.
- Clicking a row opens the invoice detail page, which uses the same layout as F-08 plus staff actions. Cashier: record payment. Admin: also cancel.

**F-17 Payments table** (admin and cashier). As staff, I want to find any payment.

- Columns: date, receipt number, student, invoice, method, received by, and amount.
- It can be filtered by date range, method and cashier, and searched by receipt number or student. Filters are kept in the URL.
- A footer shows the total for the filtered view. Each row links to its receipt.

**F-18 Students management** (admin). As an admin, I want to keep student records.

- The list can be searched and filtered by class and status (active or inactive).
- Create and edit cover name, email, student ID (unique), class and phone (optional). A duplicate student ID or email gives a field error.
- Deactivating needs a confirmation. A deactivated student can't sign in, and their invoices stay.
- Creating a student also creates their sign-in account, and shows a one-time reset link so they can set a password.

**F-19 Fee structures** (admin). As an admin, I want to define standard fees per class and term.

- A fee structure has a class, a term and one or more items (name and amount above 0).
- There is at most one structure per class and term. A second one gives an error.
- Editing a structure doesn't change invoices that were already generated, and a note says so.

**F-20 Invoice generation** (admin). As an admin, I want to bill a whole class in one step.

- Choose a class, a term and a due date. A preview shows the number of students and invoices, and the total amount.
- Students who already have an invoice for that term are skipped, and the preview lists them.
- After confirming, the invoices are created with sequential numbers (`INV-2026-000123`) and a summary toast shows.
- A single invoice can also be created for one student, with custom line items.
- Cancelling an invoice needs a reason and a confirmation. An invoice with payments can't be cancelled.

**F-21 Settings** (admin). As an admin, I want to configure the school without changing code.

- Fields: school name, currency (from a list), receipt prefix, invoice prefix, and terms (name, start and end dates).
- Fields are validated: prefixes are 2–5 capital letters, and term dates don't overlap.
- "Reset demo data" needs a typed confirmation.

**F-22 Staff user management** (admin). As an admin, I want to manage cashier and admin accounts.

- The list shows name, email, role, status and last sign-in.
- Create a cashier or admin with name, email and role. A one-time reset link is shown, so they can set a password.
- Admins can deactivate and reactivate accounts, after a confirmation, but can't deactivate themselves.
- Admins can generate a new reset link for any user.

**F-23 CSV export.** As staff, I want to export tables for accounting.

- "Export CSV" on the invoices and payments tables exports the **current filtered view**, all pages.
- Amounts are plain decimals, dates are ISO, and the file name includes the date.
- Cells starting with `=`, `+`, `-` or `@` are escaped, to prevent formula injection when the file is opened in a spreadsheet.

## 7. Backlog (not in Version 1)

F-24 Reports, F-25 Student statement, F-26 Void payment, F-27 Audit history, F-28 Command palette, F-29 Notifications, F-30 Cash-up, F-31 Discounts and scholarships, F-32 Late fees, F-33 Installment plans, F-34 Parent portal.

**Backend phase** (next ADR): PostgreSQL, Prisma, real authentication (playbook section 5.6), server-side permission checks, integration and end-to-end tests.
