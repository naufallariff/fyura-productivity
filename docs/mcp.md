# Fyura Productivity MCP — local acceptance contract

Status: integrated in the main workspace, 13 December 2026; real two-account database E2E blocked. The source adapter started at origin/main 92ecde1; integration uses branch `fix/ui-taste-and-charts`. For setup and daily operation, read the [AI agents user guide](agents-guide.md).

The local stdio process forwards only allowlisted operations to Fyura. The new local-only paired mode uses an app-issued credential protected by Windows DPAPI and a dedicated agent RPC boundary; legacy explicitly injected session mode remains compatible. Tokens never enter tool arguments, browser UI, plaintext config or logs. Existing browser NextAuth/Origin checks stay unchanged; both paths retain domain validation and per-owner RLS. No direct MCP database access or auth bypass is added.

## Paired authentication: implemented locally, not released

Owner approved source/auth/local tests separately on 14 December (item33 e300 Version16). See [the pairing/security/budget contract](agent-auth.md). Run `pnpm mcp:pair --origin <trusted-origin> --profile codex-orca` (or `agy`), open the printed public approval URL, sign in normally, compare the fingerprint and explicitly select read-only or read+seven writes. The temporary callback binds only 127.0.0.1, expires after five minutes and makes no polling calls. A 60-second one-use code is PKCE-bound to the approved owner, scopes and exact callback; browser approval never receives the bearer. CLI redemption saves it under DPAPI CurrentUser, keyed by origin+profile. No cookie extraction or pasted secret is required.

Paired credentials last seven days, have hashed server verifiers, and are checked for scope/expiry/revocation on every agent RPC. Settings lists/revokes grants; logout revokes the account's codes/grants when the feature is enabled. Accepted in-flight work may finish after revocation. No refresh daemon, provider-general OAuth server, CORS wildcard, new Google scope or Google call per operation is added. Existing web APIs continue requiring their session/Origin contract; the new `/api/agent/rpc` accepts only the supported read resources and seven existing mutation paths. Native read-only allowlists remain separate from server-enforced credential scopes.

Migration `0014_agent_pairing.sql` is generated but NOT applied. `AGENT_PAIRING_ENABLED` defaults to `0`; enabling requires a reviewed isolated DB/migration and separate live release approval. Global native production origins and two-read-tool allowlists are preserved by the single writer for item34; process-only local test overrides enabled `fyura_change` against synthetic data only. Codex profile is `codex-orca`, AGY profile `agy`. The minimal maintenance launcher now delegates to root source/DPAPI instead of requiring a legacy cookie; source fails closed if not paired.

Actual local evidence: native Codex process-scoped override and AGY ACP session-scoped MCP server each performed exactly one describe and one synthetic create_application, with separate actual Windows DPAPI credentials and real stdio transport. Source `tests/agent-local-flow.test.ts` also exercises PKCE redemption -> DPAPI -> stdio -> HTTP read/write using a synthetic in-memory authorization/domain fixture. These do NOT prove real login-browser approval, applied migration, PostgreSQL two-user RLS or production access. Receipt: `C:/dev/ai/maintenance/fyura-mcp/native-auth-local.json`; initial native failures below remain historical. No production data was read/written for this feature.

Acceptance slices, before implementation:

1. Given a local configured origin and session, MCP discovery exposes projects/cards, recurring weekly slots, applications/statuses and columns/categories. Reads return IDs, pagination and UI links. Unknown operations, unknown fields, unsafe origins, missing credentials and API unauthorized responses fail safely without printing credentials.
2. Given explicit UUID targets, create/update cards, move cards using the existing transactional move endpoint, create/update recurring slots and applications/status changes use existing schemas/services. Names are search terms only; mutations require IDs and never guess ambiguous names. A timezone mismatch fails before writing. Overlaps warn but may save, matching the UI, including Sunday overnight overlap.
3. Given a mutation request ID, repeated concurrent requests with identical input share one attempt; reuse with different input fails. Network uncertainty is retained for that process and never automatically retried. Retry after restart is explicitly unsupported; reconcile reads before a new mutation ID.

Tests: MCP SDK client against linked transport and synthetic HTTP boundary; local stdio subprocess smoke; targeted then full offline tests, typecheck, lint and build at final checkpoint. Real NextAuth/PostgreSQL two-account E2E requires an authorized isolated application fixture; synthetic boundary evidence cannot replace it. No owner fixtures or secret files may be used. The original adapter batch had no UI; the subsequent Settings batch adds static content tests and browser evidence in `docs/progres.md`. No production load test: local adapter only; no performance claim.

## Historical Settings acceptance contract (13 December 2026)

Given a signed-in user, Settings > AI agents provides a credential-free stdio client template, exact supported tools, recommended approval rules, per-user process separation and a verification checklist. No credential input, session extraction, persistence, connection probe or account data request is introduced. The guide states Not verified until the user verifies in their client; it cannot assert a live connection. Public Foundation keeps its existing three preview tabs. Tests render the guide to check privacy boundaries and actionable verification; existing MCP tests cover authenticated transport behavior. Browser verification is separate from static rendering. No schema/auth changes or new network endpoint.

Settings does not save connection preferences: installation paths and trusted origin are configured in the local client. The example omits the session variable intentionally; it must be supplied by private process environment inheritance or client-specific secret injection. No server-enforced read-only mode exists; approval rules belong to the client. Disconnect by stopping the process and removing its private environment; this does not revoke the account session. Direct remote client integration is unsupported because the adapter exposes only stdio, without an HTTP endpoint or MCP OAuth credential lifecycle. Adding a remote transport is separate work.

## Connection and usage

### Native client configuration (14 December 2026)

Historical initial configuration receipt, before the paired-auth implementation above. Production authentication remains unverified; newer local synthetic success is recorded separately, not substituted for live evidence.

Canonical root: `C:/dev/apps/personal/fyura-productivity`, observed branch `fix/ui-taste-and-charts` at `ceae89e`. Linked checkout `C:/dev/worktrees/fyura-productivity/productivity-mcp`, branch `feat/productivity-mcp` at `92ecde1`, shares the repository but has no MCP implementation. The original source commit `9aa1bdd` remains on `naufallariff/fyura-mcp`; its integrated equivalent is `8cf5aec` in the main root. No transplant, worktree removal or branch switch is needed.

GitHub PR [#14](https://github.com/naufallariff/fyura-productivity/pull/14) merged head `56828f3` into remote `main` commit `48613e5`, including MCP and Settings; its Vercel status is successful. Local remote-tracking refs were stale at audit. Public GET of the production dashboard redirects to `/login`; unauthenticated project/profile API reads return 401. None of those observations identifies the exact SHA served by the production alias, proves authenticated data access, or includes the later local Job Sheets/table commit `ceae89e`.

Owner-approved native entries use `C:/dev/ai/maintenance/fyura-mcp/launch.py`, executed by existing `C:/dev/tools/Python315/python.exe`. The minimal launcher fixes cwd to the canonical root and invokes existing `C:/dev/tools/node/node.exe --import file:///C:/dev/apps/personal/fyura-productivity/node_modules/tsx/dist/loader.mjs C:/dev/apps/personal/fyura-productivity/src/server/mcp/stdio.ts`. It sets only nonsecret origin/TSX path, inherits its own client's environment, and fails closed with `FYURA_AUTH_REQUIRED` before starting source or calling the API when the private session variable is absent. It never reads a credential store, browser cookie or `.env` file, and implements no alternate MCP server or authentication.

- Codex active account config: `C:/Users/fyuraa/AppData/Roaming/orca/codex-accounts/2e28366e-99f8-4445-9b5e-a1695b35643a/home/config.toml`, entry `mcp_servers.fyura-productivity`; `cwd` points to the main root; `env_vars` names `FYURA_MCP_SESSION_COOKIE` without storing its value.
- AGY config: `C:/Users/fyuraa/.gemini/config/mcp_config.json`, entry `mcpServers.fyura-productivity`; the launcher establishes cwd. This entry contains only public launch settings; legitimate private environment inheritance has not been established.
- Both entries expose only `fyura_describe` and `fyura_read`. Origin: `https://fyura-productivity.vercel.app`; `TSX_TSCONFIG_PATH`: `C:/dev/apps/personal/fyura-productivity/tsconfig.json`. The source server still implements `fyura_change`, but native client allowlists exclude it.
- Single global catalog: `C:/dev/ai/manifests/mcp-catalog.json`; registry metadata does not automatically configure every account/client or share authentication.

Actual bounded native results: Codex configuration/preservation checks passed, but app-server initialize/status discovery timed out and no read was attempted; discovery/auth status remains unverified. AGY attempted one native `fyura_describe`, which failed during stdio initialization with `FYURA_AUTH_REQUIRED`; no successful discovery or API read occurred. No mutation was tested. Machine receipt: `C:/dev/ai/maintenance/fyura-mcp/receipt.md`, sanitized per-client JSON beside it. The existing historical test receipts below are not new native read evidence.

Authentication remains blocked. The existing adapter has no app-issued scoped/revocable agent credential, OAuth flow or session renewal. If a client already has a legitimate private session environment, it may inherit it without displaying/storing the value; current verification did not establish that path. Do not ask an agent/user to paste a browser cookie, extract one, disable NextAuth/origin/RLS, or copy credentials between clients. A future app-issued credential design requires separate owner review; options and acceptance criteria are in the machine receipt, not implemented in this batch.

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
