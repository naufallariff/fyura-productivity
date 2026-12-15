<div align="center">

# Fyura Workspace

**A personal workspace for routines, projects, job applications, finances, and notes.**

[![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![PostgreSQL RLS](https://img.shields.io/badge/PostgreSQL-RLS_Enforced-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)

</div>

---

## Preview

|                 Foundation Studio & Spectrum                 |               12-Column Bento Design System                |
| :----------------------------------------------------------: | :--------------------------------------------------------: |
| ![Fyura Foundation Studio](docs/images/foundation-hero.webp) | ![Fyura Bento Showcase](docs/images/foundation-bento.webp) |

---

## Modules

| Module                   | Route                                                                      | Highlights                                                                                                                          |
| :----------------------- | :------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**            | `/dashboard`                                                               | 11 default reports on a responsive bento canvas. Widget Builder configures sources, charts, measures, periods, and placement.       |
| **Daily Tracker**        | `/daily-tracker`                                                           | Actual time blocks, 15-minute drag editing, separate Night Sleep reporting, and browser-local weekly agenda checks and focus timer. |
| **Weekly Scheduler**     | `/weekly-scheduler`                                                        | Recurring weekday plans with full-day views, overnight entries, and non-blocking overlap warnings.                                  |
| **Project Tracker**      | `/projects`                                                                | Kanban and list views, explicit board setup, checklists, labels, and completion based on Done columns.                              |
| **Job Tracker**          | `/jobs`                                                                    | Configurable pipeline, dated application history, and a rolling follow-up queue.                                                    |
| **Personal Finance**     | `/finance`, `/finance/portfolio`, `/finance/cashflow`, `/finance/explorer` | Financial position, portfolio allocation, monthly cash flow and debt charts, and filterable synced ledger.                          |
| **Notes**                | `/notes`                                                                   | Category-organized Markdown notes with backlinks, graph, and archive.                                                               |
| **Private Room**         | `/private-room`                                                            | Passcode-protected editable habit logs, occurrence counts, and filterable trends.                                                   |
| **Google Workspace**     | `/email`, `/calendar`                                                      | Connected Gmail and Calendar views with event editing, scheduling, and access to all-day events.                                    |
| **Foundation & Account** | `/foundation`, `/profile`, `/settings`                                     | Public component studio, private profile photo and reporting timezone, and appearance and density preferences.                      |

On an empty dashboard, choose **Use default dashboard** to save the 11-card layout. On an existing dashboard, **Add default reports** fills in missing reports while preserving saved widgets. Configure cards individually or add a new widget to build your own view.

---

## Architecture & Security

```text
src/
  app/                 App Router pages, layouts, and API route handlers
  client/              Browser API clients and live appearance provider
  components/          Shared UI primitives (Input, Field, Select, Dialog, Panel) & module views
  server/
    auth/              NextAuth v5 Google OAuth + ALLOWED_EMAILS allowlist + rolling 30d JWT
    core/              Zod validation, domain errors, and DB-backed fixed-window rate limits
    db/                Drizzle schema, connection pool, and transaction-local withUser() RLS
    http/              Session/allowlist, Origin check, 64 KiB body cap, and safe error responses
    modules/           Cohesive domain services, rules, metrics, and repositories
  shared/              Framework-free domain helpers and appearance contracts
  styles/              Tokenized spectrum CSS (tokens, surfaces, controls, responsive)
drizzle/               Append-only PostgreSQL migrations (0000–0012)
```

- **Public vs. Protected Boundary:** Only `/login`, `/foundation`, `/api/health`, `/api/auth/*`, and `/icon.svg` are public. All workspace pages enforce `requireAccount()`, and `/api/v1/*` routes enforce allowlisted session, exact `Origin` matching on writes, and per-user rate limits.
- **Database Isolation:** Runtime queries execute as the restricted `app_runtime` role. User-owned features use `withUser()` transactions and transaction-local `app.user_id` for PostgreSQL Row-Level Security. The [backend handbook](docs/backend/README.md#data-and-security-boundaries) describes the account and infrastructure boundaries.

---

## Getting Started

1. **Install dependencies** using Node.js (`.nvmrc`) and `pnpm`:

   ```powershell
   pnpm.cmd install
   ```

2. **Configure environment variables** using `.env.example` as a reference (`APP_URL`, `DATABASE_URL`, `DATABASE_URL_MIGRATE`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`). Set the Google OAuth callback to `APP_URL/api/auth/callback/google`. Never commit `.env.local`.

   For connected Calendar, Gmail, or Sheets, configure the Google connection callback at `APP_URL/api/v1/google/callback` and set `ENCRYPTION_KEY` and `ENCRYPTION_KEY_VERSION`. Configure `PRIVATE_PIN_PEPPER` for Private Room. See [the environment template](.env.example) for the contract.

3. **Apply migrations & start dev server:**

   ```powershell
   pnpm.cmd db:migrate
   pnpm.cmd dev
   ```

---

## Verification & Migrations

```powershell
pnpm.cmd test        # Offline unit & contract tests (Vitest)
pnpm.cmd typecheck   # TypeScript strict check
pnpm.cmd lint        # ESLint
pnpm.cmd build       # Next.js production build
pnpm.cmd test:db     # Opt-in live database CRUD/RLS tests (temporary fixture users)
```

All schema, constraint, grant, and policy changes use append-only Drizzle migrations (`pnpm.cmd db:generate` → inspect SQL → `pnpm.cmd db:migrate`).

---

## Documentation

- [Job Sheets Two-Way Sync & Adaptive Tables](docs/job-sheets-and-adaptive-tables.md)
- [AI Agents: Setup, Permissions & Usage Guide](docs/agents-guide.md)
- [Productivity MCP: Technical Contract & Verification](docs/mcp.md)
- [Agent Pairing: Local Auth Contract, Free-tier Budget & Release Plan](docs/agent-auth.md)

Latest local agent-auth checkpoint (14 December 2026): 195 offline tests in 53 files, TypeScript, lint (three existing warnings), migration metadata and isolated 58-page build passed. Native Codex and AGY each performed one describe and one write on synthetic local fixtures with actual DPAPI/stdio; production access and real PostgreSQL RLS remain unverified. Migration 0014 is unapplied and pairing defaults disabled.

MCP canonical source is in `C:/dev/apps/personal/fyura-productivity/src/server/mcp/`; the preserved `productivity-mcp` worktree is an older checkout without that adapter. Native Codex/AGY have a read-only tool allowlist and target the production HTTPS origin, but successful authenticated reads are not yet verified. See the current [connection status](docs/mcp.md#native-client-configuration-14-december-2026) and [Indonesian prompts and operation schemas](docs/agents-guide.md#prompt-bahasa-indonesia-dan-schema-operasi). These native restrictions do not add a server-issued read-only credential.

- [Design System & Frontend Architecture](docs/frontend/DESIGN.md)
- [Backend Handbook (API, Schema & Operations)](docs/backend/README.md)
- [Product Requirements (PRD)](docs/product-requirement-document.md)
- [Product Persona & Visual Preferences](docs/product-persona.md)
- [Progress, Evaluation & Release Plan](docs/progres.md)
- [Architecture Evaluation & Follow-up](docs/evaluasi-dan-rekomendasi.md)
- [Agent Guide](AGENTS.md)
