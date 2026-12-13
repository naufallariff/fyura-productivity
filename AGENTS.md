# Fyura Workspace — Agent Guide

## Project state & checkpoint (13 December 2026)

Fyura is a personal Next.js App Router, TypeScript, PostgreSQL, and Drizzle workspace. The active scope includes Foundation and Account, Dashboard, Weekly Scheduler, Daily Tracker, Project Tracker, Job Tracker, Personal Finance, Notes, Private Room, Gmail, and Calendar. See the PRD for scope and behavior. The current release branch is `fix/ui-taste-and-charts`.

- **Latest verified receipts:** Adaptive tables and Job Sheets passed 168 offline tests in 42 files, TypeScript, lint (three existing warnings), and an isolated 53-page production build. Migration `0013` was applied through the official runner. Earlier GitHub CI passed 123 tests. Read Progress for live read/reconciliation evidence and remaining release checks.
- **Open release checks:** authenticated Google OAuth and connected-module preview smoke, fresh two-user RLS/CRUD verification, and deployment configuration verification. Push and deploy only with owner authorization.

Start new sessions by reading [docs/progres.md](docs/progres.md) and the owning docs below, then re-check `git status` and actual source.

## Read by task

- Progress & handoff: [docs/progres.md](docs/progres.md)
- AI agents setup & usage: [docs/agents-guide.md](docs/agents-guide.md); technical MCP contract: [docs/mcp.md](docs/mcp.md)
- Job Sheets sync and adaptive tables: [docs/job-sheets-and-adaptive-tables.md](docs/job-sheets-and-adaptive-tables.md)
- Product behavior & scope: [docs/product-requirement-document.md](docs/product-requirement-document.md)
- Visual preferences & spec: [docs/product-persona.md](docs/product-persona.md) & [docs/frontend/DESIGN.md](docs/frontend/DESIGN.md)
- Backend, API, schema & migrations: [docs/backend/README.md](docs/backend/README.md)
- Workflows & rules: `.agents/workflows/` & `.agents/rules/`
- Skills policy: `.agents/skills/` is strictly for **internal, project-specific skills** unique to this repository. For general-purpose skills (UI/anti-slop design, clean code, copywriting, Indonesian language/humanizer, social/marketing, etc.), browse and load from `C:\dev\ai\skills` according to task needs (always allowed).
  - Project defaults: `.agents/skills/clean-code/SKILL.md` and `.agents/skills/ui-ux-pro-max/SKILL.md` (plus `C:\dev\ai\skills\` such as `anti-ai-slop-ui`, `bahasa-skills-main`, `humanizer-indonesia-main`, `clean-code`, `ui-ux-pro-max`, `atomic-delivery`).

## Non-negotiable guardrails

- **Secrets & DB:** Never read, print, or modify `.env.local`. Never reset/reseed the database or edit already-applied migrations. All schema, grant, function, and policy changes must be **append-only Drizzle migrations** applied via `pnpm db:migrate`. Supabase MCP (when available) is strictly read-only. Never introduce an auth bypass or use real owner data as a test fixture.
- **Git & local artifacts:** Preserve unrelated user changes. Never commit `ui-references/` or `test-results/`. Do not push without explicit authorization.
- **Data semantics:** Only `time_blocks` represent actual activity. Unique minutes merge overlaps and exclude Night Sleep, which is reported separately. Browser-local agenda checkmarks feed routine and habit reports only. Checkmarks and focus timer state reset Mondays at 00:00 in the user's timezone and stay out of the database and activity metrics. Weekly Scheduler has no date-specific exceptions. Project completion derives from `project_columns.is_done`. Job Tracker uses relaxed optional inputs (`"-"` fallback) while rejecting unsafe URI schemes.
- **UI contracts:** Full-width desktop, 65–80% neutral/frosted glass, deliberate dark mode, white text on dark tones (`#3B5808`, `#C51B62`, `#09646B`, `#5232C9`, `#1746B5`, `#9E3E0B`, `#3F2A6E`), floating shadow controls without permanent borders, opaque frosted overlays/drawers, transparent navbar, and shared `Input`/`Field`/`Select`. Logo is `src/app/icon.svg` (three-petal flow symbol, not an F).
- **Architecture:** All app source lives under `src/` (`app/`, `client/`, `components/`, `styles/`, `server/`, `shared/`, `types/`). Keep pure domain rules in `shared/` or `server/modules/*/rules.ts`, persistence in repositories with `withUser()` transaction-local `app.user_id` RLS, and auth/origin/rate-limit checks in `src/server/http/handler.ts`.
- **Closeout order:** Update owning docs, commit the scoped change, and refresh Codebase Memory MCP if available. Push or open a PR when the owner requests it.
- **Communication:** Keep final replies short, simple, and summarized clearly.
