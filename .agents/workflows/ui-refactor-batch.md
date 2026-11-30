# UI refactor batch workflow

Use when implementing or refining a UI component, page, or interaction batch.

## 1. Confirm scope & context

- Read `AGENTS.md`, `docs/progres.md`, the relevant PRD section, `docs/product-persona.md`, `docs/frontend/DESIGN.md`, `.agents/rules/ui-design.md`, and `docs/backend/README.md`.
- Inspect the owning component, client API helper, and shared model before editing. Apply `.agents/skills/ui-ux-pro-max/SKILL.md` and `.agents/skills/clean-code/SKILL.md`.

## 2. Implement smallest complete batch

- Keep domain/layout logic in `src/shared/<module>/model.ts` and HTTP calls in `src/client/`.
- Reuse `Input`, `Field`, `Select`, `Button`, `Panel`, and `Dialog` (or right-side drawer where specified). Keep opaque frosted overlays, transparent navbar, floating controls, readable light/dark text-background pairs, keyboard access, and reduced-motion support.
- For frequent drag/edit interactions, prefer optimistic local state + background queued persistence so UI/KPIs update immediately without blocking reloads.
- Consult `.agents/rules/performance.md` only for relevant rendering, payload, or interaction costs.

## 3. Verify & closeout

- Run focused checks (`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` as relevant) and inspect UI behavior honestly; never claim mocked/unauthenticated checks as live OAuth/DB receipts.
- **Required closeout order:**
  1. Update owning docs (`docs/progres.md`, `docs/product-requirement-document.md`, `docs/frontend/DESIGN.md` / `docs/product-persona.md` as applicable).
  2. Review `git status` and commit only the intended batch locally (no push without authorization; never commit `ui-references/` or `test-results/`).
  3. Refresh Codebase Memory MCP (`index_repository`) after commit and report any gaps.
