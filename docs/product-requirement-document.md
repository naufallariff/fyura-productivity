# Fyura Workspace — Product Requirements

## Release checkpoint — 30 November 2026

All v1 in-scope modules (Foundation, Weekly Scheduler, Daily Tracker, Project Tracker, Job Tracker, Dashboard) are implemented on local branch `refactor/v2-ui-architecture`. Do not deploy the older `main` branch.

- **Verified:** 71 offline unit/contract tests (`vitest run`), `tsc --noEmit`, `eslint .`, `next build` (21 routes), `pnpm db:migrate` (`0000`–`0007` applied), and anonymous `/dashboard` redirect to `/login`.
- **Remaining before Vercel production:** authenticated browser verification across all modules, live two-user RLS/CRUD check, full secret/dependency audit on public GitHub history, and Vercel preview deployment. Do not push without owner authorization.

## 1. Product overview & principles

Fyura is a personal, single-user workspace for productivity, projects, career tracking, and personal settings.

- Keep modules cohesive and independently changeable; separate domain rules, persistence, transport, and presentation.
- Preserve existing auth, origin, rate-limit, and RLS security contracts; never bypass authentication or invent sample/productivity-score metrics.
- Apply Apple-clean hierarchy, vivid coordinated color, frosted glass, native select/search patterns, keyboard accessibility, and reduced-motion safety ([DESIGN.md](frontend/DESIGN.md), [Product persona](product-persona.md)).

## 2. Scope

### In-scope (implemented)

- **User, profile & preferences:** Google OAuth + `ALLOWED_EMAILS` allowlist, 30-day rolling JWT session (`updateAge: 86400`), structured `user_preferences`, and private circular 256px WebP profile photo (≤64 KiB server-reencoded, metadata stripped, excluded from profile JSON).
- **Weekly Scheduler (`/weekly-scheduler`):** Recurring weekday entries (`1`–`7`) with independent local times, midnight crossing (`endDayOffset`), optional category, non-blocking overlap warnings, and 7 dark pocket-note cards with fold/unfold and full-day dialog. No date-specific exceptions.
- **Daily Tracker (`/daily-tracker`):** Persists **time blocks only** (no activity status; ongoing future end allowed; future-only rejected). Primary metric is **unique elapsed time** (`uniqueMinutes`); summed duration and overlap are secondary. Includes 15-min drag create/move/resize, category quick-add/manager, and browser-only weekly-resetting (Monday 00:00 user timezone) agenda checkmarks and focus timer—neither writes to DB or affects time metrics.
- **Project Tracker (`/projects`):** Board/list views, explicit standard (`Backlog` / `In progress` / `Review` / `Done`) or empty creation (never auto-seeded), task checklists, project labels, search/filter/archive, and optimistic drag-and-drop with live KPIs. Completion derives from column `isDone`.
- **Job Tracker (`/jobs`):** Manual application records (`job_applications`), editable vocabulary (`job_statuses`), and dated timeline (`job_application_events`). Relaxed optional form/schema (empty `company`/`role`/`status` default to `"-"`; URL fields accept blank/relaxed text while rejecting dangerous schemes). Confirmation dialog with effective date/time for status changes and performed follow-ups.
- **Dashboard (`/dashboard`):** Default KPI strip + asymmetric 12-column Bento Grid with drag-anywhere move, 8-edge resize, and a right-side Widget Builder Drawer with live mini preview for `tracked-time`, `time-allocation`, `project-progress`, and `job-pipeline` (no auto-seeding on load).

### Out of scope (“coming soon”)

Deferred with no active API or widget: **Personal finance**, **Personal notes / learning / tadabur**, **Private space**, and **Google Workspace (Gmail/Calendar)**.

## 3. Delivery status

| Area             | State                                                                  | Remaining                                      |
| ---------------- | ---------------------------------------------------------------------- | ---------------------------------------------- |
| Backend / schema | 16 tables + RLS/triggers; migrations `0000`–`0007` applied via Drizzle | Live two-user RLS/CRUD & index workload check  |
| Foundation       | `/login`, `/settings`, `/profile`, `/foundation` studio complete       | Real-session OAuth & photo save verification   |
| Weekly / Daily   | Pocket notes & time-block tracker complete                             | Optional authenticated browser re-verification |
| Project / Job    | Optimistic board & relaxed job tracker + `0007` applied                | Authenticated browser write verification       |
| Dashboard        | KPI strip, 12-col bento drag/resize & right builder drawer complete    | Authenticated browser & Vercel preview check   |

## 4. Reference index

- [AGENTS.md](../AGENTS.md) · [Progres](progres.md) · [Product persona](product-persona.md) · [DESIGN.md](frontend/DESIGN.md) · [Backend handbook](backend/README.md) · `src/server/db/schema.ts` · `drizzle/` · `docs/archive/`
