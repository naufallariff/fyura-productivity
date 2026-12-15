# Fyura Productivity MCP — local acceptance contract

Status: integrated in the main workspace, 13 December 2026; real two-account database E2E blocked. The source adapter started at origin/main 92ecde1; integration uses branch `fix/ui-taste-and-charts`. For setup and daily operation, read the [AI agents user guide](agents-guide.md).

The local stdio process forwards only an allowlisted set of operations to the existing Fyura HTTP API. Its session credential comes from the process environment, never tool arguments or files. The API remains responsible for verified NextAuth identity, allowlist, origin/rate limits, service validation and per-owner RLS. No direct database access or auth bypass is added.

Acceptance slices, before implementation:

1. Given a local configured origin and session, MCP discovery exposes projects/cards, recurring weekly slots, applications/statuses and columns/categories. Reads return IDs, pagination and UI links. Unknown operations, unknown fields, unsafe origins, missing credentials and API unauthorized responses fail safely without printing credentials.
2. Given explicit UUID targets, create/update cards, move cards using the existing transactional move endpoint, create/update recurring slots and applications/status changes use existing schemas/services. Names are search terms only; mutations require IDs and never guess ambiguous names. A timezone mismatch fails before writing. Overlaps warn but may save, matching the UI, including Sunday overnight overlap.
3. Given a mutation request ID, repeated concurrent requests with identical input share one attempt; reuse with different input fails. Network uncertainty is retained for that process and never automatically retried. Retry after restart is explicitly unsupported; reconcile reads before a new mutation ID.

Tests: MCP SDK client against linked transport and synthetic HTTP boundary; local stdio subprocess smoke; targeted then full offline tests, typecheck, lint and build at final checkpoint. Real NextAuth/PostgreSQL two-account E2E requires an authorized isolated application fixture; synthetic boundary evidence cannot replace it. No owner fixtures or secret files may be used. The original adapter batch had no UI; the subsequent Settings batch adds static content tests and browser evidence in `docs/progres.md`. No production load test: local adapter only; no performance claim.

## Settings acceptance contract (13 December 2026)

Given a signed-in user, Settings > AI agents provides a credential-free stdio client template, exact supported tools, recommended approval rules, per-user process separation and a verification checklist. No credential input, session extraction, persistence, connection probe or account data request is introduced. The guide states Not verified until the user verifies in their client; it cannot assert a live connection. Public Foundation keeps its existing three preview tabs. Tests render the guide to check privacy boundaries and actionable verification; existing MCP tests cover authenticated transport behavior. Browser verification is separate from static rendering. No schema/auth changes or new network endpoint.

Settings does not save connection preferences: installation paths and trusted origin are configured in the local client. The example omits the session variable intentionally; it must be supplied by private process environment inheritance or client-specific secret injection. No server-enforced read-only mode exists; approval rules belong to the client. Disconnect by stopping the process and removing its private environment; this does not revoke the account session. Direct remote client integration is unsupported because the adapter exposes only stdio, without an HTTP endpoint or MCP OAuth credential lifecycle. Adding a remote transport is separate work.

## Connection and usage

Restore with `pnpm install --frozen-lockfile` (authorized for this batch). Start the existing Fyura app separately with its normal approved configuration. MCP does not start the app, load environment files, provision accounts or connect directly to PostgreSQL.

For a local stdio client, use the absolute Node executable, project working directory, and arguments `--import tsx src/server/mcp/stdio.ts`. Alternatively run `pnpm mcp` in this repository. The absolute-path example supplies TSX_TSCONFIG_PATH so application aliases also resolve outside the project directory (adjust paths):

```json
{
  "mcpServers": {
    "fyura-productivity": {
      "command": "C:/dev/tools/node/node.exe",
      "env": {
        "TSX_TSCONFIG_PATH": "C:/dev/apps/personal/fyura-productivity/tsconfig.json"
      },
      "args": [
        "--import",
        "file:///C:/dev/apps/personal/fyura-productivity/node_modules/tsx/dist/loader.mjs",
        "C:/dev/apps/personal/fyura-productivity/src/server/mcp/stdio.ts"
      ]
    }
  }
}
```

Supply `FYURA_MCP_ORIGIN` (default `http://localhost:3000`, matching the app's APP_URL origin) and `FYURA_MCP_SESSION_COOKIE` through the client's private process environment. The latter is a signed-in account's Cookie header value, including names and all chunks where applicable. Never put its actual value in checked-in config, prompts, command lines or logs. No database URL, arbitrary account ID or API key is accepted. Missing cookie prevents startup. Expired/revoked sessions fail through existing NextAuth/allowlist checks; sign in again and replace the private environment value. Automatic renewal is not provided. Live client credential injection was not configured or inspected by this batch.

Only HTTPS or loopback HTTP is accepted and redirects are rejected. Configure only a trusted origin. This server has no listening port. The [official SDK transport guide](https://github.com/modelcontextprotocol/typescript-sdk/blob/1.32.2/docs/server.md) recommends stdio for local process-spawned clients and Streamable HTTP for remote servers; stdio fits this machine-local task. [Zod input JSON Schema conversion](https://zod.dev/json-schema) supplies discovery before transformations.

Tools:

- `fyura_describe`: account timezone and exact input schemas for all supported mutations.
- `fyura_read`: projects, project-columns, project-tasks, weekly-schedule, categories, job-applications and job-statuses; UUID get or cursor pagination, search and domain filters. Search is case-insensitive **within the current page**; continue nextCursor even if filtered items are empty. Invalid resource-specific filters fail at the API. Names may match multiple IDs: select explicitly before changes.
- `fyura_change`: `requestId`, `action`, and domain `input`. Actions are create_card, update_card, move_card, create_slot, update_slot, create_application, update_application. Updates use `{id,changes}`; slots also require timezone. Move uses `{projectId,taskId,columnId,beforeId:null|UUID}` and the existing transactional move endpoint. Application `changes.status` retains the existing timeline transaction.

Example prompts:

- “Find projects matching Website, follow every page, then list columns/cards for the project UUID I select.”
- “Create Draft onboarding in this project/column UUID, position 0, request ID onboarding-1.”
- “Show my timezone and Monday slots; create Reading 09:00–09:30 in that timezone and report overlaps.”
- “Find applications for Example Company; update my selected application UUID to Interview using request ID interview-1.”

Weekly times are Monday=1 through Sunday=7 and minutes since midnight, with endDayOffset=1 for overnight. They recur in account wall time: no implicit zone conversion or dated exceptions. Shared findOverlaps handles overnight/week wrap; previews are advisory and may race another client. API duration validation stays authoritative. Links target existing module pages; no record deep links are invented.

The retry ledger retains at most 1,000 attempts for the process lifetime. Concurrent identical IDs share one result; different input with the same ID fails. Failed/uncertain attempts are retained and never automatically retried. This is not durable exactly-once delivery: after restart, another client, or a changed request ID, reconcile reads first. Existing last-write patch semantics remain; no new optimistic concurrency guarantee.

## Verification ledger

Main-workspace Settings checkpoint after owner-authorized frozen dependency restore: 140 tests / 36 files PASS (including 15 MCP tests and real stdio child with synthetic credentials), typecheck PASS, lint PASS with three existing warnings. Production build from isolated Git source `0ec5f3b` with public CI placeholders PASS, 52 generated pages. No private environment file was copied or loaded. An initial build with an external dependency junction failed Turbopack root resolution; offline frozen restore inside the isolated root resolved it without source changes. package.json and lockfile stayed unchanged. Browser Settings evidence is in `docs/progres.md`; live client credentials and real two-owner database behavior remain unverified. The audit below is the source batch's receipt, not a new audit run.

Windows, pnpm 12.18.0, SDK initially 1.26.0 then upgraded to 1.32.2 after dependency audit. MCP transitive cross-spawn and @hono/node-server refreshed within SDK-supported ranges; all new MCP-path advisories closed. Remaining production audit: one high and four moderate advisories in existing Sentry glob/minimatch paths, outside this batch; audit exit 1 is recorded, not PASS. Contract before code. Discovery/auth: 3 RED (missing registration/config validation) → GREEN. Mutations/retry/timezone: 7 additional RED → 10 GREEN. Contract discovery: 1 RED (missing tool) → 15 total GREEN including negative/stdio cases. Targeted command: `node node_modules/vitest/vitest.mjs run tests/mcp.test.ts`.

The official SDK client initializes a real stdio child; linked transports exercise seven mutation actions with synthetic HTTP responses. Cases include 401/403/404 propagation, unsafe URL/owner assignment/name targets, uncertainty, request-ID collision/concurrency, timezone mismatch, merged duration and Sunday overnight overlap. Synthetic denial responses do not prove PostgreSQL isolation or full login. Final full checkpoint is in `docs/progres.md`. Initial build failed on absent environment keys; repeat uses only public CI placeholders from `.github/workflows/ci.yml`.

Real two-account PostgreSQL/NextAuth E2E is BLOCKED. No postgres/initdb/pg_ctl/psql/docker/podman executable was found in PATH, PostgreSQL/Docker Windows service was absent, and no local 5432 listener was found. The opt-in database fixture suite needs runtime/migration connections to an already migrated isolated DB. No system tooling was installed or external accounts created. Next: provision an authorized disposable PostgreSQL instance, apply append-only migrations through the project migration command with test-only environment injection, then run real two-owner fixtures and MCP against that isolated app. OAuth browser session issuance remains unverified.

Original adapter batch: browser/a11y/load N/A because it changed no UI or deployed listener and made no performance claim. Settings browser checks are recorded separately in `docs/progres.md`. No schema/migration changes, owner fixture writes, or secret persistence. The owner has authorized pushing the integration branch; this does not authorize deployment or prove production readiness.
