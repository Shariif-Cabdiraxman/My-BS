# UI Design: Student Billing System

Status: **Approved at Gate 3 on 2026-11-28**
Last updated: 2026-11-28

## 1. Design brief

| Item     | Decision                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Users    | Students, who mostly use phones and check now and then. Cashiers, at a desktop all day and working fast and repeatedly. Admins, on a desktop and analytical |
| Main jobs | Students: "What do I owe, and how do I pay?" Cashiers: "Find the student, take the money, print the receipt." Admins: "How much is outstanding, and who do I chase?" |
| Devices  | Student screens are **mobile-first**. Cashier and admin screens are **desktop-first** but still work at 360 px                             |
| Tone     | Calm, trustworthy, precise. This is money, so the UI makes no jokes and has no decoration that doesn't carry meaning                       |
| References | **Stripe Dashboard** (payments and receipts clarity), **Linear** (density, keyboard speed), **Vercel** (clean shell and cards)            |

## 2. Information architecture

### Routes and access

| Route                     | Student      | Cashier | Admin | Notes                                    |
| ------------------------- | ------------ | ------- | ----- | ---------------------------------------- |
| `/sign-in`, `/forgot-password`, `/reset-password` | signed out only | ← | ← | Centered card layout              |
| `/dashboard`              | Student view | Cashier view | Admin view | One route; the component depends on the role |
| `/invoices`               | own          | all     | all   | Staff see more columns and filters       |
| `/invoices/[id]`          | own          | ✅      | ✅    | Staff actions: record payment; admin: cancel |
| `/invoices/[id]/pay`      | own          | ❌      | ❌    | Simulated checkout                       |
| `/invoices/new`, `/invoices/generate` | ❌ | ❌   | ✅    |                                          |
| `/payments`               | own history  | all     | all   |                                          |
| `/receipts/[id]`          | own          | ✅      | ✅    | Print layout                             |
| `/students`, `/students/[id]` | ❌       | ✅      | ✅    | The cashier's main lookup                |
| `/students/new`, `/students/[id]/edit` | ❌ | ❌   | ✅    |                                          |
| `/fee-structures/*`       | ❌           | ❌      | ✅    |                                          |
| `/users`, `/settings`     | ❌           | ❌      | ✅    |                                          |
| `/profile`                | ✅           | ✅      | ✅    |                                          |

### Sidebar per role (Lucide icons)

```
STUDENT                   CASHIER                     ADMIN
──────────                ──────────                  ──────────
Overview                  Overview                    Overview
  ▸ Dashboard  (Home)       ▸ Dashboard  (Home)         ▸ Dashboard      (LayoutDashboard)
Billing                   Counter                     Billing
  ▸ My invoices (FileText)  ▸ Students    (Users)       ▸ Invoices       (FileText)
  ▸ Payments  (Receipt)     ▸ Invoices    (FileText)    ▸ Generate invoices (FilePlus2)
                            ▸ Payments    (Receipt)     ▸ Payments       (Receipt)
                                                        ▸ Fee structures (Layers)
                                                      People
                                                        ▸ Students       (GraduationCap)
                                                        ▸ Staff users    (UserCog)
                                                      System
                                                        ▸ Settings       (Settings)
─ user menu (bottom): avatar, name, role · Profile · Theme · Sign out
```

Cashiers also get a **"Record payment"** primary button at the top of the sidebar, which opens the student search.

## 3. User flows

### J1: A student pays an invoice

```mermaid
flowchart TD
  A[Sign in] -->|wrong details| A1[Inline error, stays on sign-in]
  A --> B[Student dashboard: balance and overdue alert]
  B --> C[Invoice detail]
  C -->|balance 0 or cancelled| C1[No Pay button; status badge explains]
  C --> D[Pay page: amount defaults to the balance]
  D -->|amount ≤ 0 or > balance| D1[Field error]
  D --> E[Processing… button disabled]
  E -->|declined test value| E1[Error alert: nothing was charged, try again]
  E --> F[Receipt page + toast]
  F --> G[Print / back to invoices]
```

### J2: A cashier records a counter payment

```mermaid
flowchart TD
  A[Cashier dashboard] --> B[Record payment → student search]
  B -->|no match| B1[Empty state + clear search]
  B --> C[Student account: open invoices]
  C --> D[Record payment sheet: amount, method, reference, date]
  D -->|invalid or over balance| D1[Field errors]
  D -->|bank deposit without a reference| D1
  D --> E[Confirm dialog: student, invoice, amount, method]
  E -->|cancel| D
  E --> F[Saving… disabled] --> G[Receipt opens + toast; balance updated]
```

### J3: An admin bills a class

```mermaid
flowchart TD
  A[Fee structures] -->|none for this class and term| A1[Create fee structure]
  A --> B[Generate invoices: class, term, due date]
  B -->|no fee structure| B1[Error with a link to create one]
  B --> C[Preview: N to create, M skipped with reasons, total]
  C -->|0 to create| C1[Info: nothing to generate]
  C --> D[Confirm] --> E[Toast: N invoices created] --> F[Invoices table, filtered to that class and term]
```

J4 (create a user with a reset link) and J5 (forgot password) follow the same pattern: form, validation, success screen with a copyable one-time link.

## 4. Wireframes (desktop, 1280 px)

### App shell

```
┌──────────────┬───────────────────────────────────────────────────────────────┐
│ ◆ Greenfield │ ☰  Billing / Invoices / INV-2026-000123         🌓   (AV) ▾  │ ← sticky header
│   Billing    ├───────────────────────────────────────────────────────────────┤
│              │ ⚠ Demo prototype: fake data only, not secure.     Reset demo  │ ← banner
│ Overview     ├───────────────────────────────────────────────────────────────┤
│ ▸ Dashboard  │ Page title                                   [Primary action] │
│ Billing      │ One-line description                                          │
│ ▸ Invoices   │                                                               │
│ ...          │ … page content …                                              │
│              │                                                               │
│ (AV) Admin ▾ │                                                               │
└──────────────┴───────────────────────────────────────────────────────────────┘
Mobile (< 768 px): the sidebar becomes a Sheet drawer opened by ☰. The header keeps ☰, the title and the avatar.
```

### Admin dashboard

```
Dashboard                                        [Term 2 ▾]  [Generate invoices]
Billing performance for the selected term
┌────────────┐┌────────────┐┌────────────┐┌────────────┐┌────────────┐
│Total billed││Collected   ││Outstanding ││Collect.rate││Overdue     │
│$482,400    ││$311,250    ││$171,150    ││64.5%       ││37 · $41,200│
│▲ 3.1% more ││▼ 4.0% less ││▲ 12% more  ││▼ 6 pts     ││▲ 9 more    │
└────────────┘└────────────┘└────────────┘└────────────┘└────────────┘
┌──────────────────────────────────────────────┐┌───────────────────────────┐
│Collections over time      [30d|90d|Term]     ││Outstanding by class       │
│ (area chart, $ per day)                      ││ (bar: Gr10 / Gr11 / Gr12) │
│ footer: "$38.2k collected in the last 30 d"  ││ footer: highest = Gr 11   │
└──────────────────────────────────────────────┘└───────────────────────────┘
┌──────────────────────────────┐┌─────────────────────────────────────────────┐
│Recent payments               ││Top overdue invoices                         │
│ RCT-…123  Jane D.  $500  2h  ││ INV-…88  Sam K.  Gr 12  $1,450  21 d late   │
│ … (5 rows)    [View all →]   ││ … (5 rows)              [View all →]        │
└──────────────────────────────┘└─────────────────────────────────────────────┘
```

### Cashier dashboard

```
Good morning, Alex                                          [Record payment]
Today, Fri 28 Nov
┌──────────────┐┌──────────────┐┌──────────────┐┌──────────────┐
│My collections││All cashiers  ││Payments today││Outstanding   │
│$4,350 · 9    ││$7,900 · 17   ││17            ││$171,150 · 37 │
└──────────────┘└──────────────┘└──────────────┘│overdue       │
┌──────────────────────────────┐                └──────────────┘
│Today by method (bar)         │┌──────────────────────────────────────────────┐
│Cash · Bank · Card machine    ││My recent payments (table, receipt links)     │
└──────────────────────────────┘└──────────────────────────────────────────────┘
```

### Student dashboard (mobile, 360 px)

```
┌──────────────────────────┐
│ ☰  Dashboard        (JD) │
│ ⚠ Demo prototype…        │
│ Hi Jane                  │
│┌────────────────────────┐│
││ Balance due            ││
││ $1,250.00              ││
││ [Pay now]              ││
│└────────────────────────┘│
│┌ ⚠ 1 invoice overdue ───┐│
││ INV-…77 · $450 · 12 d  →││
│└────────────────────────┘│
│┌──────────┐┌───────────┐│
││Next due  ││Paid this  ││
││15 Dec    ││term $800  ││
││$800      ││           ││
│└──────────┘└───────────┘│
│ Recent payments          │
│ RCT-…123  $500  2 Nov  → │
│ …                        │
└──────────────────────────┘
```

### Invoice detail (shared; actions vary by role)

```
← Invoices
INV-2026-000123   [Partially paid]                [Pay $450.00] (student)
Jane Doe · STU-0042 · Grade 10 · Term 2           [Record payment] (staff)  [⋯ Cancel] (admin)
Issued 1 Sep 2026 · Due 30 Sep 2026
┌───────────────────────────────────────┐┌──────────────────────┐
│Line items                             ││Summary               │
│Tuition                      $1,000.00 ││Total      $1,250.00  │
│Lab fee                        $150.00 ││Paid         $800.00  │
│Library                        $100.00 ││Balance      $450.00  │
└───────────────────────────────────────┘└──────────────────────┘
┌───────────────────────────────────────────────────────────────┐
│Payments: date · receipt · method · received by · amount       │
└───────────────────────────────────────────────────────────────┘
```

### Pay page (student) and Record payment sheet (staff)

```
Pay INV-2026-000123                         │  Record payment                (Sheet, right side)
Balance $450.00                             │  Jane Doe · INV-…123 · balance $450.00
Amount      [ 450.00 ]                      │  Amount     [ 450.00 ]
Method      (•) Card  ( ) Mobile money      │  Method     [ Cash ▾ ]
Card no.    [4242 4242 4242 4242]           │  Reference  [        ] (required for bank)
Expiry/CVC  [12/30] [123]                   │  Date       [ 28 Nov 2026 ]
ⓘ Test: 4000 0000 0000 0002 is declined     │  [Cancel]           [Record $450.00]
[Pay $450.00]                               │   → confirm dialog → receipt
```

### Receipt (print-friendly A4 or A5; the shell is hidden when printing)

```
GREENFIELD ACADEMY                         RECEIPT RCT-2026-000123
Date 28 Nov 2026, 10:42      Received by  Alex (Cashier) | Online
Student  Jane Doe · STU-0042 · Grade 10
Invoice  INV-2026-000123 · Term 2
Method   Cash · Ref —
AMOUNT PAID                                              $450.00
Balance remaining on invoice                               $0.00
                                    [Print]  [Back]   ← hidden in print
```

### Data table pages (invoices, payments, students, users)

```
Invoices                                              [Export CSV] [New invoice]
[🔍 Search number or student] [Status ▾] [Term ▾] [Class ▾]  ✕ Clear   [Columns ▾]
┌─────────────┬──────────┬───────┬──────┬────────┬────────┬────────┬─────────┬──┐
│Number ↕     │Student ↕ │Class  │Term  │Due ↕   │Total ↕ │Paid    │Balance ↕│  │
│INV-…123     │Jane Doe  │Gr 10  │T2    │30 Sep  │$1,250  │$800    │$450 [Partially paid] ⋯│
└─────────────┴──────────┴───────┴──────┴────────┴────────┴────────┴─────────┴──┘
Showing 1–20 of 240        Payments page: footer "Total of filtered: $X"   ‹ 1 2 3 … ›
Mobile: columns collapse to the key ones (number, student, balance, status); the rest are in the row detail.
```

### Generate invoices (admin)

```
Generate invoices
Step 1  Class [Grade 10 ▾]  Term [Term 2 ▾]  Due date [📅]     [Preview]
Step 2  Preview
        Fee structure: Tuition $1,000 · Lab $150 · Library $100 = $1,250 per student
        40 students · 38 to create · 2 skipped (already invoiced: …)
        Total to bill $47,500.00
        [Back]                                       [Create 38 invoices]
```

Sign-in, forgot and reset password, profile, settings, fee structure form, student form and users all use the standard **centered card form** or **settings form** (label above the field, help text, inline error, primary button bottom-right).

### ✅ Approved reference: dashboard design preview (2026-11-28)

The product owner approved the look of the SPIKE at `/preview/dashboard` (`src/app/preview/`). It is the visual reference for T-003 (app shell) and T-016/T-017 (admin dashboard). The cashier and student dashboards follow the same patterns. It sets these rules for every screen:

- **Shell:**
  - Sidebar uses the `inset` variant, collapses to icons (`Ctrl+B`) and becomes a Sheet drawer below 768 px.
  - The sidebar header shows a school logo tile with "Greenfield Academy / Billing".
  - The user menu (avatar, name, role) sits at the bottom, and the whole sidebar is wrapped in `<nav aria-label="Main">`.
  - The header is sticky, with the trigger, breadcrumb and theme toggle. A warning-tinted demo banner sits below it.
- **Page header:** an H1, one line of context with the "as of" date, a filter (Select), and **one** primary button.
- **Figure cards:**
  - 2 columns on phones (the last card spans both), 5 on `xl`.
  - Each card has a label and a muted icon tile (hidden on phones), and an `xl`/`2xl` value with `tabular-nums`.
  - A change chip shows the arrow, "Up" or "Down", and a % (or "pts" for rates). It is tinted success or destructive **by whether the change is good news**, followed by "vs <previous term>" and a one-line definition.
- **Charts:** in a Card with a title, a description and a footer that explains the trend in one sentence.
  - Area chart with a gradient fill (`--chart-1`).
  - Horizontal bars with value labels (`--chart-3`).
  - Range switches are **toggle buttons with `aria-pressed`**, not tabs.
- **Lists and tables:**
  - The activity list uses an initials avatar, a name, `font-mono` IDs, and the amount with a relative time (exact time in a tooltip).
  - Tables hide secondary columns on phones and always keep **name, status and balance**.
  - Overdue is shown as a destructive badge with "N days".
- **Unbuilt destinations** show an info toast naming the task. This is a preview-only pattern, never used in real screens.
- **Landmarks:** `SidebarInset` is the page's only `<main>`, so pages render a `<div>` container.

## 5. Component map

| Screen area          | shadcn/ui components                                        | Data source (mock API via hook)    | Actions                         |
| -------------------- | ----------------------------------------------------------- | ---------------------------------- | ------------------------------- |
| Sidebar              | Sidebar, Collapsible, Avatar, Dropdown Menu, Tooltip        | `useSession()`                     | Navigate, sign out              |
| Header               | Breadcrumb, Button, Dropdown Menu (theme)                   | route segments                     | Toggle sidebar, toggle theme    |
| Demo banner          | Alert                                                       | –                                  | Reset demo (admin)              |
| Sign-in and auth forms | Card, Form (RHF), Input, Label, Button, Alert             | `auth.*`                           | Submit                          |
| KPI cards            | Card, Badge, Skeleton                                       | `dashboard.*Summary`               | –                               |
| Charts               | Card, Chart (Recharts Area, Bar), Tabs (range toggle)       | `dashboard.adminSummary`           | Change range                    |
| Data tables          | Table, Input, Dropdown Menu, Popover + Command (faceted filter), Badge, Button, Pagination | `invoices.list`, `payments.list`, `students.list`, `users.list` | Search, filter, sort, page, export, row menu |
| Invoice detail       | Card, Badge, Table, Separator, Dropdown Menu                | `invoices.get`                     | Pay, record payment, cancel     |
| Pay form             | Card, RadioGroup, Input, Alert, Button                      | `payments.payOnline`               | Pay                             |
| Record payment       | Sheet, Form, Select, Input, Calendar + Popover, Alert Dialog | `payments.record`                 | Confirm and save                |
| Cancel invoice       | Alert Dialog, Textarea                                      | `invoices.cancel`                  | Cancel with reason              |
| Generate invoices    | Card, Select, Calendar, Table, Alert                        | `invoices.previewGeneration`, `generate` | Preview, create           |
| Settings             | Card, Form, Input, Select, Alert Dialog (reset)             | `settings.*`, `system.resetDemoData` | Save, reset                   |
| One-time link panel  | Alert, Input (read-only), Button (copy)                     | create user, student or reset results | Copy link                    |
| Feedback             | Sonner (toast), Skeleton, Empty state (own `components/dashboard/empty-state`) | –         | –                               |

The exact shadcn blocks (sidebar, dashboard, login) are checked against `ui.shadcn.com/blocks` at T-000.

## 6. Theme

| Token       | Light                                          | Dark                                       |
| ----------- | ---------------------------------------------- | ------------------------------------------ |
| Base        | shadcn **neutral** (zinc) scale; `--background` white, `--card` white with a 1 px border | `--background` near-black zinc-950, `--card` zinc-900 |
| Brand / `--primary` | Deep blue `oklch(0.50 0.16 255)` (trust, finance), white text | Lighter blue `oklch(0.70 0.14 255)`, dark text |
| Semantic    | success = emerald (Paid), warning = amber (Partially paid, Due soon), destructive = red (Overdue, errors), muted = grey (Cancelled) | Checked for contrast, not just inverted |
| Status badges | Always **text plus color**: "Paid", "Overdue". Never color alone | ← |
| Charts      | `--chart-1` blue (collected), `--chart-2` teal, `--chart-3` amber, `--chart-4` violet, `--chart-5` slate | Brighter variants of the same colors |
| Type        | **Geist Sans** (UI) and **Geist Mono** (invoice, receipt and student numbers), loaded with `next/font`. Scale 30 / 20 / 16 / 14 / 12 px; `tabular-nums` on every amount | ← |
| Radius      | `--radius: 0.625rem` (one token)               | ←                                          |
| Spacing     | 4 px grid, cards `p-6` (`p-4` on mobile), gaps `gap-4` and `gap-6` | ←                                 |
| Motion      | 150–200 ms for hover, open and close; none with `prefers-reduced-motion` | ←                            |

## 7. State matrix

These apply to every screen that loads or changes data. Screen-specific notes follow.

| State              | Pattern                                                                                         |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| Loading            | A Skeleton shaped like the final content (cards, rows, chart area). No layout shift              |
| Empty (first use)  | An icon, one sentence and the main action, for example "No fee structures yet" → [Create fee structure] |
| Empty (no results) | "No invoices match these filters" → [Clear filters]                                              |
| Error              | A per-panel error card: "Couldn't load payments." [Retry]. Other panels keep working             |
| Saving             | The button is disabled with a spinner and the label "Saving…", so it can't be submitted twice    |
| Success            | Data updates straight away, with a toast for creates, payments and changes                       |
| No permission      | `/forbidden`: "You don't have access to this page" + [Go to dashboard]. No data is fetched or shown. Other students' records show "Invoice not found" |
| Destructive action | Alert Dialog with consequences spelled out (cancel invoice, deactivate user, reset demo data). Reset needs `RESET` typed in |
| Session expired    | Redirect to sign-in with "Your session expired", then back to the page afterwards                |

**Screen-specific states**

- **Pay:** processing (an inline progress step), declined (an error Alert, and the form stays filled in except the card number), a paid-in-full invoice (redirect to the detail page with an info toast).
- **Generate invoices:** no fee structure, everyone already invoiced, partial skip.
- **Student dashboard:** no invoices, all paid ("You're all paid up ✓"), overdue.
- **Cashier dashboard:** no payments today ("No payments recorded yet today").
- **Storage unavailable:** a global warning banner. Data still works in memory for the session.
