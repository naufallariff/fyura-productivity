---
trigger: glob
globs: "src/server/**/*.ts, src/shared/**/*.ts, src/app/api/**/*.ts, src/server/modules/**/*.ts, src/proxy.ts, next.config.ts, drizzle/**/*.sql"
---

# Architecture and security contracts

Treat these as existing project security intent to preserve and verify, not as a claim that every path has been re-audited in the current working tree.

- Keep domain rules pure. Keep orchestration, persistence, validation, transport, and UI concerns at separate boundaries.
- Authenticate every protected server action and route handler. Validate untrusted input at the boundary with the repository's strict Zod schemas and return stable, typed errors/results.
- Scope user-owned Drizzle operations to the authenticated user and the transaction-local `app.user_id` context. New user-owned tables need owner-aware foreign keys, `ENABLE ROW LEVEL SECURITY`, `FORCE ROW LEVEL SECURITY`, an owner policy, and restricted grants consistent with the existing baseline.
- Preserve the narrow sign-in bootstrap and least-privilege runtime/migration roles. Preserve transaction-pooler compatibility (`prepare: false` where the existing driver requires it).
- Parameterize SQL. Escape literal `LIKE` wildcards. Validate user-provided URLs against the domain's HTTPS policy.
- Preserve the per-request CSP nonce, defensive response headers, and timing-safe cron authorization path.
- Rich text must use the shared editor contract and server-side `sanitizeHtml()` whitelist. Sanitize before storage and rendering; preserve legacy plain-text behavior and CSP compatibility.
- Use the existing AES-256-GCM column cipher when a new field requires application-layer encryption. Keep key-version transitions backward-readable.
- Keep Private Space behind its PIN session guard. Exclude private data from shared caches and logs; use `no-store` for sensitive responses.
- Add append-only migrations. Do not rewrite or delete migration source files to reset a database. Verify tenant ownership, RLS, and failure/rollback behavior when changing those boundaries.
