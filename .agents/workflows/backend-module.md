# Backend module workflow

Use when adding or modifying server schemas, repositories, services, API routes, or Drizzle migrations.

## 1. Understand

- Read `AGENTS.md`, `docs/progres.md`, the relevant PRD section, `docs/backend/README.md`, and `.agents/rules/architecture-security.md`.
- Inspect existing `src/server/db/schema.ts`, `src/server/modules/<module>/`, `src/app/api/`, and callers before changing contracts.

## 2. Design & implement

- Keep pure rules in `rules.ts`/`metrics.ts`, typed Drizzle SQL in `repository.ts` (receiving `tx` and `userId`), transaction boundaries in `service.ts` via `withUser(userId, ...)`, and HTTP auth/origin/rate-limit checks in `src/server/http/handler.ts`.
- Reject unknown fields with `.strict()` Zod schemas; never allow owner/ID/timestamp spoofing.
- All database changes (tables, constraints, grants, functions, policies, indexes) must be **append-only Drizzle migrations** (`pnpm db:generate`, inspect SQL + hand-maintained security SQL, apply via `pnpm db:migrate`). Never reset DB, edit applied migrations, apply DDL via MCP, or read/modify `.env.local`.
- Consult `.agents/rules/performance.md` when query shape or index coverage warrants it.

## 3. Verify & closeout

- Run focused unit/contract tests (`pnpm test`), `pnpm typecheck`, `pnpm lint`, and `pnpm build` as relevant. Clearly distinguish mocked/offline tests from live DB/RLS checks.
- **Required closeout order:**
  1. Update owning docs (`docs/progres.md`, `docs/backend/README.md`, PRD/AGENTS as applicable).
  2. Review `git status` and commit only the intended batch locally (no push without authorization).
  3. Refresh Codebase Memory MCP (`index_repository`) after commit and report any gaps.
