# Greenfield Academy Billing

[![TanStack Start](https://img.shields.io/badge/TanStack%20Start-1.x-06B6D4?logo=react&logoColor=white)](https://tanstack.com/start)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Frontend%20Prototype-orange)](#prototype-notice)

A **browser-only school billing workspace** for administrators, cashiers, and students. It demonstrates end-to-end billing workflows — invoicing, payments, receipts, fee structures, and role-based views — using **seeded demo data** persisted in `localStorage`.

> **No backend. No real payments. No real authentication.** Everything runs in the browser for demonstration and UI prototyping purposes. See [Prototype Notice](#prototype-notice).

---

## Features at a Glance

| Capability | Details |
|---|---|
| **Role-based workspaces** | Separate Admin, Cashier, and Student journeys with role-scoped navigation and permissions |
| **Invoice management** | Create single or bulk invoices, preview generation, filter/search/sort, export CSV, cancel with reason |
| **Payments & receipts** | Record counter/online payments, validate references and balances, printable receipts |
| **Student billing** | Personal dashboard, scoped invoices, payment history, simulated card checkout |
| **Fee structures** | Grade/term fee templates used for bulk invoice generation |
| **Admin controls** | Students, staff, settings, terms, demo reset, and password/reset-link flows (simulated) |
| **Local persistence** | State saved to browser `localStorage` with schema validation and safe seed recovery |
| **UI system** | Tailwind CSS v4 + Radix/shadcn-style components, dark mode, responsive layout |

---

## Demo Accounts

All demo accounts use the password **`demo123`**.

| Role | Email | What you can do |
|---|---|---|
| **Admin** | `admin@demo.school` | Full access: dashboard, invoices, fees, students, staff, settings, exports |
| **Cashier** | `cashier@demo.school` | Look up students, collect payments, issue receipts, view invoices |
| **Student** | `student@demo.school` | View own invoices/balance, pay online (simulated), print receipts |

**Simulated card checkout (student flow):**
- ✅ Success: `4242 4242 4242 4242`
- ❌ Decline: `4000 0000 0000 0002`

> Use the role selector on the sign-in screen to switch journeys. Use **Reset demo** to restore the original seeded data.

---

## Quick Start

### Requirements

- **Node.js 20+** (developed on Node 24)
- **npm** (or a compatible package manager)

### Run locally

```bash
# 1. Clone
git clone https://github.com/Shariif-Cabdiraxman/Billing-system.git
cd Billing-system

# 2. Install
npm install

# 3. Start dev server
npm run dev
```

The dev server runs with Vite (configured for `0.0.0.0:8080` in the project scripts).

---

## Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Production build (Vite) + migration step |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | ESLint |
| `npm run test` | Unit/script tests (Node test runner) |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run format` | Format with Prettier |

---

## Project Structure

```text
.
├── src/
│   ├── routes/                 # TanStack Router routes (app entry/pages)
│   ├── components/             # UI and feature components
│   │   ├── ui/                 # Reusable UI primitives (Radix/shadcn-style)
│   │   ├── auth-ui.tsx         # Demo sign-in / auth screens
│   │   ├── invoice-builder.tsx # Invoice creation/builder UI
│   │   └── ...                 # Dashboard, sidebar, charts, legal center
│   ├── lib/
│   │   └── billing/            # Demo domain logic (state, validation, payments)
│   ├── styles.css              # Tailwind v4 theme tokens and global styles
│   └── router.tsx              # Router setup
├── server/                     # Server-side helpers/middleware
├── scripts/                    # Build/dev/migration/smoke-test scripts
├── public/                     # Static assets
├── migrations/                 # SQL migrations (for DB-capable runtime paths)
├── tests/                      # Automated tests (including e2e)
├── vite.config.ts              # Vite + TanStack Start configuration
└── package.json
```

---

## Tech Stack

- **Framework:** TanStack Start + TanStack Router
- **UI:** React 19, Tailwind CSS v4, Radix UI primitives, Lucide icons, Motion
- **Forms/validation:** React Hook Form, Zod
- **Charts/tables:** Recharts, TanStack Table
- **Tooling:** Vite, TypeScript, ESLint, Prettier, Playwright

---

## Data & Persistence Model

This prototype stores demo state in the browser under a versioned `localStorage` key. The demo store:

- seeds realistic sample students, invoices, payments, fee structures, and users
- validates state with Zod schemas
- recovers safely to a fresh seed if stored data is invalid/corrupted
- enforces business rules in the UI/domain layer (balances, references, cancellation rules, etc.)

This makes it useful for product demos and frontend iteration, but **not** for production data handling.

---

## Prototype Notice

This repository is a **frontend/demo prototype**.

- Authentication is simulated (no real identity provider/session security).
- Data is stored in browser `localStorage` (not durable, not shared, not secure).
- Payments are simulated (no real payment gateway).
- Do **not** enter real student, personal, or payment information.

For production use, you would need server-side authentication/authorization, a real database, audit logging, and a compliant payment integration.

---

## License

Licensed under the **Apache License 2.0**. See [LICENSE](LICENSE).
