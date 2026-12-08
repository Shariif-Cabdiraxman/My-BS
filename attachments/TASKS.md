# Tasks

Status: **Approved at Gate 4 on 2026-11-28**
Last updated: 2026-11-28

Status values: `Todo → In progress → In review → Done`, or `Blocked`. Size: S = a few hours or less, M = about half a day to a day.

Each task is a vertical slice: mock API function + Zod schema + rules with tests + UI + all states. The app keeps working after every task.

## Milestones

| Milestone                | Goal                                                                                                      | Tasks         |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ------------- |
| **M0 Setup**             | Next.js app, theme, tooling and tests run; Git initialised                                                | T-000         |
| **M1 Walking skeleton**  | Sign in as each role, then the app shell with a role-specific sidebar, reading seeded mock data           | T-001 – T-003 |
| **M2 Version 1: accounts and students** | Password flows, then the student journey end to end (see, pay, receipt)                    | T-004 – T-010 |
| **M3 Version 1: cashier** | Find a student, take a payment, staff tables, cashier dashboard                                          | T-011 – T-015 |
| **M4 Version 1: admin**  | Admin dashboard, students, fee structures, invoicing, settings, staff users, CSV                          | T-016 – T-024 |
| **M5 Hardening and prototype release** | End-to-end smoke test, UI checklist pass, README, tag `v0.1.0`                              | T-025         |

## Backlog

| Task  | Title                                                                                       | Milestone | Feature    | Depends on   | Size | Status |
| ----- | ------------------------------------------------------------------------------------------- | --------- | ---------- | ------------ | ---- | ------ |
| T-000 | Project setup: Git, Next.js, TS strict, Tailwind and shadcn with the theme, ESLint and Prettier, Vitest, Playwright, README, CLAUDE.md | M0 | – | – | M | Done |
| T-001 | Mock data foundation: types, versioned `localStorage` store, deterministic seed, `Result`, authz helpers, latency, invoice-status and balance rules with tests, QueryProvider | M1 | F-06 | T-000 | M | Done |
| T-002 | Sign in and sign out: demo accounts, session, route guard with `?next=`, role redirect (replaces the demo role switcher) | M1 | F-01, F-02 | T-001 (after T-006) | M    | Todo   |
| T-003 | App shell: role-based sidebar, header and breadcrumb, theme toggle, user menu, demo banner, mobile drawer, `/forbidden`, placeholder dashboards | M1 | F-05 | T-001 | M | Done |
| T-004 | Forgot and reset password (link shown on screen, expiry, single use)                        | M2        | F-03       | T-002        | S    | Todo   |
| T-005 | Profile and change password                                                                 | M2        | F-04       | T-003        | S    | Todo   |
| T-006 | Student invoices: list with status filter, plus detail page with ownership check            | M2        | F-08       | T-011        | M    | Todo   |
| T-007 | Student dashboard: balance, next due, paid this term, overdue alert, recent payments        | M2        | F-07       | T-006        | M    | Todo   |
| T-008 | Student pays online: simulated checkout, partial amounts, decline path, double-submit guard | M2        | F-09       | T-006        | M    | Todo   |
| T-009 | Receipts: receipt page, print layout, access rules                                          | M2        | F-10       | T-008        | S    | Done   |
| T-010 | Student payment history (`/payments`, student scope)                                       | M2        | F-11       | T-009        | S    | Todo   |
| T-011 | Shared Data Table (search, faceted filters, sort, pagination, URL state) + staff invoices table | M3    | F-16       | T-003        | M    | Done   |
| T-012 | Staff payments table: date range, method and cashier filters, filtered total               | M3        | F-17       | T-011, T-010 | S    | Todo   |
| T-013 | Cashier: student search and student account page                                            | M3        | F-12       | T-011        | M    | Todo   |
| T-014 | Cashier records a payment: sheet, validation, confirmation, receipt                         | M3        | F-13       | T-013, T-009 | M    | Done   |
| T-015 | Cashier dashboard: today's collections, by method, school figures, recent payments          | M3        | F-14       | T-014        | M    | Todo   |
| T-016 | Admin dashboard part A: KPI cards with term-on-term change, trend chart, outstanding-by-class chart, metric tests | M4 | F-15 | T-003 | M | Done |
| T-017 | Admin dashboard part B: recent payments and top overdue panels, term filter in the URL      | M4        | F-15       | T-016        | S    | Done   |
| T-018 | Students management: list, create (with reset link), edit, deactivate                       | M4        | F-18       | T-013        | M    | Todo   |
| T-019 | Fee structures: list, create, edit, unique class and term                                   | M4        | F-19       | T-003        | M    | Todo   |
| T-020 | Bulk invoice generation: choose, preview with skipped list, confirm                         | M4        | F-20       | T-019, T-011 | M    | Done   |
| T-021 | Single invoice creation and invoice cancellation                                            | M4        | F-20       | T-020        | S    | Todo   |
| T-022 | Settings: school, currency, prefixes, terms, reset demo data                                | M4        | F-21       | T-003        | S    | Todo   |
| T-023 | Staff user management: list, create, activate and deactivate, reset link                    | M4        | F-22       | T-018        | M    | Todo   |
| T-024 | CSV export of the filtered invoices and payments tables, with formula-injection escaping    | M4        | F-23       | T-012        | S    | Todo   |
| T-025 | Hardening: Playwright smoke (J1) + axe, UI review checklist on all screens, README, tag `v0.1.0` | M5   | –          | T-001–T-024  | M    | Todo   |

**Coverage check.** Every Version 1 feature (F-01 to F-23) maps to at least one task. ✅

## Riskiest items

| Task  | Why                                                                         | Mitigation                                                                                                 |
| ----- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| T-000 | Very new versions (TanStack Table v9, TS 7, Next 16, Tailwind 4) may not fit together | Follow the current official setup docs. Pin versions that work                                    |
| T-001 | Everything depends on the store, seed and rules                             | Strong unit tests. Keep the data contract from DESIGN.md §6 exactly                                       |
| T-008, T-014 | Money flows: overpayment, double submit, receipt numbering           | Rules in `service.ts`, tested first. Button guard plus idempotency key                                    |
| T-016 | Wrong dashboard figures damage trust                                        | `metrics.test.ts` with hand-checked totals                                                                 |
| T-020 | Bulk writes and skip logic                                                  | Preview and generate share one pure function, with tests for the skip cases                               |

## CHANGE-001 (✅ accepted 2026-11-28): invoices sooner

Build order now: T-000 ✅ → T-001 → T-003 → T-011 → T-006 → T-002 → T-004 onward as listed. The Depends-on column above reflects this.

**Request:** the product owner asked to go to the invoices feature next, after approving the dashboard look.

**Proposed order:** T-000 → **T-001** data foundation → **T-003** app shell, built from the approved preview → **T-011** staff invoices (shared Data Table, invoices list, invoice detail page) → **T-006** student invoices (the same pages, limited to their own invoices) → **T-002** sign-in → the rest unchanged.

**Effect:**

- **T-003** no longer waits for T-002. Until sign-in exists, the shell shows a temporary "View as: Admin / Cashier / Student" demo switcher in the header, about 1 hour of throwaway work. T-002 replaces it.
- **T-011** moves before T-006 and builds the invoice detail page that both staff and students use. T-006 then only adds student scoping, the status filter and the student layout.
- **No change** to scope, data model, security or total size. "Sign-in first" simply moves three tasks later.

**Dependencies after the change:** T-003 ← T-001 · T-011 ← T-003 · T-006 ← T-011 · T-002 ← T-001 (built after T-006).
