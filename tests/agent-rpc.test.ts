import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  classifyAgentRpc,
  executeAgentRpc,
  type AgentRpcDependencies,
} from "../src/server/modules/agents/rpc";
describe("dedicated agent RPC boundaries with synthetic domain persistence", () => {
  it("allows A read/write, denies B IDs and read-only writes", async () => {
    const a = randomUUID(),
      b = randomUUID(),
      id = randomUUID();
    const calls: string[] = [];
    const values = new Map<string, { id: string; userId: string; title: string }>([
      [id, { id, userId: a, title: "Synthetic" }],
    ]);
    const deps: AgentRpcDependencies = {
      async authenticate(token, write) {
        if (token === "read" && write) throw Error("read-only");
        return {
          id: randomUUID(),
          userId: token === "B" ? b : a,
          canWrite: token !== "read",
          expiresAt: new Date(Date.now() + 1000),
          revokedAt: null,
          tokenHash: "",
          name: "test",
        };
      },
      async allowOwner() {
        return true;
      },
      async limit() {},
      async profile() {
        return { timezone: "Asia/Jakarta" };
      },
      resource() {
        return {
          async list(owner) {
            calls.push(owner);
            return {
              items: [...values.values()].filter((v) => v.userId === owner),
              nextCursor: null,
            };
          },
          async get(owner, key) {
            const r = values.get(key);
            if (r?.userId !== owner) throw Error("not found");
            return r;
          },
          async create(owner, input) {
            return { id: randomUUID(), userId: owner, ...(input as object) };
          },
          async update(owner, key, input) {
            const r = values.get(key);
            if (r?.userId !== owner) throw Error("not found");
            Object.assign(r, input);
            return r;
          },
        };
      },
      async move() {
        return {};
      },
    };
    expect(
      await executeAgentRpc("A", { method: "GET", path: "project-tasks/" + id }, deps),
    ).toMatchObject({ title: "Synthetic" });
    await executeAgentRpc(
      "A",
      { method: "PATCH", path: "project-tasks/" + id, body: { title: "Edited" } },
      deps,
    );
    await expect(
      executeAgentRpc("B", { method: "GET", path: "project-tasks/" + id }, deps),
    ).rejects.toThrow();
    await expect(
      executeAgentRpc(
        "B",
        { method: "PATCH", path: "project-tasks/" + id, body: { title: "Hijack" } },
        deps,
      ),
    ).rejects.toThrow();
    await expect(
      executeAgentRpc("read", { method: "POST", path: "project-tasks", body: {} }, deps),
    ).rejects.toThrow();
    expect(await executeAgentRpc("A", { method: "GET", path: "me" }, deps)).toEqual({
      timezone: "Asia/Jakarta",
    });
    const deny = { ...deps, allowOwner: vi.fn(async () => false) };
    await expect(executeAgentRpc("A", { method: "GET", path: "me" }, deny)).rejects.toThrow();
  });
  it("rejects unsupported operations, overrides, duplicate query and unsafe paths", async () => {
    for (const input of [
      { method: "POST", path: "projects", body: {} },
      { method: "PATCH", path: "categories/" + randomUUID(), body: {} },
      { method: "GET", path: "notes" },
      { method: "GET", path: "../me" },
      { method: "GET", path: "//evil.example/me" },
      { method: "GET", path: "me", userId: randomUUID() },
    ])
      expect(() => classifyAgentRpc(input)).toThrow();
  });
});
