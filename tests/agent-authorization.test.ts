import { createHash, randomBytes, randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createAgentAuthorization,
  type AgentGrant,
  type AgentPair,
  type AgentStore,
} from "../src/server/modules/agents/authorization";
function fixture() {
  let clock = new Date("2026-12-14T00:00:00Z");
  const pairs = new Map<string, AgentPair>();
  const grants = new Map<string, AgentGrant>();
  const store: AgentStore = {
    async issue(p) {
      pairs.set(p.codeHash, p);
    },
    async redeem(hash, challenge, callback, grant, now) {
      const p = pairs.get(hash);
      if (!p || p.challenge !== challenge || p.callback !== callback || p.expiresAt <= now) return;
      pairs.delete(hash);
      const value = { ...grant, userId: p.userId, name: p.name, canWrite: p.canWrite };
      grants.set(value.tokenHash, value);
      return value;
    },
    async lookup(hash) {
      return grants.get(hash);
    },
    async list(id) {
      return [...grants.values()].filter((g) => g.userId === id);
    },
    async revoke(id, key, now) {
      for (const g of grants.values()) if (g.id === key && g.userId === id) g.revokedAt = now;
    },
    async revokeAll(id, now) {
      for (const g of grants.values()) if (g.userId === id) g.revokedAt = now;
      for (const [k, p] of pairs) if (p.userId === id) pairs.delete(k);
    },
  };
  const verifier = randomBytes(32).toString("base64url"),
    challenge = createHash("sha256").update(verifier).digest("base64url"),
    callback = "http://127.0.0.1:43210/fyura-pair";
  return {
    auth: createAgentAuthorization(store, () => clock),
    store,
    verifier,
    challenge,
    callback,
    a: randomUUID(),
    b: randomUUID(),
    advance(ms: number) {
      clock = new Date(+clock + ms);
    },
    now: () => clock,
  };
}
describe("agent credentials: synthetic store, not PostgreSQL RLS", () => {
  it("redeems once, binds owner and stores only hashes", async () => {
    const f = fixture();
    const p = await f.auth.authorize(f.a, {
      challenge: f.challenge,
      callback: f.callback,
      name: "Codex",
      canWrite: true,
    });
    const r = await f.auth.redeem({ code: p.code, verifier: f.verifier, callback: f.callback });
    expect((await f.auth.authenticate(r.token, true)).userId).toBe(f.a);
    expect(JSON.stringify(await f.store.list(f.a))).not.toContain(r.token);
    expect(await f.store.list(f.b)).toEqual([]);
    await expect(
      f.auth.redeem({ code: p.code, verifier: f.verifier, callback: f.callback }),
    ).rejects.toThrow();
  });
  it("denies writes for read-only and rejects owner override", async () => {
    const f = fixture();
    await expect(
      f.auth.authorize(f.a, {
        challenge: f.challenge,
        callback: f.callback,
        name: "A",
        canWrite: true,
        userId: f.b,
      }),
    ).rejects.toThrow();
    const p = await f.auth.authorize(f.a, {
      challenge: f.challenge,
      callback: f.callback,
      name: "A",
      canWrite: false,
    });
    const r = await f.auth.redeem({ code: p.code, verifier: f.verifier, callback: f.callback });
    await expect(f.auth.authenticate(r.token, true)).rejects.toThrow();
    expect((await f.auth.authenticate(r.token)).canWrite).toBe(false);
  });
  it("rejects wrong PKCE/callback, expired code and invalid token", async () => {
    const f = fixture();
    const p = await f.auth.authorize(f.a, {
      challenge: f.challenge,
      callback: f.callback,
      name: "A",
      canWrite: false,
    });
    await expect(
      f.auth.redeem({
        code: p.code,
        verifier: randomBytes(32).toString("base64url"),
        callback: f.callback,
      }),
    ).rejects.toThrow();
    await expect(
      f.auth.redeem({
        code: p.code,
        verifier: f.verifier,
        callback: "http://127.0.0.1:43211/fyura-pair",
      }),
    ).rejects.toThrow();
    f.advance(61000);
    await expect(
      f.auth.redeem({ code: p.code, verifier: f.verifier, callback: f.callback }),
    ).rejects.toThrow();
    await expect(f.auth.authenticate("invalid")).rejects.toThrow();
  });
  it("checks revoke and expiry each time; B cannot revoke A", async () => {
    const f = fixture();
    const p = await f.auth.authorize(f.a, {
      challenge: f.challenge,
      callback: f.callback,
      name: "A",
      canWrite: true,
    });
    const r = await f.auth.redeem({ code: p.code, verifier: f.verifier, callback: f.callback });
    const g = await f.auth.authenticate(r.token);
    await f.store.revoke(f.b, g.id, f.now());
    expect((await f.auth.authenticate(r.token)).userId).toBe(f.a);
    await f.store.revoke(f.a, g.id, f.now());
    await expect(f.auth.authenticate(r.token)).rejects.toThrow();
    const p2 = await f.auth.authorize(f.a, {
      challenge: f.challenge,
      callback: f.callback,
      name: "A",
      canWrite: true,
    });
    const r2 = await f.auth.redeem({ code: p2.code, verifier: f.verifier, callback: f.callback });
    f.advance(8 * 86400000);
    await expect(f.auth.authenticate(r2.token)).rejects.toThrow();
  });
  it("rejects non-loopback, privileged port, altered path/query and nonboolean scopes", async () => {
    const f = fixture();
    for (const callback of [
      "https://evil.example/fyura-pair",
      "http://localhost:43210/fyura-pair",
      "http://127.0.0.1:80/fyura-pair",
      "http://127.0.0.1:43210/other",
      "http://127.0.0.1:43210/fyura-pair?x=1",
    ])
      await expect(
        f.auth.authorize(f.a, { challenge: f.challenge, callback, name: "A", canWrite: true }),
      ).rejects.toThrow();
    await expect(
      f.auth.authorize(f.a, {
        challenge: f.challenge,
        callback: f.callback,
        name: "A",
        canWrite: "true",
      }),
    ).rejects.toThrow();
  });
});
