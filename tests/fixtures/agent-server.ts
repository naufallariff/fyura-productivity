// Test-only loopback HTTP fixture. No database, real account or app authentication bypass.
import { createServer } from "node:http";
import { randomUUID, createHash, randomBytes } from "node:crypto";
import { unlink } from "node:fs/promises";
import {
  createAgentAuthorization,
  type AgentGrant,
  type AgentPair,
  type AgentStore,
} from "../../src/server/modules/agents/authorization";
import { executeAgentRpc } from "../../src/server/modules/agents/rpc";
import { saveAgentCredential, credentialPath } from "../../src/server/mcp/credential-store";
import {
  applicationsCreate,
  applicationsPatch,
} from "../../src/server/modules/job-tracker/schemas";
import { tasksCreate, tasksPatch } from "../../src/server/modules/project-tracker/schemas";
import {
  scheduleItemsCreate,
  scheduleItemsPatch,
} from "../../src/server/modules/weekly-scheduler/schemas";
import { DomainError } from "../../src/server/core/errors";

export async function startAgentFixture(strictSmoke = false) {
  const owner = randomUUID(),
    pairs = new Map<string, AgentPair>(),
    grants = new Map<string, AgentGrant>();
  const records = new Map<string, { id: string; userId: string; [key: string]: unknown }>();
  const profiles: string[] = [];
  const calls: { path: string; method: string }[] = [];
  const store: AgentStore = {
    async issue(p) {
      pairs.set(p.codeHash, p);
    },
    async redeem(hash, challenge, callback, g, now) {
      const p = pairs.get(hash);
      if (!p || p.challenge !== challenge || p.callback !== callback || p.expiresAt <= now) return;
      pairs.delete(hash);
      const value = { ...g, userId: p.userId, name: p.name, canWrite: p.canWrite };
      grants.set(value.tokenHash, value);
      return value;
    },
    async lookup(h) {
      return grants.get(h);
    },
    async list(id) {
      return [...grants.values()].filter((g) => g.userId === id);
    },
    async revoke(id, key, now) {
      for (const g of grants.values()) if (g.userId === id && g.id === key) g.revokedAt = now;
    },
    async revokeAll(id, now) {
      for (const g of grants.values()) if (g.userId === id) g.revokedAt = now;
      for (const [k, p] of pairs) if (p.userId === id) pairs.delete(k);
    },
  };
  const authorization = createAgentAuthorization(store);
  let origin = "";
  const server = createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method !== "POST" || req.headers.origin !== origin)
        throw new DomainError("FORBIDDEN", "Fixture origin denied");
      let raw = "";
      for await (const chunk of req) {
        raw += String(chunk);
        if (raw.length > 65536) throw new DomainError("VALIDATION_FAILED", "Body too large");
      }
      const input = JSON.parse(raw);
      let data: unknown;
      if (req.url === "/api/agent/redeem") data = await authorization.redeem(input);
      else if (req.url === "/api/agent/rpc") {
        if (strictSmoke) {
          const read = input.method === "GET";
          if (
            (read && (input.path !== "me" || calls.some((c) => c.method === "GET"))) ||
            (!read &&
              (input.method !== "POST" ||
                input.path !== "job-applications" ||
                input.body?.company !== "Synthetic native smoke" ||
                calls.some((c) => c.method !== "GET")))
          )
            throw new DomainError("FORBIDDEN", "Native smoke operation budget exceeded");
        }
        calls.push({ path: input.path, method: input.method });
        const token = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
        data = await executeAgentRpc(token, input, {
          authenticate: (t, w) => authorization.authenticate(t, w),
          async allowOwner(id) {
            return id === owner;
          },
          async limit() {},
          async profile() {
            return { timezone: "Asia/Jakarta" };
          },
          resource(name) {
            const schema =
              name === "job-applications"
                ? applicationsCreate
                : name === "weekly-schedule"
                  ? scheduleItemsCreate
                  : tasksCreate;
            const patch =
              name === "job-applications"
                ? applicationsPatch
                : name === "weekly-schedule"
                  ? scheduleItemsPatch
                  : tasksPatch;
            return {
              async list(id) {
                return {
                  items: [...records.values()].filter((r) => r.userId === id),
                  nextCursor: null,
                };
              },
              async get(id, key) {
                const r = records.get(key);
                if (r?.userId !== id) throw new DomainError("NOT_FOUND", "Fixture record absent");
                return r;
              },
              async create(id, body) {
                const r = { id: randomUUID(), userId: id, ...schema.parse(body) };
                records.set(r.id, r);
                return r;
              },
              async update(id, key, body) {
                const r = records.get(key);
                if (r?.userId !== id) throw new DomainError("NOT_FOUND", "Fixture record absent");
                Object.assign(r, patch.parse(body));
                return r;
              },
            };
          },
          async move() {
            return { moved: true };
          },
        });
      } else throw new DomainError("NOT_FOUND", "Fixture route absent");
      res.end(JSON.stringify({ data }));
    } catch (error) {
      res.statusCode =
        error instanceof DomainError
          ? (({ UNAUTHORIZED: 401, FORBIDDEN: 403, NOT_FOUND: 404 } as Record<string, number>)[
              error.code
            ] ?? 400)
          : 400;
      res.end(
        JSON.stringify({
          error: { code: error instanceof DomainError ? error.code : "VALIDATION_FAILED" },
        }),
      );
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return {
    origin,
    owner,
    authorization,
    store,
    calls,
    records,
    async provision(profile: string, canWrite = true) {
      const verifier = randomBytes(32).toString("base64url"),
        callback = "http://127.0.0.1:43210/fyura-pair";
      const issued = await authorization.authorize(owner, {
        challenge: createHash("sha256").update(verifier).digest("base64url"),
        callback,
        name: profile,
        canWrite,
      });
      const c = await authorization.redeem({ code: issued.code, verifier, callback });
      await saveAgentCredential({ origin, profile, token: c.token, expiresAt: c.expiresAt });
      profiles.push(profile);
    },
    remember(profile: string) {
      profiles.push(profile);
    },
    async close() {
      for (const p of profiles) await unlink(credentialPath(origin, p)).catch(() => {});
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
    },
  };
}
