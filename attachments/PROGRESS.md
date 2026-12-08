# Progress

- **Phase:** 4, Task workflow
- **Gate:** BATCH-01 walkthrough with the product owner (batch mode)
- **Current task:** none. BATCH-01 is complete, merged into `main` and pushed to GitHub (T-003, T-011, T-014+T-009, T-016+T-017, T-020)
- **Next step:** The product owner tests BATCH-01 and picks the next work (suggested: T-002 sign-in, then T-008 student online payment).

## Gates

- ✅ Gate 1, Project brief: approved 2026-11-28 (assumptions A1–A9 accepted)
- ✅ Gate 2, Product scope: approved 2026-11-28. Version 1 = all Must (F-01–F-21) + F-22, F-23
- ✅ Gate 3, Technical and UI design: approved 2026-11-28
- ✅ Gate 4, Backlog: approved 2026-11-28 (26 tasks, M0–M5)
- ✅ Gate 5, T-000 plan: approved 2026-11-28
- ✅ Gate 6, T-000 commit: approved 2026-11-28 (local commit on `main`, no remote)
- ✅ CHANGE-001, invoices sooner: accepted 2026-11-28 (TASKS.md)
- ✅ Gate 5, T-001 plan: approved 2026-11-28
- ✅ Gates 6–7, T-001: committed and merged into `main` 2026-11-28 (01e228d)
- ✅ BATCH-01 approved 2026-11-28 in **batch mode**: one plan approval, the agent merges each task when all checks pass, one walkthrough at the end

## Decisions so far

- 2026-11-28: **Frontend-only Next.js prototype** with mock data and a simulated sign-in ([ADR-001](adr/ADR-001-frontend-first-prototype.md), accepted).
- 2026-11-28: Quality profile is **Prototype**.
- 2026-11-28: Build the features one by one, from sign-in to the end.
- 2026-11-28: Client data through TanStack Query over an async mock API ([ADR-002](adr/ADR-002-client-data-with-tanstack-query.md), accepted).

## Discovery answers

- Idea: Students pay fees and see their own invoices. Cashiers accept payments. Admins and cashiers view student invoices and summary dashboards.
- Round 1, questions 2–7 and 9: not answered. The defaults are recorded as assumptions in the brief and were accepted at Gate 1.

## SPIKE: dashboard design preview (2026-11-28, uncommitted)

- **Question:** what should the professional admin dashboard and app shell look like before we build them for real?
- **Built:** `src/app/preview/` (layout, `dashboard/page.tsx`, `_components/`, `_data.ts`, `_format.ts`) with static fake data.
  - Shell: collapsible sidebar, header, demo banner.
  - Five figure cards with term-on-term change.
  - Collections trend (30 or 90 days) and outstanding-by-class charts.
  - Recent payments, payment methods and overdue table.
  - Term switch.
- **Checks:** lint, typecheck, format, unit, build and e2e pass. axe finds 0 violations (light and dark, 1280 px and 375 px).
- ✅ **Look approved** by the product owner on 2026-11-28 and recorded in UI_DESIGN §4.
- **Kept on branch `spike/dashboard-preview`** (not on `main`). T-003 (shell) and T-016/T-017 (admin dashboard) rebuild it on the mock data layer and delete `src/app/preview/`.

## Repository

- 2026-11-28: The product owner added the remote `origin` = https://github.com/sidiik/billing-system.git and pushed (`origin/main` = 5240bb9).
- 2026-11-28: With the product owner's approval, pushed BATCH-01 (T-011, T-014/T-009, T-016/T-017, T-020) to `origin/main` (77b6564). The agent pushes only with explicit approval.

## Open risks

- The simulated sign-in and local data could be mistaken for a secure system (ADR-001).
- The deadline is unknown.
- R1–R5 in DESIGN.md §14 (main one: about 1–2 days of rework to move reads into Server Components in the backend phase).
