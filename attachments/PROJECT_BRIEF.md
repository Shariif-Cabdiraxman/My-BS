# Project Brief: Student Billing System

Status: **Approved at Gate 1 on 2026-11-28**
Last updated: 2026-11-28

## 1. Problem

Students need a way to see what they owe and pay their fees. Cashiers need a fast way to accept and record payments. Admins and cashiers need to see each student's invoices, plus summary figures on billing and collections.

How this is handled today: _not yet answered (assumed: spreadsheets or paper receipt books)._

## 2. Users and roles

| Role    | Can do                                                                                                          |
| ------- | --------------------------------------------------------------------------------------------------------------- |
| Student | Sign in, see **only their own** invoices, balance and payment history, pay an invoice, download or print receipts |
| Cashier | Sign in, find a student, see their invoices, record a payment (cash, bank, card machine), issue a receipt, see a collections dashboard |
| Admin   | Everything a cashier can do, plus manage students, users, fee structures and invoices, and see the full billing dashboard and reports |

## 3. Goals and success criteria (proposed)

1. A student can see their balance and every invoice without visiting the office.
2. A cashier can record a payment and produce a receipt in under one minute.
3. Each dashboard figure (billed, collected, outstanding, overdue) matches the invoice and payment data.

## 4. Scope of this phase: frontend prototype

At your request, the first deliverable is a **frontend-only, clickable prototype** in Next.js that covers every screen and flow, from sign-in to the end. See [ADR-001](adr/ADR-001-frontend-first-prototype.md).

- All data is **fake** and lives in the browser. A mock data layer stores it in `localStorage`, so payments and invoices survive a page reload, and there is a "Reset demo data" option.
- Sign-in is **simulated**: there is one demo account per role. It is **not secure** and must never be used with real data.
- The mock data layer sits behind typed functions with the same shape the real backend will have. Phase 2 of the product (Prisma, PostgreSQL, real authentication) then replaces those functions without rewriting the screens.

## 5. Out of scope (proposed)

- A real database, real authentication, and real payment providers. These come in the next phase.
- Full accounting or general ledger, and payroll.
- Multiple schools or campuses.
- A native mobile app (the web app will work on phones).
- SMS and email notifications.

## 6. Constraints and stack

- **Quality profile: Prototype.** Required: Git, TypeScript strict mode, ESLint and Prettier, Zod validation for forms, basic accessibility, fake data only. Recommended: Vitest unit tests for the billing calculations.
- **Stack:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide icons, shadcn/ui charts (Recharts), TanStack Table, React Hook Form with Zod, date-fns, next-themes and Sonner.
- **Not used yet** (planned for the backend phase): PostgreSQL, Prisma, `node:crypto` authentication, server actions that write to a database.
- **Installed tools (checked 2026-11-28):** Node v24.19.0, pnpm 12.15.0, Git 2.55.0, Docker 29.7.2.
- **Working style:** Pair (assumed). The agent writes code in small steps and explains it.
- **Repository:** local Git only for now. The folder is not yet a Git repository; it will be initialised in the first task.

## 7. Assumptions (change any of them at Gate 1)

| #   | Assumption                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Payment works both ways. A student can pay online through a **simulated** checkout with no real gateway, and a cashier records counter payments (cash, bank deposit, card machine). |
| A2  | Admins create fee structures (by class or programme, and term) and generate invoices in bulk. Admins can also create a single invoice. |
| A3  | Partial payments are allowed. An invoice is `Unpaid`, `Partially paid`, `Paid`, `Overdue` or `Cancelled`.                          |
| A4  | There are three roles: Student, Cashier and Admin. No parent or guardian role.                                                     |
| A5  | There is one currency, which is configurable in Settings. The default is USD, formatted with `Intl.NumberFormat`.                  |
| A6  | Admins create accounts. There is no open sign-up.                                                                                  |
| A7  | Each receipt has a unique, sequential number, for example `RCT-2026-000123`.                                                       |
| A8  | Discounts, scholarships, refunds and late fees are left out of v1 and recorded in the backlog.                                     |
| A9  | The interface is in English and responsive, with light and dark mode.                                                              |

## 8. Open questions

1. How are fees handled today, and what hurts most?
2. Is there a deadline?
3. Which currency should be the default?
4. Should parents or guardians have access later?

## 9. Top risks

| Risk                                                                   | Mitigation                                                                                                     |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| The simulated sign-in or `localStorage` data is mistaken for a secure system | Show a "Demo prototype" banner, use fake data only, and record the limitation in ADR-001                 |
| Screens become tied to mock data, which makes the backend phase costly  | All data goes through one typed data-access module (`src/lib/data/`) whose functions match the planned server queries and actions |
| Billing rules (balances, partial payments, overdue status) are wrong   | Keep them in pure functions with unit tests from the start                                                     |
| Scope creep from "all features"                                         | A fixed v1 feature list at Gate 2, with extra ideas going to the backlog                                        |
