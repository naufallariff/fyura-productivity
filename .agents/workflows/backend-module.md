# Backend module workflow

Use for a new or refactored module whose persistence or server contract is in scope.

## 1. Understand

- Read the current checkpoint in `AGENTS.md`, `docs/progres.md`, the relevant PRD section, `docs/backend/README.md`, and `.agents/rules/architecture-security.md`. The shared model and CRUD APIs already exist; inspect them before proposing any redesign.
- Inspect schema, migrations, domain code, services, server actions/route handlers, tests, and callers for the target feature.
- Separate confirmed behavior, inferred behavior, and unresolved requirements. Ask about decisions that change stored data, ownership, status transitions, or public API behavior.

## 2. Design the contract

- Write a concise field/relationship/invariant map and identify which values are stored versus derived.
- Reconcile the proposal with existing records and map each source field. Preserve information unless the user agrees to omit it.
- Define authentication, ownership, validation, error, pagination, and transaction boundaries.
- Choose only the performance measures relevant to the data shape; consult `.agents/rules/performance.md`.
- For schema/API choices with lasting impact, present the proposed contract and trade-offs before implementation.

## 3. Implement a complete backend slice

- Implement domain rules, persistence access, service/use case, validation, and API/server action at their established boundaries.
- Add append-only migrations. New user-owned data must preserve the established RLS, owner-FK, and privilege model.
- Keep UI concerns out of backend modules. Do not add dependencies or speculative infrastructure without need.

## 4. Verify and close the batch

- Run focused checks for the changed behavior and direct dependencies only. Include security/data-boundary coverage where affected.
- Confirm migration generation matches the reviewed schema and that rollback/failure behavior is understood.
- Update `docs/progres.md`, `docs/backend/README.md` and the PRD checkpoint with changed contracts, focused evidence and remaining integration work. Update AGENTS when the continuation point changes. Continue within the authorized batch; hand off to UI only when its backend/API contract is ready.

## Required batch closeout

The owner requires this order after finishing each authorized batch:

1. Update the owning status documents (PRD, backend/frontend handbook and AGENTS checkpoint as applicable) with implementation, actual verification, pending migrations and remaining work.
2. Review and commit the batch changes. Preserve unrelated user changes/deletions and stage only the intended scope; do not push unless authorized.
3. Refresh the repository's Codebase Memory MCP index after the commit, wait for completion and report any material coverage gaps. This refers to the codebase index, not personal Codex memory.

If a step is blocked, state the exact remaining step; never claim a commit, migration or index refresh succeeded without tool evidence.

## Historical continuation - before Job delivery

All in-scope module CRUD APIs exist. Weekly pocket notes are approved, and Daily UI now uses existing time-block/category/summary/weekly APIs with no new schema or migration. Preserve applied migrations 0000–0005. Daily uses `uniqueMinutes` as primary; timer/checkmarks stay browser-only. Daily implementation is complete; its optional visual review does not gate continuation. Project UI and atomic initialization/order endpoints are implemented; next is Job Tracker, Dashboard last. Full OAuth and this batch's live write/RLS smoke remain unverified. The DB-smoke env-file loader was rejected by automatic approval review; do not retry it without explicit new authorization. Never reset the database or manually inspect/change `.env.local`.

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
