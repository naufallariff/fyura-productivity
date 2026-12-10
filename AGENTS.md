# Fyura Workspace — Agent Guide

## Project state & checkpoint (30 November 2026)

Fyura is a personal, modular Next.js App Router + TypeScript + PostgreSQL + Drizzle workspace. All v1 in-scope modules are implemented on branch `refactor/v2-ui-architecture`: Foundation (`/login`, `/settings`, `/profile`, `/foundation`), Weekly Scheduler (`/weekly-scheduler`), Daily Tracker (`/daily-tracker`), Project Tracker (`/projects`), Job Tracker (`/jobs`), and Dashboard (`/dashboard`). Finance, personal notes/learning, private room, and Google Workspace are “coming soon” and out of scope.

- **Latest verified receipts:** `pnpm test` (71/71 offline tests), `pnpm typecheck`, `pnpm lint`, `pnpm build` (21 routes), `pnpm db:migrate` (`0000`–`0007`), anonymous `/dashboard` redirect to `/login`, and Codebase Memory MCP refresh.
- **Open before Vercel production:** authenticated Google OAuth/browser verification across modules, live two-user RLS/CRUD smoke check, full GitHub public-history secret/dependency audit, and Vercel preview deployment. Do not deploy older `main`; do not push without owner authorization.

Start new sessions by reading [docs/progres.md](docs/progres.md) and the owning docs below, then re-check `git status` and actual source.

## Read by task

- Progress & handoff: [docs/progres.md](docs/progres.md)
- Product behavior & scope: [docs/product-requirement-document.md](docs/product-requirement-document.md)
- Visual preferences & spec: [docs/product-persona.md](docs/product-persona.md) & [docs/frontend/DESIGN.md](docs/frontend/DESIGN.md)
- Backend, API, schema & migrations: [docs/backend/README.md](docs/backend/README.md)
- Workflows & rules: `.agents/workflows/` & `.agents/rules/`
- Skills policy: `.agents/skills/` is strictly for **internal, project-specific skills** unique to this repository. For general-purpose skills (UI/anti-slop design, clean code, copywriting, Indonesian language/humanizer, social/marketing, etc.), browse and load from `C:\dev\ai\skills` according to task needs (always allowed).
  - Project defaults: `.agents/skills/clean-code/SKILL.md` and `.agents/skills/ui-ux-pro-max/SKILL.md` (plus `C:\dev\ai\skills\` such as `anti-ai-slop-ui`, `bahasa-skills-main`, `humanizer-indonesia-main`, `clean-code`, `ui-ux-pro-max`, `atomic-delivery`).

## Non-negotiable guardrails

- **Secrets & DB:** Never read, print, or modify `.env.local`. Never reset/reseed the database or edit already-applied migrations. All schema, grant, function, and policy changes must be **append-only Drizzle migrations** applied via `pnpm db:migrate`. Supabase MCP (when available) is strictly read-only. Never introduce an auth bypass or use real owner data as a test fixture.
- **Git & local artifacts:** Preserve unrelated user changes. Never commit `ui-references/` or `test-results/`. Do not push without explicit authorization.
- **Data semantics:** Only `time_blocks` represent actual activity (`uniqueMinutes` is primary; overlaps are not double-counted). Browser-local agenda checkmarks and focus timers reset Mondays at 00:00 in user timezone and never feed metrics or DB writes. Weekly Scheduler has no date-specific exceptions. Project completion derives from `project_columns.is_done`. Job Tracker uses relaxed optional inputs (`"-"` fallback) while rejecting unsafe URI schemes.
- **UI contracts:** Full-width desktop, 65–80% neutral/frosted glass, deliberate dark mode, white text on dark tones (`#3B5808`, `#C51B62`, `#09646B`, `#5232C9`, `#1746B5`, `#9E3E0B`, `#3F2A6E`), floating shadow controls without permanent borders, opaque frosted overlays/drawers, transparent navbar, and shared `Input`/`Field`/`Select`. Logo is `src/app/icon.svg` (three-petal flow symbol, not an F).
- **Architecture:** All app source lives under `src/` (`app/`, `client/`, `components/`, `styles/`, `server/`, `shared/`, `types/`). Keep pure domain rules in `shared/` or `server/modules/*/rules.ts`, persistence in repositories with `withUser()` transaction-local `app.user_id` RLS, and auth/origin/rate-limit checks in `src/server/http/handler.ts`.
- **Closeout order:** Update owning docs (`docs/progres.md`, PRD, handbook/AGENTS as needed) → scoped local commit without push → refresh Codebase Memory MCP index and report actual gaps honestly.
- **Communication:** Keep final replies short, simple, and summarized clearly.
