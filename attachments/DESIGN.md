# Technical Design: Student Billing System (frontend prototype)

Status: **Approved at Gate 3 on 2026-11-28**
Last updated: 2026-11-28
Related: [PROJECT_BRIEF](PROJECT_BRIEF.md) · [PRODUCT](PRODUCT.md) · [UI_DESIGN](UI_DESIGN.md) · [ADR-001](adr/ADR-001-frontend-first-prototype.md) · [ADR-002](adr/ADR-002-client-data-with-tanstack-query.md)

## 1. Context and goals

The goal is a clickable, realistic prototype of every Version 1 feature (F-01 to F-23), running entirely in the browser on fake data. It should also define the **data contract** that the real backend (Prisma, PostgreSQL and server-side authentication) will implement later.

**Non-goals for this phase:**

- a server, a database or real authentication
- real payments
- deployment as a production system
- multiple users sharing the same data

## 2. Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["Pages and components<br/>(Client Components)"]
    RQ["TanStack Query<br/>cache, loading and error states"]
    API["Mock API<br/>src/lib/data/*<br/>Zod-validate → authorize → rules → write"]
    SVC["Billing rules<br/>features/*/service.ts<br/>(pure, unit tested)"]
    STORE[("localStorage<br/>billing-demo-db v1")]
  end
  UI --> RQ --> API
  API --> SVC
  API <--> STORE
```

The shell, the layouts and static parts are Server Components. Any component that reads data is a Client Component, because the data lives in `localStorage`, which only exists in the browser.

### Request flow: a cashier records a payment (F-13)

```mermaid
sequenceDiagram
  participant U as RecordPaymentSheet (client)
  participant Q as useMutation (TanStack Query)
  participant A as data/payments.recordPayment
  participant S as payments/service.ts
  participant L as localStorage
  U->>Q: submit (React Hook Form + Zod)
  Q->>A: recordPayment(actor, input)
  A->>A: Zod parse · actor role ∈ {CASHIER, ADMIN}
  A->>S: validatePayment(invoice, payments, amount)
  S-->>A: ok, or { error: "AMOUNT_EXCEEDS_BALANCE" }
  A->>A: next receipt number
  A->>L: write db (one atomic save)
  A-->>Q: { ok: true, data: payment }
  Q->>Q: invalidate ["invoices"], ["payments"], ["dashboard"]
  Q-->>U: toast + navigate to /receipts/:id
```

## 3. Stack (versions checked with `npm view` on 2026-11-28; exact versions are pinned at T-000)

| Layer              | Choice                                     | Latest stable | Why                                                                   |
| ------------------ | ------------------------------------------ | ------------- | --------------------------------------------------------------------- |
| Framework          | Next.js, App Router                        | 16.4.6        | The standard stack. The routes and layouts carry over to the backend phase |
| UI runtime         | React                                      | 19.3.1        | Required by Next.js 16                                                |
| Language           | TypeScript, strict                         | 7.0.2\*       | Types are shared between the mock API and the screens                |
| Styling            | Tailwind CSS                               | 4.3.5         | The standard stack                                                    |
| Components         | shadcn/ui (CLI)                            | 4.23.1        | Accessible components owned as code                                   |
| Icons              | lucide-react                               | 1.83.0        | Default for shadcn/ui                                                 |
| Charts             | shadcn charts (Recharts)                   | 3.11.2        | Themed charts                                                         |
| Tables             | @tanstack/react-table                      | 9.3.1\*       | Data Table pattern                                                    |
| Client data        | @tanstack/react-query                      | 5.108.4       | Loading, error and mutation states, and cache invalidation over the async mock API (ADR-002) |
| Forms              | react-hook-form + @hookform/resolvers + zod | 7.92 / 7.0 / 4.6 | One schema for the form and the mock API                           |
| Dates              | date-fns                                   | 4.4.0         | Formatting and date maths                                             |
| Theme, toasts      | next-themes, sonner                        | 0.4.6 / 2.0.8 | Light and dark mode; feedback                                         |
| Unit tests         | Vitest + Testing Library                   | 5.1.2 / 16.3.3 | Rules, schemas, permissions and metrics                              |
| End-to-end         | Playwright                                 | 1.65.1        | One smoke journey (optional in the Prototype profile)                 |
| Lint and format    | ESLint + Prettier                          | 10.16 / 3.10  | Consistent code                                                       |
| Package manager    | pnpm                                       | 12.15.0 (installed) | Standard                                                        |

\* **To verify at T-000.** TanStack Table moved to v9 while shadcn's Data Table pattern was written for v8. TypeScript 7 is new. If either is incompatible, we pin the version that `create-next-app` and the shadcn docs support (v8, TS 5.x) and record it in the T-000 task file.

## 4. Folder structure and import rules

```
src/
├── app/
│   ├── (auth)/                     # centered layout, signed-out only
│   │   ├── sign-in/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   └── reset-password/page.tsx
│   ├── (app)/                      # app shell: sidebar + header + session guard
│   │   ├── layout.tsx
│   │   ├── dashboard/page.tsx      # renders the Student, Cashier or Admin dashboard by role
│   │   ├── invoices/page.tsx       # student: own; staff: all
│   │   ├── invoices/[id]/page.tsx
│   │   ├── invoices/[id]/pay/page.tsx      # student only
│   │   ├── invoices/new/page.tsx           # admin
│   │   ├── invoices/generate/page.tsx      # admin
│   │   ├── payments/page.tsx       # student: own history; staff: all
│   │   ├── receipts/[id]/page.tsx  # print-friendly
│   │   ├── students/page.tsx  · students/[id]/page.tsx  · students/new · students/[id]/edit
│   │   ├── fee-structures/page.tsx · fee-structures/new · fee-structures/[id]
│   │   ├── users/page.tsx          # admin
│   │   ├── settings/page.tsx       # admin
│   │   ├── profile/page.tsx
│   │   ├── forbidden/page.tsx      # no-permission page
│   │   ├── loading.tsx · error.tsx · not-found.tsx
│   ├── layout.tsx                  # fonts, ThemeProvider, QueryProvider, Toaster
│   ├── page.tsx                    # redirects to /dashboard or /sign-in
│   └── globals.css                 # Tailwind + theme tokens
├── components/
│   ├── ui/                         # shadcn/ui (generated, owned)
│   └── dashboard/                  # app-sidebar, site-header, page-header, kpi-card,
│                                   # chart-card, data-table/*, empty-state, money, status-badge, demo-banner
├── features/
│   ├── auth/        components/ schemas.ts hooks.ts
│   ├── invoices/    components/ schemas.ts service.ts hooks.ts service.test.ts
│   ├── payments/    components/ schemas.ts service.ts hooks.ts service.test.ts
│   ├── students/    components/ schemas.ts hooks.ts
│   ├── fee-structures/ components/ schemas.ts hooks.ts
│   ├── dashboard/   components/ metrics.ts metrics.test.ts hooks.ts
│   ├── users/  · settings/  · receipts/
├── lib/
│   ├── data/                       # MOCK API, the only code that touches storage
│   │   ├── store.ts                # load/save/migrate/reset localStorage, versioned
│   │   ├── seed.ts                 # deterministic fake data (seeded PRNG)
│   │   ├── types.ts                # entity types (mirror the future Prisma models)
│   │   ├── result.ts               # Result<T> = { ok, data } | { ok:false, error, fieldErrors }
│   │   ├── authz.ts                # requireRole, assertOwnsStudent
│   │   ├── latency.ts              # simulated delay (0 in tests)
│   │   ├── auth.ts · invoices.ts · payments.ts · students.ts · fee-structures.ts
│   │   ├── dashboard.ts · users.ts · settings.ts
│   │   └── *.test.ts
│   ├── mock-auth/                  # session in localStorage + useSession(); PROTOTYPE ONLY
│   ├── format.ts                   # money (Intl), dates (date-fns)
│   ├── csv.ts                      # CSV build + formula-injection escaping
│   └── utils.ts                    # cn()
tests/e2e/                          # Playwright smoke test
```

**Import rules**

- `app/` may import from `features/`, `components/` and `lib/`.
- `features/<x>` may import from `lib/` and `components/`, but not from another feature's internals. It uses the other feature's exported `hooks.ts` or `service.ts` instead.
- **Only `lib/data/` reads or writes `localStorage`** for application data. Components call the data functions through TanStack Query hooks in `features/<x>/hooks.ts`.
- `service.ts` and `metrics.ts` are pure, with no React, Next.js or storage imports.
- `lib/mock-auth/` is the only place that creates or clears the session. It is deleted in the backend phase and replaced by `lib/auth/` (playbook section 5.6).

**Backend phase mapping.** `lib/data/<x>.ts` becomes `features/<x>/queries.ts` and `actions.ts` with Prisma. The function names, input schemas and `Result` shape stay the same. `service.ts` is reused unchanged. Data-reading screens move into Server Components where that helps (see Risks, R1).

## 5. Data model (mock; mirrors the future Prisma schema)

```mermaid
erDiagram
  User ||--o| Student : "has profile (role STUDENT)"
  SchoolClass ||--o{ Student : enrols
  SchoolClass ||--o{ FeeStructure : ""
  Term ||--o{ FeeStructure : ""
  FeeStructure ||--|{ FeeItem : contains
  Student ||--o{ Invoice : billed
  Term ||--o{ Invoice : ""
  Invoice ||--|{ InvoiceLine : contains
  Invoice ||--o{ Payment : settles
  User ||--o{ Payment : "receivedBy (null = online)"
  User ||--o{ Session : ""
  User ||--o{ PasswordResetToken : ""
```

| Entity             | Fields                                                                                                                                                         | Rules                                                             |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| User               | id, email (unique, lowercase), name, role `STUDENT \| CASHIER \| ADMIN`, isActive, password\*, lastSignInAt, createdAt, updatedAt                              | Users never set their own role or isActive                        |
| Student            | id, userId (unique), studentNumber (unique, e.g. `STU-0042`), classId, phone?, createdAt, updatedAt                                                             | The active flag lives on User                                     |
| SchoolClass        | id, name (e.g. "Grade 10"), code                                                                                                                               | Seeded; no CRUD in v1                                             |
| Term               | id, name, startDate, endDate                                                                                                                                   | Edited in Settings; date ranges must not overlap                  |
| FeeStructure       | id, classId, termId, items: FeeItem[], timestamps                                                                                                              | Unique (classId, termId)                                          |
| FeeItem            | id, name, amountCents (> 0)                                                                                                                                     |                                                                   |
| Invoice            | id, number (unique `INV-YYYY-NNNNNN`), studentId, termId, issueDate, dueDate, lines: InvoiceLine[], cancelledAt?, cancelReason?, createdById, timestamps        | **Status is calculated, never stored** (only `cancelledAt` is kept). Unique (studentId, termId) for generated invoices |
| InvoiceLine        | id, description, amountCents (> 0)                                                                                                                              | An invoice has at least 1 line                                    |
| Payment            | id, receiptNumber (unique `RCT-YYYY-NNNNNN`), invoiceId, studentId, amountCents (> 0), method `CARD \| MOBILE_MONEY \| CASH \| BANK_DEPOSIT \| CARD_MACHINE`, channel `ONLINE \| COUNTER`, reference?, paidAt, receivedById?, createdAt | Never edited or deleted. The sum of payments on an invoice is never above its total |
| Session            | token, userId, createdAt, expiresAt (8 h)                                                                                                                       | Prototype only                                                    |
| PasswordResetToken | token, userId, expiresAt (1 h), usedAt?                                                                                                                         | Single use                                                        |
| Settings           | schoolName, currency (ISO 4217), receiptPrefix, invoicePrefix, counters {receipt, invoice}                                                                      | Prefixes are 2–5 capital letters                                  |

\* **Prototype-only deviation.** Demo passwords are kept as plain text in the fake database, because the mock sign-in is a simulation and not a security mechanism (ADR-001). A fast hash such as SHA-256 would give a false sense of security. The real `scrypt` implementation arrives with the backend.

All times are ISO-8601 UTC strings, and money is integer cents. The database blob carries a `schemaVersion`, and a version mismatch means the data is reseeded.

**Seed plan** (`seed.ts` uses a seeded PRNG, so the output is identical every time for a given reference date):

- **School:** "Greenfield Academy", USD, prefixes `RCT` and `INV`.
- **Classes:** Grade 10, 11 and 12. **Terms:** Term 1 (already finished) and Term 2 (current, relative to the reference date).
- **Fee structures:** one per class and term, each with 3–4 items (tuition, lab, library, sports).
- **Users:**
  - 120 students, 40 per class, 3 of them inactive
  - 1 admin `admin@demo.school`
  - 2 cashiers `cashier@demo.school` and `cashier2@demo.school`
  - demo student `student@demo.school`
  - All demo passwords are shown on the sign-in page.
- **Invoices:** one per student per term. In Term 1, about 85% are paid, 10% partially paid and 5% overdue. In Term 2 there's a mix of every status, including 2 cancelled invoices.
- **Payments:** about 250, spread over the last 120 days, split across methods and both cashiers, including online payments.
- **Demo student:** has 1 paid, 1 partially paid and 1 overdue invoice, so every student screen has something to show.

## 6. Mock API contract (`src/lib/data/`)

Every function:

- is `async` and has a simulated latency of 250 ms (0 in tests)
- receives `actor` (the session user) and **checks role and ownership itself**, denying by default
- validates its input with Zod
- returns `Result<T>`
- never throws to the UI

The errors are: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION` (with fieldErrors), `CONFLICT`, `PAYMENT_DECLINED` and `STORAGE`.

| Function                                       | Input (Zod)                                                      | Output                                    | Who                                           |
| ---------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------- | --------------------------------------------- |
| `auth.signIn`                                  | `{ email, password }`                                            | `{ user, session }`                       | anyone; inactive → `FORBIDDEN`                |
| `auth.signOut`                                 | –                                                                | `void`                                    | signed in                                     |
| `auth.requestPasswordReset`                    | `{ email }`                                                      | `{ resetUrl? }` (always ok)               | anyone                                        |
| `auth.resetPassword`                           | `{ token, password, confirm }`                                   | `void`; expired or used → `VALIDATION`    | anyone with a token                           |
| `auth.changePassword`                          | `{ current, next, confirm }`                                     | `void`                                    | signed in (self)                              |
| `invoices.list`                                | `{ q?, status?, termId?, classId?, sort?, page, pageSize ≤ 100 }` | `{ rows, total }`                        | student: own only; cashier, admin: all        |
| `invoices.get`                                 | `{ id }`                                                         | invoice + lines + payments + derived      | student: own, otherwise `NOT_FOUND`; staff    |
| `invoices.create`                              | `{ studentId, termId, dueDate, lines[] }`                        | invoice                                   | admin                                         |
| `invoices.previewGeneration`                   | `{ classId, termId, dueDate }`                                   | `{ toCreate[], skipped[], totalCents }`   | admin                                         |
| `invoices.generate`                            | same                                                             | `{ created: n, skipped: n }`              | admin                                         |
| `invoices.cancel`                              | `{ id, reason (min 5) }`                                         | invoice; has payments → `CONFLICT`        | admin                                         |
| `payments.list`                                | `{ q?, method?, receivedById?, from?, to?, page, pageSize }`     | `{ rows, total, sumCents }`               | student: own; staff: all                      |
| `payments.payOnline`                           | `{ invoiceId, amountCents, method, cardNumber? / phone? }`       | payment; test decline value → `PAYMENT_DECLINED` | student: own invoice                   |
| `payments.record`                              | `{ invoiceId, amountCents, method, reference?, paidAt }`         | payment                                   | cashier, admin                                |
| `payments.getReceipt`                          | `{ id }`                                                         | receipt view model                        | student: own; staff                           |
| `students.search` / `list`                     | `{ q?, classId?, active?, page }`                                | `{ rows, total }`                         | cashier, admin                                |
| `students.get`                                 | `{ id }`                                                         | student + balance + invoices + payments   | cashier, admin                                |
| `students.create` / `update` / `setActive`     | student schema                                                   | student (+ `resetUrl` on create)          | admin; duplicate → field error                |
| `feeStructures.list` / `get` / `create` / `update` | fee structure schema                                         | fee structure                             | admin; duplicate class+term → `CONFLICT`      |
| `dashboard.studentSummary`                     | –                                                                | see section 7                             | student (self)                                |
| `dashboard.cashierSummary`                     | `{ date }`                                                       | see section 7                             | cashier, admin                                |
| `dashboard.adminSummary`                       | `{ termId, trendRange }`                                         | see section 7                             | admin                                         |
| `users.list` / `create` / `setActive` / `createResetLink` | staff user schema                                     | user (+ `resetUrl`)                       | admin; deactivating yourself → `FORBIDDEN`    |
| `settings.get` / `update`                      | settings schema                                                  | settings                                  | get: everyone signed in; update: admin        |
| `system.resetDemoData`                         | `{ confirm: "RESET" }`                                           | `void`                                    | admin                                         |

**Duplicate protection.** The mock pays or records only once per submit: the button is disabled while pending, and each mutation carries an idempotency key. The receipt and invoice counters are read and incremented in the same save.

## 7. Dashboard metrics

All figures are calculated in pure functions in `features/dashboard/metrics.ts` from the store snapshot. In the backend phase they move to SQL. The time zone is the browser's. Data refreshes on mutation through query invalidation, and also when the window regains focus.

| Figure                     | Formula                                                                                   | Period                                  |
| -------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------- |
| Total billed               | Σ invoice totals, excluding cancelled                                                     | Selected term                           |
| Collected                  | Σ payment amounts on those invoices                                                       | Selected term                           |
| Outstanding                | billed − collected                                                                        | Selected term                           |
| Collection rate            | collected ÷ billed (0 when billed is 0), shown as a %                                     | Selected term                           |
| Overdue                    | count and Σ balance of invoices with status Overdue                                       | Selected term, as of today              |
| Change badges              | (this term − previous term) ÷ previous term                                               | Term against term                       |
| Collections trend          | Σ payments grouped by local day of `paidAt`, with zero-filled days                        | Last 30 or 90 days, or the term         |
| Outstanding by class       | Σ balance grouped by the student's class                                                  | Selected term                           |
| Cashier: today             | Σ and count of payments with `paidAt` on the local day, for me and for everyone; Σ by method | Today                                |
| Student: balance due       | Σ balance of own non-cancelled invoices                                                   | All terms                               |
| Student: next due          | the earliest dueDate ≥ today with balance > 0                                             | –                                       |
| Student: paid this term    | Σ own payments on current-term invoices                                                   | Current term                            |

**Accuracy.** `metrics.test.ts` checks every figure against totals worked out by hand from a small fixed fixture, plus a snapshot of the seed with a fixed reference date.

## 8. Security (prototype)

Authentication is simulated. The session token is a random value from `crypto.getRandomValues`, kept in `localStorage` with an 8-hour expiry. The roles and permissions matrix are in [PRODUCT.md §3](PRODUCT.md), and they are enforced **in the mock API** (not only by hiding UI), so the authorization logic and its tests carry over to the server.

| Asset or action        | Threat                                           | Mitigation in the prototype                                                    | Tested by                         |
| ---------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------ | --------------------------------- |
| Student invoices       | A student opens another student's invoice by URL | `invoices.get` checks ownership and returns `NOT_FOUND`                        | Unit test in `invoices.test.ts`   |
| Staff-only pages       | A student opens `/students` or `/settings`       | Route guard, plus a role check in every data function                          | Unit tests per function, e2e smoke |
| Payments               | Overpayment or double submit                     | `service.validatePayment`, button disabled while pending, idempotency key      | Unit tests                        |
| Sign-in                | Account enumeration                              | One generic error message; forgot-password always gives the same reply         | Unit test                         |
| CSV export             | Formula injection in a spreadsheet               | Cells starting with `= + - @` (and tab or CR) are escaped                      | Unit test in `csv.test.ts`        |
| User content           | XSS through names or references                  | React escaping; no `dangerouslySetInnerHTML`                                   | Code review                       |
| **Whole prototype**    | **Anyone can edit `localStorage` and become admin** | **Accepted for the prototype (ADR-001).** Banner, fake data only, never deployed as real | –                         |

## 9. Rendering and caching

- `app/layout.tsx` and the (auth) and (app) layouts are Server Components. Pages are thin Server Components that render one client "screen" component.
- Data is client-side through TanStack Query: `staleTime` 30 s, invalidation by query-key prefix after mutations, retry 0 for mutations and 1 for reads.
- The route guard in `(app)/layout.tsx`, through `useSession()`, shows the shell skeleton until the session is read. With no session it redirects to `/sign-in?next=<path>`, and a role mismatch goes to `/forbidden`.
- `proxy.ts` is **not used**. It runs on the server and can't see `localStorage`. It comes with real cookies in the backend phase.

## 10. Failure handling

- Every data function returns a typed `Result`. Hooks map errors to a toast, field errors or panel errors.
- There's an `error.tsx` per route segment, and each dashboard panel has its own error state with a "Retry" button.
- Corrupt or old storage is reseeded, with a toast. If `localStorage` is unavailable (for example in private mode with storage blocked), the app falls back to in-memory data and shows a warning banner.
- No `console.log` of passwords or tokens.

## 11. Non-functional targets

| Target                               | Check                                                       |
| ------------------------------------ | ----------------------------------------------------------- |
| Responsive at 360, 768, 1280 and 1536 px | Manual check in each task's walkthrough                 |
| Keyboard and screen-reader basics, WCAG 2.2 AA aim | Manual check; axe in the Playwright smoke test |
| Light and dark mode                  | Manual check per screen                                     |
| A 120-student and 250-payment dataset feels instant | Simulated latency only; tables page 20 rows at a time |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` pass | Run in every task                   |

## 12. Test strategy

| Level        | Tool                     | What                                                                                      | Command         |
| ------------ | ------------------------ | ----------------------------------------------------------------------------------------- | --------------- |
| Unit         | Vitest                   | Billing rules, metrics, Zod schemas, mock API permissions and errors, CSV escaping, formatting | `pnpm test` |
| Component    | Vitest + Testing Library | Sign-in form validation, payment form validation                                          | `pnpm test`     |
| End-to-end   | Playwright + axe         | One smoke test: a student signs in, opens an invoice, pays, and sees the receipt          | `pnpm test:e2e` |

## 13. Delivery

- Local only, run with `pnpm dev`. Git is local, with one branch per task and merges into `main` after your approval.
- There are no environment variables and no secrets, so `.env.example` documents "none yet".
- No CI in this phase. It's optional in the Prototype profile, and it's set up with the backend phase.

## 14. Risks and unknowns

| ID  | Risk                                                                                       | Impact | Plan                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------- |
| R1  | Data screens are Client Components, while the backend phase prefers Server Components for reads | Med | The data contract and `service.ts` carry over unchanged. Expect about 1–2 days of rework to move reads into Server Components |
| R2  | TanStack Table v9 or TypeScript 7 don't match the shadcn Data Table or Next.js              | Low    | Check at T-000 and pin supported versions                                                                                   |
| R3  | The mock gets so rich that it becomes a second backend to maintain                         | Med    | Keep mock functions thin: validate, authorize, call `service.ts`, save                                                       |
| R4  | `localStorage` size (about 5 MB)                                                           | Low    | The seed is about 300 KB                                                                                                     |
| R5  | Hydration mismatch, because the server can't read `localStorage`                           | Low    | Data components render skeletons on the server and on the first client render                                                |

## 15. Feature map

| Feature   | Covered by                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------ |
| F-01–F-04 | `lib/data/auth.ts`, `lib/mock-auth/`, `(auth)` routes, `/profile`                               |
| F-05      | `(app)/layout.tsx`, `components/dashboard/app-sidebar`, `site-header`, `demo-banner`             |
| F-06      | `lib/data/store.ts`, `seed.ts`, `types.ts`, `result.ts`, `authz.ts`                              |
| F-07, F-14, F-15 | `/dashboard` + `features/dashboard`, metrics in section 7                                 |
| F-08, F-16 | `/invoices`, `/invoices/[id]`, scoped by role                                                    |
| F-09      | `/invoices/[id]/pay`, `payments.payOnline`                                                       |
| F-10      | `/receipts/[id]`, print CSS                                                                      |
| F-11, F-17 | `/payments`, scoped by role                                                                     |
| F-12, F-13 | `/students`, `/students/[id]`, RecordPaymentSheet, `payments.record`                            |
| F-18      | `/students/new`, `/students/[id]/edit`                                                           |
| F-19      | `/fee-structures/*`                                                                              |
| F-20      | `/invoices/generate`, `/invoices/new`, cancel dialog                                             |
| F-21      | `/settings`                                                                                      |
| F-22      | `/users`                                                                                         |
| F-23      | `lib/csv.ts` + export buttons on `/invoices` and `/payments`                                     |
