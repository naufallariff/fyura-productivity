# UI refactor batch workflow

Use when implementing one component, component group, or page from the current approved design. Foundation already exists; do not restart it or restore deleted legacy UI.

## 1. Confirm scope and context

- Read the current checkpoint in `AGENTS.md`, `docs/progres.md`, the relevant PRD section, `docs/product-persona.md`, `docs/frontend/DESIGN.md`, and `.agents/rules/ui-design.md`. Read `docs/backend/README.md` for the API contract.
- Identify the exact route/component batch and the behavior/API that already exists. List uncertainty that affects interaction or data representation.
- Inspect the latest owner-approved screenshots and relevant `ui-references/` images at usable size. Consult FigCraft as a rough sketch when available/useful; it is not a binding layout and its unavailability does not block approved creative work. Do not recreate deleted UI from memory.

## 2. Reconcile design evidence

- Compare structure, hierarchy, controls, density, responsive behavior, and interactions between FigCraft and reference images.
- The latest owner review and approved creative compositions supply visual direction. FigCraft is rough context only. Ask if uncertainty changes product behavior, data hierarchy or a durable data contract; resolve routine visual composition through the approved creative direction and persona.
- Turn the agreed design into a small component inventory, responsibilities, states, and acceptance conditions.

## 3. Implement smallest complete batch

- Build or refine the smallest useful component first, then compose it into the larger section/page. Keep component boundaries aligned with behavior and ownership, not arbitrary visual fragments.
- Use the ready backend/API contract. Keep data fetching and mutation boundaries consistent with the repository's Next.js patterns.
- Use shared tokens, controls, select/dropdown, and search patterns. Keep the implementation responsive, keyboard accessible, and reduced-motion safe.
- Check `.agents/rules/performance.md` only for relevant list size, payload, rendering, caching, or interaction costs.

## 4. Verify and finish

- Compare the result with the inspected design at the relevant sizes and verify the changed interactions.
- Run focused checks for this batch and direct dependencies; do not repeat unrelated successful checks.
- Update `docs/progres.md`, the owning frontend/backend document and PRD delivery checkpoint with the actual completed work, focused verification, remaining gaps and next batch. Update AGENTS checkpoint when the overall continuation point or owner decision changes. Keep records current rather than adding competing status files.
- Close with the components/page completed and remaining work. Do not describe public studio checks as authenticated OAuth/form verification.

## Required batch closeout

The owner requires this order after finishing each authorized batch:

1. Update the owning status documents (PRD, frontend/backend handbook and AGENTS checkpoint as applicable) with the implementation, actual verification, pending migrations and remaining work.
2. Review and commit the batch changes. Preserve unrelated user changes/deletions and stage only the intended scope; do not push unless authorized.
3. Refresh the repository's Codebase Memory MCP index after the commit, wait for completion and report any material coverage gaps. This refers to the codebase index, not personal Codex memory.

If a step is blocked, state the exact remaining step; never claim a commit, migration or index refresh succeeded without tool evidence.

## Historical continuation - before Job delivery

Weekly pocket notes are owner-approved; preserve them. Daily now has an authenticated today-first calendar, API CRUD/metrics, category quick-add/manager and local timer/agenda checks. Drag creation/move/resize opens a form before saving; keyboard/tap entry is always available. Daily implementation is complete and optional visual review does not block later modules. Project Tracker is implemented; continue Job Tracker and Dashboard last. Preserve opaque frosted overlays, transparent navbar, floating controls, circular avatars and ignored/untracked `ui-references/`. There are no date exceptions. Unique elapsed time is primary; local timer/checkmarks never create time blocks. See DESIGN for actual verification and open gaps.

Keep the approved creative hero and companion, full-width layout, balanced neutral/frost surfaces, reference-palette backdrop, deliberate dark mode and lime/deep-pink accents. Deep pink uses white text. Nested controls/keycaps own their foreground/background pair. Reuse shared `Input`/`Select`/`Field`; verify keyboard operation, alignment, actual compiled blur and contrast in light/dark modes. The logo is an abstract brand mark from `src/app/icon.svg`, not an F glyph. FigCraft is rough context only.

## Historical Project-to-Job handoff

- Project implementation checkpoint: `090ad0d`, branch `refactor/v2-ui-architecture`. Its post-commit Codebase Memory refresh succeeded; index was ready with four historical SQL files partially parsed. No push occurred. Recheck Git/server/session rather than treating this receipt as live state.
- Continue Job Tracker, Dashboard last. Preserve Foundation, Weekly, Daily and Project. Optional visual review of completed modules must not block continuation.
- Read PRD 4.5 for the prepared unanswered decisions and PRD 10 for the current new-chat prompt. Inspect Job source/schema/services/API/callers and the actual import source before asking; preserve existing contracts and do not treat recommendations as approvals.
- Inspect Job FigCraft node 10259 and relevant available local images before UI implementation. No fresh Job visual inspection is claimed by this handoff. Keep balanced card spacing and explicit light/dark foreground/background pairs, including nested controls and secondary text.
- If localhost/browser is unavailable, continue independent source/design/implementation work and record verification limits. Resolve only the decisions that affect the pending behavior/data; do not pause unrelated work. Never bypass authentication or present fixtures as real-account verification.
- Do not auto-import records, invent history, silently reschedule follow-ups or send messages. Import requires actual source mapping and duplicate handling. Keep the env-file/reset/migration/reference-file guardrails and the required documentation -> commit without push -> completed codebase-index refresh order.

## Current continuation - 29 November 2026

Foundation, Weekly, Daily, Project and Job Tracker are implemented. Preserve them; Dashboard is next and last. Optional visual reviews are not gates. Job source is at authenticated `/jobs`; PRD 4.5 records settled owner decisions. Inspect source drift rather than rebuilding models.

Job supports manual CRUD/archive/restore, table/board, configurable stages/classifications/order, review/confirmation with effective dates, timeline corrections and performed follow-ups. Salary stays text; URL overview is local host/path. No import/invented history/messages. Standard stages initialize only on explicit request. Removing choices preserves records; renaming preserves event snapshots. Follow-ups retain previous events and replace/clear the next schedule without erasing the application stage.

Append-only Drizzle 0006 was applied after explicit owner permission for internal credential loading and project/ledger preflight. It adds job_statuses with forced RLS, owner policy and restricted grants. Read-only metadata confirms seven ledger entries and security configuration. No application/status seeds or live fixture writes. Never manually inspect/change .env.local, reset/reseed or rewrite migrations. The narrow 0006 authorization does not authorize the previously rejected DB-smoke loader.

Verification: 24 offline tests, typecheck/focused lint and isolated mocked-API Chrome checks for core flows/table/board light/dark at 375-1920px. These are not authenticated/live write receipts. Next listens on 3000, but HTTP/browser could not connect; reverify server/session next time. FigCraft Job 10259 unavailable (7979 attachment refused); local palette/glass references inspected. Live CRUD/RLS, OAuth, production build, full accessibility/device profiling remain unverified.

Preserve full-width liquid glass, floating controls, opaque frosted overlays, transparent navbar, balanced spacing and local text/background pairs. Never commit ui-references/test-results. Keep backend/API ready before UI, test direct dependencies and build Dashboard from source metrics; browser-only timer/checkmarks are not actual activity.

Required closeout order remains: owning docs -> scoped commit without push -> Codebase Memory refresh after commit, wait for completion and report actual gaps. Find the Job commit via git log; prior Project checkpoint is 090ad0d and handoff 8126f7b.
