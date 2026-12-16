# Backend - Architecture, API, Data, and Operations

Local AI clients: [Productivity MCP](../mcp.md) documents the stdio adapter, authenticated API reuse, supported operations and verification limits. No remote endpoint or extra database identity is introduced.

For client configuration, private credentials, approval rules and troubleshooting, use the [AI agents user guide](../agents-guide.md). The local MCP/Settings checkpoint passed 140 offline tests, typecheck, lint (three existing warnings) and an isolated production build; real two-account PostgreSQL/NextAuth E2E remains unverified.

## Current checkpoint — 13 December 2026

- Job Tracker supports owner-scoped two-way Sheets reconciliation through `GET/PATCH/POST /api/v1/job-tracker/sheets`. Dedicated `jobSheets` Google consent grants write access; the existing Finance `sheets` feature remains read-only. Only the three configured Job sheet IDs are data targets. Baselines, cooldown and leases use forced-RLS `job_sheet_sync`. See [contract, operation and limits](../job-sheets-and-adaptive-tables.md).

- The schema defines 24 application tables. The official runner applied append-only `0013_job_sheet_sync` and the authenticated runtime sync-status read returns 200. The earlier read-only metadata receipt covered 13 ledger entries through `0012`; it is not being relabelled as a fresh post-0013 metadata audit.
- Dashboard combines owner-scoped module reads with browser-local routine checks. Saving presets, editing widgets, and syncing modules are explicit operations.
- CI passed lint, TypeScript, 123 offline tests, and the production build. Fresh cross-owner CRUD/RLS and OAuth checks against the intended preview remain open.

### Historical readiness review — 29 November 2026

- Supabase read-only metadata on the connected project showed RLS enabled on all 16 public application tables and forced on the 15 feature tables; `users` retains its documented bootstrap exception. `app_runtime` was not superuser, BYPASSRLS, CREATEROLE or CREATEDB. This is metadata, not a live cross-owner test or proof that the deployment uses this project/role.
- Supabase security advisors flagged EXECUTE grants on the public event-trigger function `public.rls_auto_enable()`. Migration `0007` revokes those grants from PUBLIC, `anon`, and `authenticated` when the function exists.
- Performance advisor reported nine foreign keys without covering indexes and one unused index. Inspect actual column order, existing indexes and representative plans before adding or dropping indexes; no performance claim or schema change is made from the advisor alone.
- Full Google OAuth on the deployed domain, runtime connection/role, isolated two-user CRUD/RLS and rollback, backup restoration, session revocation behavior, monitoring and production performance remain unverified. Never read or change `.env.local`; the previously rejected DB-smoke env loader is not authorized by this checkpoint.

Single backend handbook for Fyura. Product behavior belongs to the [PRD](../product-requirement-document.md); frontend design belongs to [DESIGN.md](../frontend/DESIGN.md). This document consolidates the former architecture, API, schema and database-reset guides. Runtime source and applied migrations remain the implementation evidence.

## Contents

- [Architecture and ownership](#architecture-and-ownership)
- [HTTP API contract](#http-api-contract)
- [Database contract](#database-contract)
- [Migration operations and verification](#migration-operations-and-verification)

## Architecture and ownership

All application source is under `src/`. Next.js and tool configuration stay at the repository root. This is still a Next.js fullstack application; no second framework or dependency-injection container has been introduced.

```text
src/
  app/                 Pages, layouts, HTTP routes and NextAuth entry point
  client/              Browser HTTP client and appearance orchestration
  components/          Shared controls, shell and feature-owned views
  styles/              Tokens, surfaces, shell, controls and responsive rules
  server/
    auth/             Google/NextAuth, allowlist
    config/           Validated runtime configuration
    core/             Domain errors, validation, CRUD transaction mechanics, rate limits
    db/               Connection, Drizzle schema, user identity context/bootstrap
    http/             Session/origin checks, body limits, resource routing, safe responses
    modules/
      categories/
      user/
      daily-tracker/
      weekly-scheduler/
      project-tracker/
      job-tracker/
      dashboard/
      finance/
      google/
      notes/
      private-room/
    observability/    Safe structured logging and redaction
  shared/appearance/  Appearance types, defaults and strict validation
  shared/i18n/        Preserved message catalogs and locale helpers
  types/              NextAuth type augmentation
  proxy.ts            Request ID, CSP nonce and security headers
tests/backend/        Focused rules and real-database CRUD/security smoke checks
drizzle/              Append-only applied migration history
```

### Dependency direction

Routes authenticate and handle HTTP, then call module services. Services validate inputs and own user-scoped transaction boundaries. Repositories contain explicit typed Drizzle queries; they receive the transaction and user ID instead of opening their own connections. Pure rules/metrics operate on supplied values. Module code does not import Next.js request objects or read session cookies.

Common CRUD transaction mechanics are shared because validation, missing-record errors, cursor pagination, row locking and ownership work the same way across these resources. SQL stays in each module's repository. Profile/preferences, task labels, aggregate metrics and job timeline writes have explicit operations where their behavior differs.

### Data and security boundaries

- Runtime uses `DATABASE_URL` as `app_runtime` through the transaction pooler, with prepared statements disabled. `withUser()` verifies this restricted role once per process, then sets transaction-local `app.user_id`. Identity is sourced from the verified session, never request JSON or an arbitrary header.
- All repositories explicitly filter by owner; database RLS is also active. Composite foreign keys reject references to another owner's categories or project records.
- Mutation endpoints require an exact `Origin` match with `APP_URL`. Reads/writes require a signed-in, still-allowlisted user. All resource responses use `Cache-Control: no-store`.
- Input schemas reject unknown fields, forbid owner/ID/timestamp assignment, validate UUIDs/dates/HTTPS URLs, limit text lengths and reject empty patches. JSON bodies are capped at 64 KiB. Query parameters cannot repeat. Fixed-window rate limits (60 writes or 300 reads per minute/user) use optional Upstash Redis REST pipeline (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) failing closed with `503 SERVICE_UNAVAILABLE` if unreachable; without Redis, `read` uses in-memory fixed-window buckets and `write` uses DB `rate_limits` in `production` (in-memory in dev/test). Account reads (`getAccount`) use a 60s per-process TTL cache invalidated immediately on profile/preference/photo writes. `vercel.json` pins serverless functions to `sin1`.
- Unexpected errors expose no SQL, credentials or user input. Logs contain error names only. SQL constraint failures become stable validation/conflict codes.
- Text fields are plain text; there is no rich-text HTML API in this backend slice. Future HTML must use the existing server-side sanitization policy before introducing an HTML rendering/storage contract.
- `job_applications` status changes lock the current row and append a `STATUS_CHANGED` event in the same transaction. Record creation adds an explicit creation note, not an invented historical submission. User-created timeline entries can be submission, follow-up or note events; direct status-change events must go through application updates. Event edits can correct notes and occurredAt; they do not replay current status or schedule.
- Project column membership is task status; `isDone` on a column classifies project completion. Category deletion is restricted while referenced. Project and application deletions cascade to their child records.
- User records are created through the existing verified-login bootstrap. Runtime can read/update its own profile and upsert preferences; account creation/deletion is not exposed as an arbitrary public CRUD resource. Runtime has no direct DELETE privilege on users.

### Activity rules

Only entered time blocks represent actual activity. They have start/end timestamps and no status or agenda link. Future-only blocks are rejected; ongoing blocks can have a future entered end. Reports clip ongoing intervals at now, return both summed recorded minutes and unique elapsed minutes, and disclose overlap. Focus minutes derive from time blocks in focus-marked categories; timer history and agenda checkmarks never affect these metrics.

Night Sleep is classified by explicit normalized activity or category name. The summary separates its sessions and union duration from activity, focus, overlap, and allocation. Rest and naps stay in activity unless explicitly tagged Night Sleep. Sleep interval completeness and subjective sleep quality are distinct.

Weekly agenda entries have independent local time ranges. Daily Tracker shows the selected weekday. Browser-only checkmarks feed the Dashboard routine and habit reports and expire weekly along with timer history. These browser records have no persistence API.

### Connected and private modules

- Finance reads synced ledger snapshots and holdings. Sheets uses read-only OAuth scope. Gmail and Calendar use separately enabled OAuth scopes with encrypted stored tokens. Connection setup uses its own callback at `/api/v1/google/callback`.
- Notes persists Markdown and categories with owner isolation. Private Room requires an authenticated session and a separate unlock check for entry reads and writes.
- Historical schema and product references live in [the archive](../archive/).

### Focused checks

`pnpm.cmd test` runs offline rules and skips the opt-in database suite. `pnpm.cmd test:db` runs runtime service/API checks against the configured Supabase database using temporary fixture users, then deletes only those users and their cascading fixture data with the migration connection. Never run broad cleanup SQL. No secrets need to be displayed or copied into chat.

The HTTP database smoke tests mock session resolution to exercise protected handlers with temporary users. They verify authorization/origin/validation boundaries and real database operations; they do not prove a full Google OAuth browser login. The login UI now exists; its complete OAuth browser round trip still needs verification. See [frontend specification](../frontend/DESIGN.md) for the current frontend contract and review limits.

## HTTP API contract

Base path: `/api/v1`. Authentication uses Google OAuth from `/login`. Anonymous resource requests receive `401`. Mutation requests need the configured application `Origin`; JSON writes need `Content-Type: application/json`. Responses are private `no-store`.

Success: `{ "data": ... }`. Errors: `{ "error": { "code": "VALIDATION_FAILED", "message": "Invalid input" } }`. Expected codes include `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `RATE_LIMITED` (429) and `VALIDATION_FAILED` (400). Internal failures return generic messages.

### CRUD resources

Each resource supports `GET /resource`, `POST /resource`, and `GET`, `PATCH`, `DELETE /resource/{id}`. POST returns 201, other successful operations return 200. DELETE returns the deleted ID. PATCH accepts only provided mutable fields and rejects an empty object.

| Resource               | Create fields                                                                               | Optional list filters                                 |
| ---------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `categories`           | `name`; optional `color`, `position`, `isFocus`, `archivedAt`                               | none                                                  |
| `time-blocks`          | `categoryId`, `activity`, `startedAt`, `endedAt`                                            | `categoryId`, `from`, `until` (overlapping intervals) |
| `weekly-schedule`      | `weekday`, `title`, `startMinute`, `endMinute`; optional `endDayOffset`, `categoryId`       | `weekday`                                             |
| `projects`             | `title`; optional `description`, `color`, `starred`, `archivedAt`                           | none                                                  |
| `project-columns`      | `projectId`, `title`, `position`; optional `isDone`                                         | `projectId`                                           |
| `project-tasks`        | `projectId`, `columnId`, `title`, `position`; optional `description`, `dueOn`, `archivedAt` | `projectId`, `columnId`                               |
| `task-checklist-items` | `projectId`, `taskId`, `title`, `position`; optional `isDone`                               | `projectId`, `taskId`                                 |
| `project-labels`       | `projectId`, `name`, `color`                                                                | `projectId`                                           |
| `job-applications`     | `company`, `role`, `status`; remaining spreadsheet fields optional                          | `status`, `followUpBefore`                            |
| `job-events`           | `applicationId`, `kind`, `occurredAt`; optional `notes`                                     | `applicationId`                                       |
| `dashboard-widgets`    | `widgetKey`, `gridX`, `gridY`, `width`, `height`; optional `config`                         | none                                                  |

All lists return `{ "items": [...], "nextCursor": "uuid-or-null" }` inside `data`. Use `limit` (1–100, default 50) and `cursor` for the next page. Cursor order is ascending UUID, not time/position order; clients sort returned agenda/project items by time/position for presentation and must retrieve additional pages as needed. Preserve filters across pages. No database limit caps total entries in a day/project. List responses include archived records; clients may display `archivedAt` separately. Date/time fields in JSON use ISO strings; timestamp inputs must include an offset. Local calendar dates use `YYYY-MM-DD`.

Foreign-parent fields (`projectId`, `taskId`, `applicationId`) cannot be reassigned by PATCH. Tasks can change `columnId` within their project and `position` for Kanban movement. Use integer positions; update affected positions as needed and break ties by ID. Category archive preserves historical references. Deleting a project/column/task cascades through its child records, so use it deliberately.

Job optional field names: `workArrangement`, `location`, `listingUrl`, `descriptionArchiveUrl`, `cvVersion`, `expectedSalary`, `appliedOn`, `followUpOn`, `recruiterName`, `recruiterContact`, `notes`, `postMortem`, `archivedAt`. Status vocabulary remains user-supplied bounded text. Salary is text to preserve source representation. Timeline event kinds accepted from callers are `APPLICATION_SUBMITTED`, `FOLLOW_UP`, and `NOTE`. Update application `status` to create a transactional `STATUS_CHANGED` event. Event PATCH edits notes/occurredAt; kind, application and status snapshots remain immutable. Event deletion removes that timeline record without rewriting the application's current status.

Supported widget keys: `finance-cashflow`, `portfolio`, `focus-share`, `daily-routine`, `time-allocation`, `night-sleep`, `tracked-time`, `project-progress`, `job-pipeline`, and `notes`. Configuration is strict and accepts optional `days` (1–366), `months` (1–12), `title` (80 chars), `rowLimit` (3–12), `chart`, and `metric`. The write service rejects a chart or measure incompatible with its report source. Width is 1–12, height 1–100, and placement must fit the 12-column grid. The existing owner-scoped `dashboard_widgets` table stores configuration and layout; widgets read their existing module endpoints.

### Other endpoints

| Method and path                                      | Behavior                                                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `GET /api/health`                                    | Public process health; does not claim database health                                                   |
| `GET /api/auth/providers`                            | NextAuth provider discovery                                                                             |
| `GET /api/v1/me`                                     | Current user's profile                                                                                  |
| `PATCH /api/v1/me`                                   | `name`, `locale` (`en`/`id`), `timezone` (IANA)                                                         |
| `GET /api/v1/preferences`                            | Stored preferences or complete defaults                                                                 |
| `PATCH /api/v1/preferences`                          | Upsert `themeMode` (`light`/`dark`/`system`), `themeBundle`                                             |
| `GET /api/v1/time-summary?from=...&until=...`        | Recorded/unique/overlap/focus minutes and category allocation; max 366-day interval and 10,000 records  |
| `GET /api/v1/overview`                               | Active project/task counts, job status counts and follow-ups due; derives today's date in user timezone |
| `GET /api/v1/dashboard/bootstrap`                    | Single-transaction dashboard bootstrap (widgets, overview, categories, statuses, multi-range summaries) |
| `GET /api/v1/daily-tracker/bootstrap?date=...`       | Single-transaction daily tracker bootstrap (categories, weekly agenda, blocks, today/previous summary)  |
| `GET /api/v1/projects/{id}/board`                    | Single-transaction project board snapshot (columns, tasks, checklist items, labels)                     |
| `GET /api/v1/projects/bootstrap`                     | Single-transaction projects and initial active board bootstrap                                          |
| `GET /api/v1/weekly-scheduler/bootstrap`             | Single-transaction weekly schedule entries and categories bootstrap                                     |
| `GET /api/v1/job-tracker/bootstrap`                  | Single-transaction job applications and pipeline statuses bootstrap                                     |
| `GET /api/v1/project-tasks/{id}/labels`              | Assigned task labels                                                                                    |
| `PUT /api/v1/project-tasks/{id}/labels/{labelId}`    | Idempotent label assignment within the same project/owner                                               |
| `DELETE /api/v1/project-tasks/{id}/labels/{labelId}` | Remove assignment                                                                                       |

Preference PATCH also accepts `backgroundStyle` (`aurora`, `mist`, `solid`), `backgroundColor` (six-digit hex), `fontFamily` (`inter`, `system`), integer `fontScale` (90–120), `density` (`comfortable`, `compact`), `reduceMotion` and `reduceTransparency` (booleans). Theme bundles are `ocean`, `violet`, `rose`, `sage`. Unknown fields and empty patches are rejected. GET returns the complete appearance model, using defaults when no preference row exists.

Time-summary clients must convert selected local-date boundaries into ISO timestamps using the user's timezone. Reports clip intervals at requested boundaries and now, so entering an ongoing activity's future end does not count future work. Summed category allocation can contain overlap; `uniqueMinutes` reports distinct elapsed time. There is no generic productivity score or metric sourced from local checklist/timer state.

Active module routes include `/api/v1/notes`, `/api/v1/note-categories`, `/api/v1/notes/bootstrap`, `/api/v1/finance/{bootstrap,records,settings,sync}`, `/api/v1/private-room/{status,settings,unlock,bootstrap,entries}`, and Google connection, Gmail message, and Calendar event handlers under `/api/v1/google`. Route handlers under `src/app/api/v1/` define the available methods. Browser-local agenda and timer state has no persistence endpoint.

## Database contract

The original baseline introduced 15 tables. Migration `0006` added job statuses, migrations `0008`–`0011` added Private Room, Finance, Google connections/cache, and Notes tables, and `0013` added the Job Sheets sync state. The current Drizzle schema defines 24 tables. The full migration ledger is tracked in `drizzle/meta/_journal.json`.

### Tables and ownership

| Area                     | Tables                                                                                                                  | Purpose                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| User                     | `users`, `user_preferences`                                                                                             | Internal user UUID, profile, locale/timezone, durable theme preferences               |
| Shared category metadata | `activity_categories`                                                                                                   | User-owned category names, colors, order, optional focus classification, archive flag |
| Daily Tracker            | `time_blocks`                                                                                                           | Actual past/current activities with category and entered start/end timestamps         |
| Weekly Scheduler         | `weekly_schedule_items`                                                                                                 | Independently timed recurring agenda entries per weekday                              |
| Project Tracker          | `projects`, `project_columns`, `project_tasks`, `project_task_checklist_items`, `project_labels`, `project_task_labels` | Kanban projects, ordered columns/tasks, task checklists and labels                    |
| Job Tracker              | `job_applications`, `job_application_events`, `job_statuses`                                                            | Current application details and dated timeline events                                 |
| Dashboard                | `dashboard_widgets`                                                                                                     | One dashboard per user; each row stores a widget's placement, size and configuration  |
| Private Room             | `private_room_settings`, `private_room_entries`                                                                         | Passcode settings and protected habit logs                                            |
| Finance and Google       | `finance_snapshots`, `google_connections`, `google_workspace_cache`                                                     | Synced snapshots, encrypted connections, and API cache                                |
| Notes                    | `note_categories`, `notes`                                                                                              | Owner-scoped categories and Markdown records                                          |
| Infrastructure           | `rate_limits`                                                                                                           | Existing distributed per-user fixed-window rate-limiting contract                     |

Every feature table has `user_id`. Composite foreign keys enforce matching owners and, for project tasks/labels, matching projects. Referenced categories cannot be deleted while in use; archive them instead. Deleting a project cascades to its columns/tasks/checklists/labels; application deletion cascades to its events. There are no soft-delete flags on time blocks in this baseline.

### Actual activity and temporary widgets

`time_blocks` stores `activity`, `category_id`, `started_at`, and `ended_at`, plus ID/owner/audit timestamps. There is no activity status, day record, timer session, agenda FK, or daily checklist table. End time must follow start time and may be later than now for an ongoing activity. Full timestamps support crossing midnight without splitting the stored row. Reporting must clip intervals to the requested date boundaries in the user's timezone. Overlapping records are not prohibited by the database; reports must avoid claiming overlapping durations as unique elapsed time. Server validation should reject future-only activities when writing actual records.

The agenda checklist describes the user's **plan**, not actual behavior. Its checkmarks and the timer's local history remain in browser storage for the current week, separately per user/date/agenda item. Expire them at Monday 00:00 in the user's timezone, including lazy cleanup on the next visit. They cannot be inputs to recorded-activity or productivity metrics. Only entered time blocks establish actual activity.

### Weekly agenda

Each item has a weekday (`1` Monday through `7` Sunday), title, start/end minute, optional category, and `end_day_offset` (`0` or `1` for midnight crossing). Range checks permit durations of 1–1440 minutes. There is no daily entry limit, fixed slot table, or enforced alignment between activities. The archived source in `docs/archive/data-weekly-schudler.md` was seeded through migration 0003, then its titles were normalized without emoji through migration 0005. Its table shape imposes no UI layout. The owner approved non-blocking overlap warnings in the UI; overlapping entries remain valid backend records.

### Project tasks

A task's column is its status. `project_columns.is_done` classifies completion for project metrics without a duplicate status on tasks. Order uses integer `position`; reorder affected siblings together in one transaction, using ID as a stable tie-breaker. Project task checklist completion is persisted; it is separate from the temporary Daily Tracker agenda checklist.

### Job application history

Application rows preserve all source spreadsheet concepts: company, role, work arrangement, location, listing URL, JD archive URL, CV version, expected salary, submission date, current status, next follow-up date, recruiter name/contact, notes and post-mortem. Optional details are nullable. Salary remains text so an import preserves the original representation without guessing currency or pay period. Status stays required bounded text. Editable `job_statuses` names/outcomes/order supply the vocabulary and classification; unmatched current text remains visible/unclassified. No import is in scope.

Events refer to one application and contain occurrence time, kind, optional previous/next status and notes. Supported event kinds are `APPLICATION_SUBMITTED`, `STATUS_CHANGED`, `FOLLOW_UP`, and `NOTE`. A status-change event requires a nonempty new status different from the previous status. The backend must update the application and write its event in one transaction; the schema alone does not synchronize these two rows. Follow-up events represent actions already performed, while `follow_up_on` on the application is the next intended date. Do not synthesize historical events from unknown spreadsheet history.

### Dashboard

Widget placement uses a 12-column grid with positive dimensions. Configuration is a JSON object validated at the server boundary. The frontend assembles reports from the existing Dashboard bootstrap, time summaries, finance, weekly schedule, and notes data. Default presets use the same widget CRUD as custom widgets. Reading the dashboard does not insert default rows or invoke Google sync.

### Security and migrations

- `drizzle/0000_pink_logan.sql` creates tables, indexes, checks and owner-aware foreign keys.
- `drizzle/0001_security.sql` adds RLS, restricted runtime grants, login helpers, immutable-owner guards and database-maintained `updated_at` triggers.
- `drizzle/0002_lame_lady_mastermind.sql` adds validated background, font, density, motion and transparency preferences to `user_preferences`. It was applied through Drizzle on 2026-11-28; table count remains 15. Theme mode/bundle use existing columns. Profile and preference integration checks cover saving and reloading the new fields.
- `drizzle/0003_weekly_schedule_reference.sql` was applied through Drizzle on 2026-11-28 after real login and fresh target/owner verification. It requires exactly one existing user and an empty schedule, sets transaction-local RLS identity, and inserts all 70 archived cells independently. Titles are preserved; category is null, offset is zero. Read-only verification confirmed 10 entries for each weekday. This is initialization data, not a daily limit.
- `drizzle/0004_profile_photo.sql` was applied through Drizzle on 2026-11-28. Nullable `users.photo_data` (bytea) and `photo_version` (UUID) must both be null or both populated; data is capped at 65,536 bytes. Existing users RLS/owner guard/update trigger remain active. There are still 15 tables.
- `drizzle/0005_plain_weekly_titles.sql` was applied through Drizzle on 2026-11-28 after the owner rejected emoji. It updates only known archived titles for the verified owner UUID, preserving custom titles, entry IDs and times. A read-only check confirmed all 70 titles were plain text. New weekly API writes also remove emoji and reject empty results; historical migration 0003 remains unchanged.
- `app_runtime` must already exist without elevated attributes and must not own tables. Passwords are not in migration SQL. Migration runs as an administrator, not the runtime role.
- All feature tables have enabled and forced RLS. `users` has enabled RLS without FORCE so the narrowly scoped owner-executed login function can bootstrap identity before `app.user_id` exists. Runtime has only SELECT/UPDATE access to user rows and EXECUTE on the login helper.
- NextAuth remains responsible for verified Google/allowlist authentication. Runtime uses transaction-local `app.user_id` through the existing `withUser()` wrapper. This is a trusted-server identity boundary, not protection against someone holding runtime credentials.
- Policies and triggers are hand-maintained SQL; Drizzle snapshots do not represent their full behavior. Preserve `0001_security.sql` and add security SQL with every future table change.
- After this one-time baseline reset, use append-only migrations. Historical schema definitions remain line-commented in `docs/archive/legacy-schema.ts.txt`, which is not imported or used for generation.

## Migration operations and verification

### Active baseline and append-only changes

The user provisioned a new Supabase project and restricted `app_runtime`, then authorized a one-time replacement of the old disposable migration chain. That reset is complete. Do not repeat initialization or run DROP/reset SQL as routine development. New changes use append-only Drizzle migrations; Supabase MCP is read-only for verification.

```powershell
pnpm.cmd db:generate
pnpm.cmd db:migrate
```

Generation reads `src/server/db/schema.ts` and does not load a secret file. Migration uses `scripts/migrate.mjs` and the official Drizzle postgres-js migrator; the package command loads local credentials internally through Node's env-file support. Agents must never manually inspect or modify `.env.local`, print credentials, or copy them into documentation. Alternatively the owner may supply `DATABASE_URL_MIGRATE` privately in the process environment and run `node scripts/migrate.mjs`.

Before a migration, verify the configured project host/reference, pending ledger entries, role privileges and the proposed SQL. `current_database()` alone does not identify a Supabase project. Migration credentials and runtime credentials have separate roles. Inspect generated constraint ordering before applying changes; do not edit already-applied migration files.

### Historical migration receipt

- On 2026-11-28, the official migrator applied `0000_pink_logan` and `0001_security`. A preceding attempt rolled back because foreign keys preceded their referenced unique indexes. The still-unapplied baseline was reordered as tables, indexes, then foreign keys before the successful application.
- Drizzle Kit CLI had failed without useful SQL error reporting; the successful run used `drizzle-orm/postgres-js/migrator`, now invoked by the package script. These are distinct invocations.
- Read-only MCP inspection then confirmed 15 empty tables, owner policies, RLS on all tables, and FORCE RLS on the 14 feature tables. `users` retains the documented bootstrap exception.
- Migration `0002_lame_lady_mastermind` subsequently added appearance fields through Drizzle. No new tables were introduced.
- Focused runtime CRUD/ownership tests used temporary fixture users and cleaned only those fixtures afterward. The focused profile/preferences case additionally saved and reloaded the new appearance fields. HTTP tests mock session resolution; a complete Google OAuth browser flow has not been verified.

### Open integration work

Weekly UI uses existing CRUD APIs and retrieves all cursor pages before sorting by start time. After the owner's real login, fresh read-only checks confirmed one owner and an empty schedule in the configured project. Drizzle applied 0003; subsequent checks confirmed 70 entries and the authenticated UI rendered them. Drizzle then applied photo migration 0004; two photo constraints and the updated ledger were confirmed. Historical receipts do not establish future row contents. Real job data remains in the owner's spreadsheet pending explicit mapping/import.

Account recovery: page account resolution treats only a missing database account (`NOT_FOUND`) as signed out so a stale JWT cannot crash `/login` or `/foundation`. Other database errors still propagate. This does not create an account or bypass Google authentication; real OAuth must resolve the current internal UUID again.

### Profile photo contract and verification

`GET /api/v1/me/photo` returns only the authenticated user's WebP (`private, max-age=31536000, immutable` when `?v=` version query is supplied, `private, no-store` otherwise, `nosniff`); absent photo is 404. `PUT` accepts binary JPEG/PNG/WebP up to 256 KiB, enforces streamed length even without Content-Length, decodes at most 1 megapixel, rejects unsupported/multiframe images, auto-orients, crops/resizes to 256px and re-encodes WebP with Sharp quality 78. EXIF/GPS metadata is not retained. Output is capped at 64 KiB and atomically replaces the previous blob with a fresh version UUID. `DELETE` clears both columns. Writes preserve the existing authenticated same-origin/rate-limit boundary. JSON profile/account reads select explicit columns and never retrieve the photo bytes.

The browser accepts a local JPEG/PNG/WebP up to 10 MiB, center-crops and encodes a 256px WebP before upload. Preview/cancel is local. Small private avatars are stored inline to avoid an extra storage credential/bucket lifecycle; one bounded blob per personal account is the deliberate scale tradeoff. No public image URL or persistent shared cache is introduced. A future high-volume product should revisit object storage and caching based on measurements.

Research: [MDN Canvas toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob), [Sharp input limits](https://sharp.pixelplumbing.com/api-constructor/), [resize](https://sharp.pixelplumbing.com/api-resize/), [output/metadata](https://sharp.pixelplumbing.com/api-output/), and [OWASP upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). Implementation choices are Fyura's interpretation, not guarantees supplied by those references.

Focused live integration used two temporary fixture users and cleaned only those fixtures. Upload/read/delete, MIME/size/origin/auth rejection, cross-owner RLS, WebP output and exclusion of blob data from profile/account JSON passed. Offline tests cover format/size/pixel limits, EXIF removal, source fidelity, recurring overlaps, pagination and stale-session recovery (15 tests). Owner-session profile save and settings save/reload passed; synthetic photo preview was cancelled without changing the real-owner photo. Full OAuth round-trip automation and real-owner photo upload remain unverified.

The API still accepts the legacy appearance bundle field. The current design requires one coordinated palette and no per-color selector; the frontend now ignores old bundle values for styling and no longer displays a bundle picker. Retiring a persisted field, if needed, requires a separate append-only migration.

### Confirmed integration order and metric semantics

The owner selected Weekly Scheduler before Daily Tracker. Recurring weekly entries have no date-specific exception model in this phase; actual deviations are recorded in time blocks. Daily comparison uses unique elapsed time as the primary value; the time-summary API exposes `uniqueMinutes`, with summed duration and overlap as secondary details. See [the current module requirements](../product-requirement-document.md#3-module-requirements).

### Daily integration - 28 November 2026

The authenticated `/daily-tracker` uses existing categories/time-blocks/weekly-schedule CRUD and time-summary APIs. It retrieves all cursor pages, filters blocks by overlap with the selected local day's absolute bounds, and requests the previous day's independent summary. Ongoing elapsed metrics refresh each minute and on window focus. The existing summary service remains the metric authority; no agenda check or local timer is an input. Category allocation is explicitly summed recorded duration, so category overlaps are not presented as unique allocation percentages. Archived categories remain readable on older blocks; the UI hides them from new selection while preserving the current record's category.

Day boundaries support DST days of 23/25 hours. The calendar uses elapsed minutes along the absolute day interval; wall-clock labels use the account timezone. Edited nonexistent wall times are rejected; a changed ambiguous repeated wall time chooses its first occurrence. Unchanged timestamps retain their original instant. Midnight-crossing blocks stay one stored record; cross-boundary records open the form to edit dates without drag-truncating the original.

No schema, migration, API or authorization boundary changed. The browser scopes its weekly state by internal user ID and timezone, with date/item-specific checks, validated local records, deadline-based timer completion and Monday expiry. Storage failures use a visible tab-only fallback. Twelve focused offline tests and authenticated API reads passed. Browser CRUD verification intercepted API responses and requests with fixtures; it is not a live database mutation receipt. A focused DB-smoke attempt failed on DNS before any fixture insertion. An escalation was then rejected by automatic approval review because the existing script internally loads `.env.local`; do not retry that loader without explicit new authorization. The owner's reminder to use Drizzle migrations does not request a schema migration for this UI-only slice. Full live write/RLS re-verification for this batch remains open; existing historical receipts above remain historical.

### Project UI integration and atomic board operations - 28 November 2026

The owner approved an explicit template-or-empty choice when creating a project. `POST /api/v1/projects/initialize` accepts the existing project create fields plus required `template: "standard" | "empty"`; it creates the project and (for standard) Backlog/In progress/Review/Done in one `withUser` transaction, with only Done classified complete. Existing `POST /api/v1/projects` retains its original empty-project CRUD contract. Opening `/projects` never initializes data.

`POST /api/v1/projects/{id}/move-card` accepts strict `{ taskId, columnId, beforeId }` (UUIDs; beforeId nullable for append). It locks the owning project and relevant records, rejects cross-project/archived tasks and stale/foreign destinations, orders active destination siblings, and persists the full destination order in one owner transaction. Source gaps are valid; position ties elsewhere remain deterministic by ID. `POST /api/v1/projects/{id}/move-column` accepts strict `{ columnId, beforeId }`, locks the project and its columns and atomically rewrites their order without changing completion flags. SQL belongs to explicit repository methods; pure ordering/metrics stay framework-independent. Board ordering operations serialize against one another; generic resource CRUD keeps its existing locking contract and concurrent changes can require refresh/retry.

All three routes use the existing authenticated allowlist/origin/body-limit/rate-limit/error/no-store HTTP boundary and transaction-local RLS identity. No schema, migration, runtime grant or RLS policy was changed. Existing project/column/task/checklist/label CRUD, task-label assignment, archive values and cascade behavior remain in use. Checklist completion does not mark a task Done; column `isDone` is authoritative. Due metrics exclude archived tasks and completed columns, and use account-local date strings.

Fifteen focused offline tests plus typecheck/focused lint passed. Operation tests mock the owner transaction/repositories, including template failure propagation and ownership/destination rejection; live rollback/RLS are not re-verified. Browser fixture writes stayed in isolated memory, not the API/database. Anonymous Project/Daily pages redirected to login on the running localhost:3000 server. Full authenticated Project writes and direct DB integration remain unverified; do not retry the rejected env-file loader. Daily implementation is complete and its optional review no longer gates continuation; Job Tracker is next, Dashboard last.

Anonymous HTTP checks for the three new initialize/move-card/move-column routes returned 401 on the running Next server; no cookie or valid mutation data was sent.

### Job handoff preparation

Project commit `090ad0d` completed its documentation/commit/index-refresh closeout without push. Job schemas/services were read again for handoff: company/role/status are required, remaining application details optional; status/salary/contact remain bounded text. Application creation adds a present-time NOTE and status changes append STATUS_CHANGED within the update transaction. Client-created events support submission/follow-up/note; event PATCH edits notes only. Preserve these observed contracts unless an explicit product decision changes them. PRD 4.5 owns the unanswered workflow/import questions; source schema, repository, HTTP adapters and callers must be inspected again before implementation. This documentation-only handoff adds no migration, account write or test receipt.

### Job Tracker integration - 29 November 2026

The owner confirmed flexible standard statuses, unrestricted transitions, user-confirmed dates, manual entry and optional free-text salary. All original application fields and HTTPS validation remain. No import, messaging, scraping or historical inference was added. Existing CRUD remains compatible: application creation adds a present-time NOTE; generic application PATCH still records status changes at save time; generic event creation does not reschedule follow-ups. The Job UI uses the explicit operations below for dated status changes and performed follow-ups.

- `job-statuses` is an authenticated CRUD resource, with `name` (1-80), `outcome` (open/successful/unsuccessful/withdrawn, default open) and integer `position` (default 0); ordinary cursor pagination. PATCH changes only supplied fields. Name changes update matching current owner application labels in the same transaction; historical snapshots stay unchanged. Removal deletes only the choice, not application/event data. There is no vocabulary FK on existing free-text status.
- `POST /api/v1/job-statuses/initialize` requires `{}` and explicit action. It locks the owner, rejects existing choices, then creates Saved/Applied/Screening/Interview/Offer/Rejected/Withdrawn atomically. Offer starts successful; Rejected unsuccessful; Withdrawn withdrawn; others open. Nothing initializes on GET/page load.
- `POST /api/v1/job-applications/{id}/confirm` accepts strict `{ expectedStatus, expectedFollowUpOn, changes, occurredAt, notes? }`. Changes use the existing application patch schema; expectedFollowUpOn is a date or null. It locks the owner application and rejects stale status or a stale follow-up schedule being overwritten. Status changes append STATUS_CHANGED at the selected instant; schedule changes append a NOTE preserving previous/next dates. Other application details update in place. A past event date does not reconstruct current state.
- `POST /api/v1/job-applications/{id}/follow-up` accepts strict `{ expectedFollowUpOn, followUpOn, occurredAt, notes? }`; dates are nullable, notes at most 9,000 characters. It locks/checks the current schedule, replaces or clears it explicitly and appends a FOLLOW_UP preserving previous/next schedule and notes. Application stage stays unchanged. Repeated actual follow-ups remain separate events.
- Event PATCH now permits notes (10,000) and occurredAt. Kind/parent/fromStatus/toStatus remain immutable. Correction/deletion does not replay the current application. UI preserves the original instant, including seconds, when editing only notes.

All endpoints retain authenticated allowlist, exact origin, body limit, rate limit, no-store and transaction-local owner identity boundaries. Repository SQL is owner-filtered. Application/event schema and historical migrations are unchanged. Vocabulary rename is a label operation, not a stage transition; generic concurrent application edits retain their existing locking behavior and may require refresh/retry.

Drizzle generated `0006_spooky_kabuki.sql` and its snapshot/journal entry. Hand-maintained SQL adds forced/enabled RLS, owner policy, restricted app_runtime CRUD grants, revokes public/anon/authenticated access, and the existing immutable-owner/updatedAt trigger. After explicit owner permission to load migration credentials internally, a read-only preflight verified the configured Supabase project, migration role and six applied ledger entries. `pnpm db:migrate` succeeded. Read-only MCP then confirmed seven ledger entries, RLS/FORCE, non-runtime ownership, owner policy, trigger, runtime CRUD privileges and no anon/authenticated SELECT. No application/status data was seeded, imported or used as a live fixture. The former denied DB-smoke loader was not run; this permission was specific to migration 0006.

Verification: 24 offline tests (21 Job + 3 existing backend rules), typecheck and focused ESLint passed. Mocked owner-transaction tests cover effective dates, stale schedule/status rejection, inaccessible parent, event failure propagation, explicit initialization, rename/classification and failure propagation. These prove service orchestration, not actual database rollback/RLS. Browser fixtures exercise the actual UI with mocked APIs; see DESIGN. Live CRUD/cross-owner/RLS tests and OAuth remain unverified. Localhost has a listening Next process, but HTTP/browser connections failed even on host IPv4/IPv6; no anonymous redirect or owner-session receipt is claimed. Dashboard is next.

### Dashboard, Job relaxation, session hardening & 0007 migration - 30 November 2026

- Dashboard UI (`/dashboard`) is now implemented against existing `dashboard-widgets`, `overview`, `time-summary`, `categories`, and `job-statuses` endpoints.
- Job Tracker `applicationsCreate` / `applicationsPatch` schemas and `job_applications` URL check constraints now accept blank or relaxed text (defaulting empty `company`/`role`/`status` to `"-"`) while still rejecting `javascript:`/`data:`/`vbscript:` schemes.
- Append-only migration `drizzle/0007_previous_spot.sql` was generated and applied via `pnpm db:migrate`, relaxing the two `job_applications` URL check constraints and revoking `PUBLIC`/`anon`/`authenticated` `EXECUTE` grants on `public.rls_auto_enable()` when present.
- `src/server/auth/auth.ts` configures rolling `updateAge: 86400` on the 30-day JWT session and explicit `httpOnly`/`sameSite: "lax"`/`secure` cookie flags.
- Verification: 71 offline tests across 19 files, `tsc --noEmit`, `eslint .`, and `next build` (`pnpm build`, 21 routes) all passed. Anonymous `GET /dashboard` redirected to `/login` on `localhost:3000`. Live authenticated CRUD/RLS, OAuth round-trip, and Vercel preview verification remain open.

### Agent auth: pending migration 0014 (14 December 2026)

The local schema now defines 26 tables, adding owner-scoped agent_grants and agent_pairings; migration 0014 was generated but was NOT applied to any database. It adds forced RLS, narrow app_runtime grants, hashed-verifier lookup and atomic one-use PKCE redemption functions with fixed search_path and explicit EXECUTE grants. The migration owner must be the reviewed privileged function owner capable of resolving pre-owner hashes under forced RLS; app_runtime never receives a general table bypass. Validate this on a disposable database before release.

The new /api/agent/rpc boundary authenticates an uncached expiring/revocable credential, checks the account allowlist and server-side scope, then invokes existing owner-aware services. Existing /api/v1 session/Origin checks are unchanged. Pair approval/revoke use those browser checks. AGENT_PAIRING_ENABLED=0 disables enrollment/RPC and leaves ordinary logout unchanged; when enabled, logout revokes grants and pending codes. Hash-only audit metadata is bounded per owner; no per-read audit inserts or cron cleanup. See [contract, budgets and rollback](../agent-auth.md).

### Private Room event counts (13 Desember 2026)

Unlock, bootstrap, create, edit, and delete retain the existing session and Private Room passcode boundary, transaction-local owner context, and repository owner filter. POST/PATCH entries accept optional integer occurrenceCount (1-999) and optional nullable happenedMinute (0-1439 local minutes on loggedOn). Clean day is a daily marker. Migration 0012 adds defaults and bounds to the existing table, preserving old rows as one event with no explicit local time. With owner authorization, the project migration script applied it on 13 December 2026. A read-only receipt verified 13 ledger entries, `occurrence_count` non-null with default `1`, and nullable `happened_minute`. No account entries were queried for this verification.

# Fyura — Database Schema, Spreadsheet Schema & Private Log Analytics

**Terakhir diverifikasi dari kode:** 16 Desember 2026  
**Sumber utama:** `src/server/db/schema.ts`, `src/server/modules/job-tracker/sheets-rules.ts`, `src/server/modules/job-tracker/sheets-transport.ts`, `src/shared/finance/parser.ts`, `src/shared/private-room/model.ts`, `src/shared/private-room/timeline.ts`.

---

## 1. Skema Database PostgreSQL (Drizzle ORM)

Semua tabel milik pengguna menggunakan **Row-Level Security (RLS)** dengan `app.user_id` di level transaksi (`withUser()`). Migrasi bersifat **append-only** (`drizzle/0000`–`0014`).

### 1.1 Identitas, Preferensi & Keamanan

| Tabel              | Kolom Utama                                                                                                                                                                                                                                          | Informasi yang Disediakan                                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`            | `id`, `email` (unique, normalized), `name`, `locale`, `timezone` (default `Asia/Jakarta`), `photo_data` (bytea ≤64 KiB), `photo_version`                                                                                                             | Profil utama pemilik akun, zona waktu acuan laporan & reset mingguan (Senin 00:00), dan foto profil terkompresi.                                                          |
| `user_preferences` | `user_id` (PK), `theme_mode`, `theme_bundle`, `background_style` (`aurora`/`mist`/`solid`), `background_color`, `font_family` (`inter`/`system`), `font_scale` (90–120), `density` (`comfortable`/`compact`), `reduce_motion`, `reduce_transparency` | Pengaturan tampilan dan aksesibilitas akun yang disinkronkan antar perangkat.                                                                                             |
| `rate_limits`      | `(user_id, bucket)` (PK), `window_start`, `count`                                                                                                                                                                                                    | Pencatat batas frekuensi request per akun/bucket untuk proteksi endpoint.                                                                                                 |
| `agent_grants`     | `id`, `user_id`, `token_hash` (SHA-256 hex), `name`, `can_write`, `expires_at`, `revoked_at`                                                                                                                                                         | Grant akses token MCP agent lokal (read-only atau read+7 writes), berlaku 7 hari dan dapat dicabut kapan saja. _(Migrasi `0014` belum otomatis di-apply ke DB produksi.)_ |
| `agent_pairings`   | `id`, `user_id`, `code_hash`, `challenge` (PKCE S256), `callback`, `name`, `can_write`, `expires_at`                                                                                                                                                 | Kode otorisasi sementara sekali pakai (60 detik) untuk enrollment CLI agen lokal.                                                                                         |

### 1.2 Produktivitas & Perencanaan

| Tabel                                    | Kolom Utama                                                                                                                  | Informasi yang Disediakan                                                                                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activity_categories`                    | `id`, `user_id`, `name`, `color` (hex), `position`, `is_focus`, `archived_at`                                                | Daftar kategori aktivitas harian (unik per user case-insensitive) dan penanda apakah kategori dihitung sebagai _focus time_.                            |
| `time_blocks`                            | `id`, `user_id`, `category_id`, `activity`, `started_at`, `ended_at` (`ended_at > started_at`)                               | **Satu-satunya sumber aktivitas aktual.** Mendukung lintas tengah malam; kategori/aktivitas tepat `Night Sleep` dipisahkan ke laporan tidur tersendiri. |
| `weekly_schedule_items`                  | `id`, `user_id`, `weekday` (1=Senin..7=Minggu), `title`, `start_minute`, `end_minute`, `end_day_offset` (0/1), `category_id` | Template rutinitas mingguan berulang (tanpa pengecualian tanggal). Centang agenda disimpan lokal di browser dan direset Senin 00:00.                    |
| `projects`                               | `id`, `user_id`, `title`, `description`, `color`, `starred`, `archived_at`                                                   | Metadata papan proyek Kanban.                                                                                                                           |
| `project_columns`                        | `id`, `user_id`, `project_id`, `title`, `position`, `is_done`                                                                | Kolom Kanban beserta penanda `is_done` yang menjadi satu-satunya sumber kebenaran progres selesai.                                                      |
| `project_tasks`                          | `id`, `user_id`, `project_id`, `column_id`, `title`, `description`, `position`, `due_on`, `archived_at`                      | Kartu tugas Kanban, urutan drag-and-drop, dan tanggal tenggat.                                                                                          |
| `project_task_checklist_items`           | `id`, `user_id`, `project_id`, `task_id`, `title`, `position`, `is_done`                                                     | Sub-tugas di dalam kartu proyek (terpisah dari centang agenda harian).                                                                                  |
| `project_labels` & `project_task_labels` | `id`, `project_id`, `name`, `color`; pivot `(task_id, label_id)`                                                             | Tag warna per proyek dan relasi many-to-many ke tugas.                                                                                                  |

### 1.3 Karier & Sinkronisasi Job Sheets

| Tabel                    | Kolom Utama                                                                                                                                                                                                                                                         | Informasi yang Disediakan                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `job_statuses`           | `id`, `user_id`, `name`, `outcome` (`open`/`successful`/`unsuccessful`/`withdrawn`), `position`                                                                                                                                                                     | Kamus tahapan pipeline lamaran dan klasifikasi hasil akhir.                                                                                |
| `job_applications`       | `id`, `user_id`, `company`, `role`, `work_arrangement`, `location`, `listing_url`, `description_archive_url`, `cv_version`, `expected_salary`, `status`, `applied_on`, `follow_up_on`, `recruiter_name`, `recruiter_contact`, `notes`, `post_mortem`, `archived_at` | Catatan utama lamaran kerja (field opsional santai, skema URI tidak aman ditolak).                                                         |
| `job_application_events` | `id`, `user_id`, `application_id`, `kind` (`APPLICATION_SUBMITTED`/`STATUS_CHANGED`/`FOLLOW_UP`/`NOTE`), `occurred_at`, `from_status`, `to_status`, `notes`                                                                                                         | Timeline historis setiap perubahan status, follow-up, dan catatan lamaran.                                                                 |
| `job_sheet_sync`         | `user_id` (PK), `spreadsheet_id` (unique), `enabled`, `baseline` (jsonb hash SHA-256), `conflicts` (jsonb array), `last_attempt_at`, `last_synced_at`, `lease_token`, `lease_until`                                                                                 | State sinkronisasi 2-arah Job Tracker ke Google Sheets: baseline deteksi konflik, antrean konflik, cooldown 60 detik, dan lock concurrent. |

### 1.4 Dashboard, Notes & Integrasi Google

| Tabel                    | Kolom Utama                                                                                                                                                   | Informasi yang Disediakan                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `dashboard_widgets`      | `id`, `user_id`, `widget_key`, `grid_x`, `grid_y`, `width` (1–12), `height`, `config` (jsonb)                                                                 | Posisi, ukuran, dan konfigurasi visual kartu Dashboard; tidak menduplikasi angka KPI.    |
| `note_categories`        | `id`, `user_id`, `name`, `color`, `position`                                                                                                                  | Kategori kustom catatan (`Study Notes`, `Ideas`, dll.).                                  |
| `notes`                  | `id`, `user_id`, `category_id`, `title`, `content` (≤50.000 char), `pinned`, `archived_at`                                                                    | Catatan Markdown, dukungan `[[Wiki-Links]]`, backlinks, dan Graph View.                  |
| `google_connections`     | `user_id` (PK), `google_email`, `scopes` (jsonb), `access_token_encrypted`, `refresh_token_encrypted`, `expires_at`, `status` (`connected`/`needs_reconnect`) | Koneksi OAuth Google terenkripsi beserta daftar scope (`spreadsheets`, Gmail, Calendar). |
| `finance_snapshots`      | `user_id` (PK), `spreadsheet_id`, `spreadsheet_title`, `last_synced_at`, `sync_error`, `snapshot` (jsonb)                                                     | Cache terstruktur hasil parsing seluruh tab spreadsheet Personal Finance.                |
| `google_workspace_cache` | `user_id` (PK), `gmail_snapshot` (jsonb), `calendar_snapshot` (jsonb), `gmail_synced_at`, `calendar_synced_at`                                                | Cache snapshot Gmail dan Google Calendar per akun.                                       |

### 1.5 Private Room (Terisolasi)

| Tabel                   | Kolom Utama                                                                                                                                                                                                                                                                        | Informasi yang Disediakan                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `private_room_settings` | `user_id` (PK), `pin_hash`, `blur_mode`, `target_release_days` (30–365, default 180), `target_full_days` (60–1095, default 365), `started_on`                                                                                                                                      | Pengaturan kunci PIN, mode blur otomatis, dan target fase pemulihan.                |
| `private_room_entries`  | `id`, `user_id`, `logged_on` (date), `entry_kind` (`clean_day`/`urge_resisted`/`lapse`), `intensity` (1–10 nullable), `occurrence_count` (1–999, default 1), `happened_minute` (0–1439 nullable), `state_tags` (jsonb string[]), `cue_trigger`, `strategy`, `notes`, `occurred_at` | Log kebiasaan sensitif yang **tidak pernah dicampur** ke Dashboard atau modul lain. |

---

## 2. Skema Spreadsheet (Google Sheets)

Workbook default: `16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ`

### 2.1 Job Tracker (Sinkronisasi 2-Arah)

Divalidasi ketat oleh `parseWorkbook()` dan `metadata()` (maks. 5.000 baris data + 1 header per tab).

#### Tab 1: `Job Applications` (`sheetId: 495146129`, min 19 kolom)

1. `Application ID` (UUID; dibuat otomatis bila kosong)
2. `Company`
3. `Role`
4. `Status` (wajib ada di tab `Job Master Data`)
5. `Work Arrangement`
6. `Location`
7. `Job Listing URL`
8. `Description Archive URL`
9. `CV Version`
10. `Expected Salary`
11. `Applied On` (`YYYY-MM-DD` / native date)
12. `Follow Up On` (`YYYY-MM-DD` / native date)
13. `Recruiter Name`
14. `Recruiter Contact`
15. `Notes`
16. `Post Mortem`
17. `Archived At` (ISO timestamp)
18. `Created At` (ISO timestamp)
19. `Updated At` (ISO timestamp)

#### Tab 2: `Job Master Data` (`sheetId: 454698186`, min 3 kolom dipakai sync, 7 header)

1. `Status` (nama stage unik)
2. `Status Outcome` (`open` / `successful` / `unsuccessful` / `withdrawn`)
3. `Status Order` (urutan integer)
4. `Work Arrangement` _(referensi dropdown)_
5. `CV Version` _(referensi dropdown)_
6. `Event Kind` _(referensi dropdown)_
7. `Outcome` _(referensi dropdown)_

#### Tab 3: `Job History` (`sheetId: 1436410341`, min 8 kolom dipakai sync, 9 header)

1. `Event ID` (UUID)
2. `Application ID` (wajib merujuk `Application ID` valid di Tab 1)
3. `Event Kind` (`NOTE` / `APPLICATION_SUBMITTED` / `STATUS_CHANGED` / `FOLLOW_UP`)
4. `Occurred At` (ISO timestamp)
5. `From Status`
6. `To Status`
7. `Notes`
8. `Created At` (ISO timestamp)
9. `Updated At` (ISO timestamp)

---

### 2.2 Personal Finance (Multi-Ledger Snapshot)

Diparsing oleh `src/shared/finance/parser.ts` (format angka IDR otomatis: `.` pemisah ribuan, `,` desimal; baris header emoji di `A1` otomatis dilewati).

| Sub-Ledger (`RawWorkbookSheets`)    | Kolom Berurutan (mulai index 0)                                                                                                                                         | Fungsi / Informasi                                                                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allRecords`                        | `id`, `timestamp`, `date`, `month`, `year`, `type`, `wallet`, `category`, `label`, `amount`, `flow`, `counterparty`, `notes`                                            | Buku besar utama arus kas harian, dompet (Liquid/Static/Debt), kategori spending, label Inelastic/Elastic/Investment, serta piutang/utang counterparty. |
| `fiatHolding` _(id berawalan `0x`)_ | `id`, `timestamp`, `venue`, `action`, `currency`, `grossAmount`, `netSettlement`, `notes`                                                                               | Posisi & perpindahan kas/fiat di exchange atau broker.                                                                                                  |
| `fixedIncome` _(id berawalan `0x`)_ | `id`, `timestamp`, `platform`, `action`, `productName`, `strategy`, `netCapitalPlaced`, `netUnits`, `navPrice`, `settlementDays`, `notes`                               | Pembelian/penjualan Reksadana Pasar Uang (RDPU), unit bersih, dan NAV terbaru.                                                                          |
| `equities` _(id berawalan `0x`)_    | `id`, `timestamp`, `broker`, `action`, `ticker`, `strategy`, `grossValue`, `feeTax`, `netSettlement`, `netVolume`, `matchPrice`, `notes`                                | Transaksi saham IDX lengkap dengan fee/pajak, volume lot, dan harga match.                                                                              |
| `crypto` _(id berawalan `0x`)_      | `id`, `timestamp`, `network`, `action`, `ticker`, `strategy`, `fiatCostBasis`, `exchangeFee`, `nativeGasFee`, `swapOrigin`, `netUnits`, `entryPrice`, `txHash`, `notes` | Order & swap aset kripto termasuk gas fee native, cost basis IDR, dan tx hash.                                                                          |

---

## 3. Private Log: Perhitungan & Cara Menemukan Jalan Keluar dari "Zona Kotor"

Private Room dirancang bukan sekadar buku harian pasif, melainkan **instrumen diagnostik pola perilaku** menggunakan dua lapisan perhitungan murni di kode:

### 3.1 Lapisan 1 — Laporan Kronologis & Perbandingan Periode (`timeline.ts`)

Berjalan pada jendela `7`, `14`, atau `30` hari:

1. **Klasifikasi Harian (`status`):**
   - Jika ada minimal satu `lapse` → hari diberi status `slip` (meski ada log resisted/clean lain).
   - Else jika ada `urge_resisted` → `resisted`.
   - Else jika ada `clean_day` → `clean`.
   - Else → `missing` (**tidak dihitung 0%**, dikecualikan dari penyebut agar metrik jujur).
2. **Occurrence Count (`occurrence_count`):**
   - `clean_day` = `0` kejadian.
   - `urge_resisted` & `lapse` = `occurrence_count` (integer 1–999, log lama default 1).
3. **Rolling 7-Day Slip-Free Rate:**
   $$\text{rollingRate} = \text{round}\left(\frac{100 \times \text{daysWithoutSlip}}{\text{loggedDays}}\right)$$
   - `change` menunjukkan kenaikan/penurunan poin persentase (`pp`) dibandingkan hari sebelumnya.
4. **Perbandingan Antar Periode (`comparison`):**
   - `slipRate = slipEvents / loggedDays`
   - `slipsPerSlipDay = slipEvents / slipDays` (mengukur apakah satu kali slip cenderung _binge_ berulang di hari yang sama!)
   - `relativeChange = round(1000 * (current.slipRate / previous.slipRate - 1)) / 10` (persentase perubahan laju kejadian terhadap periode sebelumnya).
5. **Jarak Antar Slip di Hari yang Sama (`shortestSlipClockGap`):**
   - Jika pengguna mengisi jam lokal opsional (`happened_minute`), sistem menghitung jeda menit terpendek antara dua `lapse` berturut-turut untuk mendeteksi _chaser effect_ / episode beruntun.

---

### 3.2 Lapisan 2 — Model Pemulihan Non-Linear (`model.ts`)

`computeRecoveryState()` memodelkan pemulihan secara realistis (tidak reset ke 0 secara naif karena satu kesalahan):

1. **`effectiveCleanDays` & Cluster Factor (Efek Domino):**
   - Hari bersih/resisted tanpa slip: `+1` hari efektif (maks `targetFullDays`).
   - Saat terjadi `lapse`:
     $$\text{effectiveDays} = \max\left(0,\ \text{effectiveDays} - 1.6 \times \text{clusterFactor}\right)$$
   - Nilai `clusterFactor` berdasarkan jarak hari dari lapse sebelumnya (`gap`):
     - `gap ≤ 3 hari` → **`2.0`** _(bahaya tertinggi: re-akumulasi cepat)_
     - `gap ≤ 7 hari` → **`1.5`**
     - `gap > 7 hari` → **`1.0`** _(slip tunggal terisolasi)_
   - Artinya: **memutus rangkaian slip berdekatan (≤3 hari) jauh lebih berdampak** daripada sekadar mengejar angka streak sempurna.
2. **Skor `burdenPercent` & `clarityPercent`:**
   - Dari `0 → targetReleaseDays` (default 180 hari): beban turun dari `100% → 25%`.
   - Dari `targetReleaseDays → targetFullDays` (default 365 hari): beban turun dari `25% → 0%`.
   - `clarityPercent = 100 - burdenPercent`.
3. **Skor Ilustrasi 4 Wilayah Otak (`regionHealth`):**
   - **NAc (Nucleus Accumbens):** peluruhan ΔFosB cepat pada 6 bulan pertama.
   - **PFC (Prefrontal Cortex):** menguat lewat hari bersih **plus bonus `pfcResistedBonus`** (naik `+0.6` per hari `urge_resisted` tanpa slip, maks `+18`) — artinya **setiap dorongan yang berhasil ditahan benar-benar melatih rem eksekutif**.
   - **Amygdala:** regulasi stres (+4 bonus saat `currentStreak ≥ 14`).
   - **ACC:** monitoring konflik & memori kebiasaan.

_(Catatan transparansi UI: angka pemulihan otak di `model.ts` bersifat model konseptual/internal; tampilan utama Private Room memprioritaskan fakta terukur dari `timeline.ts` — hari tercatat, laju kejadian, dan waktu aktual.)_

---

### 3.3 Bagaimana Data Ini Membantu Keluar dari "Zona Kotor"

Kombinasi kolom `private_room_entries` menjawab **4 pertanyaan akar masalah** secara berurutan:

1. **KAPAN? (`logged_on` + `happened_minute` + `shortestSlipClockGap`)**
   - Temukan jam rawan spesifik (mis. `23:30` atau `06:15` di tempat tidur) dan deteksi apakah satu slip diikuti slip kedua dalam hitungan menit.
   - **Aksi:** pasang _friction_ fisik tepat 15 menit sebelum jam rawan (jauhkan HP, keluar kamar, matikan akses browser).
2. **DALAM KONDISI APA? (`state_tags`: HALT + Emosi)**
   - Identifikasi kombinasi kondisi paling sering muncul saat slip (`anxious`, `bored`, `tired`, `lonely`, `late_night`, `hungry`, `stressed`, `overwhelmed`).
   - **Aksi:** selesaikan kondisi fisik/emosinya dulu (tidur, makan, jalan sebentar) alih-alih mengandalkan _willpower_ kosong.
3. **APA PEMICUNYA? (`cue_trigger`)**
   - Catat pemicu lingkungan konkret (aplikasi tertentu, akun media sosial, ruang sendiri, notifikasi).
   - **Aksi:** hilangkan pemicu di hulu (hapus login browser, unfollow sumber trigger, pakai pemblokir konten pada jam rawan).
4. **APA YANG TERBUKTI BERHASIL? (`strategy` + `urge_resisted` + `intensity`)**
   - Bandingkan strategi pada entri `urge_resisted` (mis. _cold water_, _walked away_, _called someone_) dengan intensitas dorongannya (`1–10`).
   - **Aksi:** ulangi strategi yang terbukti menang saat intensitas tinggi, dan jaga agar **tidak pernah terjadi slip kedua dalam ≤3 hari** (`clusterFactor = 2.0`).
