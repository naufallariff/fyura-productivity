# Fyura Workspace — Agent Guide

## Project state

Fyura is a personal, modular workspace. The first product scope runs from user/profile preferences through Daily Tracker, Weekly Scheduler, Project Tracker, Job Tracker, and the Dashboard (built last). Finance, personal notes/learning, private room, and Google Workspace are marked “coming soon” and are out of scope. Much of the previous UI was removed from the working tree; inspect existing backend/security code as source material, and do not recreate deleted UI from memory. Preserve unrelated user changes and deletions.

## Current checkpoint - 28 November 2026

Start new sessions here, then read the owning documents below. Re-inspect source for drift; this checkpoint records the last verified state, not a live database or running-server guarantee.

- **Implemented:** backend CRUD/services/RLS baseline; shared foundation, profile/settings and public `/foundation` studio; authenticated Weekly Scheduler and Daily Tracker. Project/Job/Dashboard remain placeholders. Do not rebuild foundation or Weekly.
- **Visual direction:** preserve the approved creative hero and compact companion, full-width balanced desktop, neutral/frost working surfaces, reference-palette background, deliberate dark mode, lime and deep red-pink accents. Deep pink uses white type. FigCraft is rough context only. Logo is a non-letter three-petal flow symbol, not an F monogram; its SVG source is `src/app/icon.svg`.
- **Verified:** previous build and public foundation checks; current typecheck/focused lint, 15 offline tests and one isolated live photo integration test. Owner completed Google login; authenticated Weekly renders 70 entries. Profile save and settings save/reload passed in that real session. Avatar preparation/round preview was checked; real-owner photo save was intentionally not exercised with a synthetic image. Full OAuth round-trip automation remains unverified. Never introduce an auth bypass.
- **Confirmed next order:** owner review of Daily Tracker, then Project Tracker, Job Tracker, Dashboard last. Weekly pocket notes are owner-approved; outstanding historical verification gaps do not reopen that UI batch.
- **Confirmed product decisions:** no date-specific weekly exceptions in this phase; deviations are recorded as actual time blocks. Daily comparison uses unique elapsed time as its primary measure, avoiding double-counted overlaps. Total recorded block duration may be secondary, clearly labeled.
- **Weekly batch:** seven responsive day cards, independent times, optional category, add/edit/delete, weekday filtering and non-blocking overlap warnings (including Sunday-to-Monday crossings). `/foundation` includes reference entries with in-memory edits only. Authorized migration `0003_weekly_schedule_reference.sql` was applied through Drizzle after real login; read-only checks confirmed 70 entries, 10 per weekday. Titles/cells are preserved with no inferred categories. Ten is source data, never a daily UI limit.
- **Profile photos:** migration `0004_profile_photo.sql` was applied through Drizzle. Avatar display is circular. Client prepares a 256px WebP before upload; server validates/re-encodes, removes metadata, and caps stored output at 64 KiB. Original is never uploaded/stored. Binary lives in owner-protected users columns, excluded from profile/layout JSON; private authenticated image endpoint has no-store responses. See backend/frontend handbooks.
- **Latest correction:** no emoji in Weekly titles/cards, no “10 entries” count below weekday headings, no table layout. Migration 0005 was applied to clean seeded titles; API writes normalize emoji away. The owner selected compact hanging pocket notes with vivid colors (not pastel), per-card scrolling, fold/unfold and a centered full-day dialog with smooth motion. This is implemented on both Weekly and the public reference preview.
- **Daily batch:** defaults to today in account timezone; 15-minute drag creation/move/resize opens a confirmation editor, with an always-available Add time block form. API-backed CRUD, four named time metrics, previous-day unique-time comparison, category allocation, mini calendar and history are implemented. Category dropdown always offers Add new, displays at most ten rows before scrolling (less when viewport space is short); category manager supports rename/color/focus/order/archive. No new schema or migration.
- **Local Daily widgets:** Weekly preview follows selected weekday. Checks are scoped by user/timezone/date/item; timer and history remain browser-only. Monday 00:00 reset is checked before access, every second, on focus/storage/visibility and on reopening. Storage failure retains this tab's state with a warning. No timer/checkmark writes to APIs or time metrics.
- **Daily verification:** 12 focused offline tests, typecheck and focused lint passed. Real authenticated reads, fixture-only browser CRUD/drag/resize/double-submit/category tests, failed-save draft retention, local weekly expiry/reopen and light/dark widths 375–1920px passed. FigCraft 9944 was freshly inspected through CLI attach 7979; legacy day modes/completion scores are superseded by current PRD. Direct DB smoke tests did not run: sandbox DNS failed before fixture insertion, then automatic approval review rejected the env-file loader. No real-account activity/category mutations were made. Full OAuth, production build and device performance profiling remain unverified.
- **Next batch:** review Daily with the owner before Project Tracker. Real-owner photo choice and historical Weekly mutation review remain verification gaps, not instructions to change seed data. A stale JWT referring to a missing database account resolves as signed out; database outages remain errors.
- **Latest UI verification:** 11 focused weekly/domain tests, typecheck and focused lint passed. Browser checks covered fold/unfold, independent scrolling, nested preview edit/delete, Escape/focus return, reduced motion, opaque modal/mobile drawer, light/dark widths 375-1920px and authenticated Weekly read. Profile photo/details gap is 16px at 375/768/1440/1920px; personalizing action is white without a border. No new database mutations/migrations in this visual batch.
- **Material rule:** controls float with soft shadows rather than outlined boxes; keyboard focus/error indicators remain visible. Dialogs/popovers/mobile drawer use opaque frosted surfaces so background text cannot show through; navbar retains transparent floating glass. `ui-references/` is local-only, ignored and removed from tracking without deleting local files.
- **Closeout rule:** update owning status docs, commit the intended batch, then refresh Codebase Memory MCP and verify completion. Both UI/backend workflows record this required order. Preserve unrelated uncommitted work and do not push without authorization.
- **Guardrails:** do not read/change `.env.local`; no new database reset or migration rewrite. Keep browser-only timer/checkmarks separate from actual time blocks. Preserve unrelated user changes.

## Read by task

- Product behavior and scope: [docs/product-requirement-document.md](docs/product-requirement-document.md)
- Personal visual preferences: [docs/product-persona.md](docs/product-persona.md)
- Consolidated visual specification: [docs/frontend/DESIGN.md](docs/frontend/DESIGN.md)
- UI batch workflow: [.agents/workflows/ui-refactor-batch.md](.agents/workflows/ui-refactor-batch.md)
- Backend and schema workflow: [.agents/workflows/backend-module.md](.agents/workflows/backend-module.md)
- Backend architecture, API, schema and migration operations: [docs/backend/README.md](docs/backend/README.md)
- Applicable scoped rules: `.agents/rules/`

## Operating contract

1. Establish the exact feature, existing behavior, source of truth, and acceptance conditions before changing code. Inspect the owning implementation and its callers. Separate observed facts, inferred behavior, and unresolved product decisions.
2. First settle the shared data model for all in-scope modules. Then work module by module in small batches: finish that module's backend/API before UI integration. Build Dashboard last, after its source modules and metrics are defined.
3. Use the owner's latest reviews and approved creative compositions as the visual authority. FigCraft is a rough reference for possible modules/content, not a binding design or composition baseline. Inspect relevant supplied images and consult FigCraft when available/useful; do not block routine creative work because its tools are unavailable. Ask only when a missing product/interaction decision changes behavior or durable data.
4. Prefer clear module ownership and Separation of Concerns. Keep feature-specific services together by domain; keep genuinely shared hooks and components in shared locations. Follow the architecture already in the repository unless it demonstrably conflicts with the product or security requirements.
5. Treat schema and public API decisions as durable. The user reports the new Supabase database is empty and the old application data is disposable; verify the active target before destructive actions. Once the new schema is agreed, the user has authorized replacing the old Drizzle migration set with a clean baseline. Preserve the security model deliberately in the new baseline; do not delete/mutate the active database or migration files before the reset/rebuild step is underway.
6. Keep security and performance contracts intact. Read `.agents/rules/architecture-security.md` and consult `.agents/rules/performance.md` only for concerns relevant to the current change. These rules preserve known design intent; verify runtime behavior before claiming it is currently secure or fast.
7. Test the changed behavior and direct dependencies only. Keep the suite focused; avoid rerunning unrelated checks that have already passed. Report only material failures, gaps, or verification evidence.
8. Do not invent repository state, production data, user choices, FigCraft details, or test results. Ask when a missing decision changes persisted data, externally visible behavior, or an important design choice. State low-risk assumptions and proceed.
9. Use web research only when the user has enabled it or requested it. Otherwise use repository evidence and established engineering knowledge; state when a current external fact could not be verified.

## Naming and architecture

- Use the repository's actual framework and conventions. The current source indicates Next.js App Router, TypeScript, PostgreSQL, and Drizzle; verify the owning files before relying on this.
- Use one consistent module name across domain, schema, service, validation, and UI. Avoid ambiguous catch-all folders such as `misc` or `helpers` when the responsibility belongs to a module.
- Keep pure domain decisions independent from database/network/framework code. Keep persistence access behind server-side repositories or the established data-access boundary.
- Prefer straightforward composition over speculative layers, abstractions, or dependencies.

## Skills and reference lenses

- Apply `.agents/skills/clean-code/SKILL.md` when changing or reviewing code.
- Apply `.agents/skills/ui-ux-pro-max/SKILL.md` when designing, building, or reviewing UI; use its local data/scripts as needed.
- Apply the project architecture/security and performance rules for backend boundaries and optimization decisions. Do not reference a skill path that is absent from the working tree.

## Current database facts

Product data constraints: Daily Tracker stores time blocks only, with no activity status. Its agenda widget previews the selected day's Weekly Scheduler entries with functional checkboxes stored only in browser storage and reset weekly. Checkmarks are independent of time blocks. Timer history uses browser storage with weekly reset (Monday 00:00 in the user timezone by default); neither widget writes to the database. Weekly Scheduler has independently timed entries and no fixed daily activity count; its source table does not dictate the UI. Job Tracker uses job_applications for current records and job_application_events for dated timeline events. Checklist checkmarks stay separate per date within the current week; expired browser state is cleared before display on the next visit if the app was closed at the weekly boundary. Never read or modify `.env.local`; the user manages its current values locally.

The old migration chain has been replaced with a fresh 15-table baseline: `drizzle/0000_pink_logan.sql` and `drizzle/0001_security.sql`. Active definitions are in `src/server/db/schema.ts`; old definitions remain commented in `docs/archive/legacy-schema.ts.txt` for reference only. See `docs/backend/README.md` for fields, relationships, security and integration gaps. Both baseline migrations and subsequent appearance migration `drizzle/0002_lame_lady_mastermind.sql` were applied through Drizzle on 2026-11-28. At baseline initialization, Supabase MCP read-only checks confirmed 15 empty tables and owner policies; current contents must not be inferred from that receipt; RLS is enabled on all tables and forced on the 14 feature tables. Backend modules have been rebuilt under `src/server/modules` with strict schemas, explicit repositories and services; HTTP routes live under `src/app/api`. Deferred modules have no callable endpoint. See `docs/backend/README.md` for the active contract. Never inspect `.env.local`; the user manages secrets locally.

## Active source layout

All application source is under `src/`: `app/api` for HTTP adapters, `server/modules/<module>` for schemas/repositories/services, shared backend infrastructure in `server/{auth,config,core,db,http,observability}`, and preserved translations in `shared/i18n`. The alias `@/` resolves to `src/`. Do not recreate the retired root-level features/domain/client/views/models/hooks folder split. Module input schemas are transport-independent; authentication and request-origin checks happen in HTTP handlers, while services require the trusted user ID and set transaction-local RLS identity.

CRUD is available for categories, time blocks, weekly agenda, projects/columns/tasks/task checklists/labels, job applications/events and dashboard widgets. Profile and preferences use current-user endpoints. Deferred functionality is removed from active code; recover historical implementations from Git only as reference. Test the changed modules and dependencies; database smoke checks use isolated temporary users, never a development auth bypass.

## UI foundation

The current visual specification is `docs/frontend/DESIGN.md`. Preserve the owner-approved vivid hero, with lime/yellow-green and red-pink accents. Deep pink surfaces use white foreground with measured contrast. The latest correction requires more neutral working surfaces, restored clear/frosted glass and the reference-palette background, plus a deliberately balanced dark mode. Use one identity without per-color bundles. Every nested surface (input, menu, keycap, note) owns its foreground/background pair; dark text on dark surfaces is forbidden. Use shared Input/Select/Field components with consistent alignment and keyboard behavior. FigCraft is a rough reference, not a binding baseline. The approved creative hero and latest owner review take priority; do not claim a fresh FigCraft inspection when unavailable. Persisted `themeBundle` is legacy compatibility only.

Foundation design references: FigCraft 202/3895 (tokens), 5915/5120 (components), 27873/28006 (shell), 1436 (login), 27844 (profile), 28093 (settings). Desktop is full width with small outer gutters and balanced density; do not constrain the workspace to a centered narrow container. See `docs/frontend/DESIGN.md` for the implementation contract and verification limits.

Public `/foundation` is a component studio without account data or an auth bypass. `/settings`, `/profile` and future module pages require the real account. Appearance values use shared validated schemas; signed-in saves go through the existing authenticated preference API. Local studio previews change only browser appearance. Sensitive data must never be placed in appearance cookies.

## Documentation ownership

Keep the active product PRD and persona at the root of `docs/`. Backend documentation is consolidated in `docs/backend/README.md`; frontend design and implementation records are consolidated in `docs/frontend/DESIGN.md`. Source product notes, weekly seed data and historical schema references live under `docs/archive/`. Update these owning documents instead of adding overlapping guides at the docs root. Archived sources do not override current product decisions.
