import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createProductivityServer } from "../src/server/mcp/server";
import { consumeAgentLimit } from "../src/server/modules/agents/limits";
describe("bounded request consumption without Google calls or polling", () => {
  it("counts three HTTP calls for a simple create-slot and dedupes the write intent", async () => {
    const calls: string[] = [];
    const server = createProductivityServer({
      origin: "http://localhost:3000",
      agentToken: "fya_" + "t".repeat(43),
      fetch: async (url, options) => {
        expect(String(url)).toBe("http://localhost:3000/api/agent/rpc");
        const body = JSON.parse(options?.body as string);
        calls.push(body.path);
        return Response.json({
          data:
            body.path === "me"
              ? { timezone: "Asia/Jakarta" }
              : body.method === "GET"
                ? { items: [], nextCursor: null }
                : { id: randomUUID() },
        });
      },
    });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const c = new Client({ name: "budget", version: "1" });
    await c.connect(b);
    try {
      const args = {
        requestId: "slot-once",
        action: "create_slot",
        input: {
          weekday: 1,
          title: "Study",
          startMinute: 480,
          endMinute: 660,
          timezone: "Asia/Jakarta",
        },
      };
      expect((await c.callTool({ name: "fyura_change", arguments: args })).isError).not.toBe(true);
      await c.callTool({ name: "fyura_change", arguments: args });
      expect(calls).toEqual(["me", "weekly-schedule?limit=100", "weekly-schedule"]);
    } finally {
      await c.close();
      await server.close();
    }
  });
  it("enforces bounded instance limits and resets at a new window", () => {
    const key = "synthetic-" + randomUUID();
    consumeAgentLimit(key, 2, 0);
    consumeAgentLimit(key, 2, 0);
    expect(() => consumeAgentLimit(key, 2, 0)).toThrow();
    expect(() => consumeAgentLimit(key, 2, 60000)).not.toThrow();
  });
});
