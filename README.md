<div align="center">

# Fyura Workspace

**A calm, expressive personal workspace for your days, rhythm, projects, and career pipeline.**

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

| Module                   | Route                                  | Highlights                                                                                                                                                      |
| :----------------------- | :------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**            | `/dashboard`                           | Default 4-tile KPI strip, 12-column Bento canvas (drag anywhere, 8-edge resize), and right-side Widget Builder Drawer with live mini preview.                   |
| **Daily Tracker**        | `/daily-tracker`                       | Time-block logging with `uniqueMinutes` primary metric (overlapping intervals never double-counted), 15-min drag edit, and weekly-resetting local timer/agenda. |
| **Weekly Scheduler**     | `/weekly-scheduler`                    | Seven dark-spectrum hanging pocket notes with independent scroll, fold/unfold, full-day frosted dialog, and non-blocking overlap warnings.                      |
| **Project Tracker**      | `/projects`                            | Kanban board & list views, explicit board initialization, checklists, labels, and optimistic drag-and-drop with `0ms` live KPI updates.                         |
| **Job Tracker**          | `/jobs`                                | Table & board pipeline, configurable stages, relaxed optional entry (`"-"` fallback, safe URI filtering), dated confirmations, and follow-up timeline.          |
| **Foundation & Account** | `/foundation`, `/profile`, `/settings` | Public Design System exhibition (`/foundation`), appearance customization, and private 256px WebP profile avatar.                                               |

> **Deferred (“Coming Soon”):** Personal Finance, Personal Notes / Learning / Tadabur, Private Room, and Google Workspace integrations have no active endpoints or widgets in v1.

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
drizzle/               Append-only PostgreSQL migrations (0000–0007)
```

- **Public vs. Protected Boundary:** Only `/login`, `/foundation`, `/api/health`, `/api/auth/*`, and `/icon.svg` are public. All workspace pages enforce `requireAccount()`, and `/api/v1/*` routes enforce allowlisted session, exact `Origin` matching on writes, and per-user rate limits.
- **Database Isolation:** Runtime queries execute as the restricted `app_runtime` role inside `withUser()` transactions setting transaction-local `app.user_id` for PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY` on all 15 feature tables).

---

## Getting Started

1. **Install dependencies** using Node.js (`.nvmrc`) and `pnpm`:

   ```powershell
   pnpm.cmd install
   ```

2. **Configure environment variables** using `.env.example` as a reference (`APP_URL`, `DATABASE_URL`, `DATABASE_URL_MIGRATE`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`). Set the Google OAuth callback to `APP_URL/api/auth/callback/google`. Never commit `.env.local`.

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

- [Design System & Frontend Architecture](docs/frontend/DESIGN.md)
- [Backend Handbook (API, Schema & Operations)](docs/backend/README.md)
- [Product Requirements (PRD)](docs/product-requirement-document.md)
- [Product Persona & Visual Preferences](docs/product-persona.md)
- [Progress, Evaluation & Release Plan](docs/progres.md)
- [Agent Guide](AGENTS.md)
