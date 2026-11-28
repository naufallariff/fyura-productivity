# Fyura Workspace

Personal productivity workspace with a rebuilt backend and UI foundation. Application code lives under `src/`. Module screens will be integrated in subsequent batches; the current UI covers login, navigation, settings, profile and shared components.

## Active scope

User/profile/preferences, shared activity categories, Daily Tracker time blocks, Weekly Scheduler, Project Tracker, Job Tracker, and Dashboard layout/aggregates. Finance, personal notes/learning, Private Room and Google Workspace remain coming soon with no active endpoints.

Daily checklist checkmarks and timer history are browser-only weekly data. Actual activity and time metrics come from entered time blocks.

## Continue development

Start a fresh chat from [AGENTS.md](AGENTS.md#current-checkpoint---28-november-2026), then read the [PRD checkpoint and next steps](docs/product-requirement-document.md#10-delivery-checkpoint-and-continuation). Foundation is implemented; real-account auth/form verification remains. The confirmed module order is Weekly Scheduler, Daily Tracker, Project Tracker, Job Tracker, then Dashboard. Do not restart the foundation or reset the database.

## Start

Use the Node.js version in `.nvmrc` and the package manager declared in `package.json`. Manage local credentials yourself using `.env.example` as a key reference; never commit secrets.

```powershell
pnpm.cmd dev
```

Public design studio: `/foundation`. Google sign-in: `/login`. Settings and profile require a real account. Health: `/api/health`. API: `/api/v1`. Configure the Google callback as `APP_URL/api/auth/callback/google`. In production NextAuth uses `AUTH_URL` when provided, otherwise validated `APP_URL` as its canonical origin. No auth bypass or development-user endpoint exists.

## Structure and API

- [Backend handbook: architecture, API, schema and migrations](docs/backend/README.md)
- [Frontend design and implementation specification](docs/frontend/DESIGN.md)
- [Product requirements](docs/product-requirement-document.md)
- [Personal visual preferences](docs/product-persona.md)
- [Agent guide](AGENTS.md)

Next.js App Router handles HTTP, module services handle validation/use cases/transactions, and explicit Drizzle repositories access Supabase PostgreSQL as the restricted `app_runtime` role. The existing Google allowlist, JWT sessions, transaction-local identity, database RLS, nonce CSP and defensive headers are retained.

## Checks

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test
pnpm.cmd test:db
pnpm.cmd build
```

`test` is offline. `test:db` is opt-in and loads the local environment internally; it creates temporary fixture users/data, exercises CRUD and ownership isolation through the runtime role, and cleans those fixtures using the administrator connection. HTTP tests mock session resolution; a full Google OAuth browser login has not been verified.

Migrations are append-only. `pnpm.cmd db:generate` uses `src/server/db/schema.ts`; `pnpm.cmd db:migrate` uses the official Drizzle postgres-js migrator. Supabase MCP is for read-only inspection, not migration writes.
