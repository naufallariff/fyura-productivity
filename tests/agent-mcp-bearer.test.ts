import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createProductivityServer } from "../src/server/mcp/server";
describe("MCP dedicated agent credential transport", () => {
  it("sends bearer only to dedicated RPC, never cookies, and keeps uncertain request IDs", async () => {
    let writes = 0;
    const server = createProductivityServer({
      origin: "http://localhost:3000",
      agentToken: "fya_" + "t".repeat(43),
      fetch: async (url, init) => {
        expect(String(url)).toBe("http://localhost:3000/api/agent/rpc");
        const headers = new Headers(init?.headers);
        expect(headers.get("authorization")).toMatch(/^Bearer fya_/);
        expect(headers.has("cookie")).toBe(false);
        const input = JSON.parse(init?.body as string);
        if (input.method !== "GET") {
          writes++;
          throw Error("Network uncertainty");
        }
        return Response.json({ data: { timezone: "Asia/Jakarta" } });
      },
    });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const client = new Client({ name: "test", version: "1" });
    await client.connect(b);
    try {
      expect((await client.callTool({ name: "fyura_describe", arguments: {} })).isError).not.toBe(
        true,
      );
      const input = {
        requestId: "one-intent",
        action: "create_application",
        input: { company: "Synthetic" },
      };
      expect((await client.callTool({ name: "fyura_change", arguments: input })).isError).toBe(
        true,
      );
      await client.callTool({ name: "fyura_change", arguments: input });
      expect(writes).toBe(1);
      expect(
        (
          await client.callTool({
            name: "fyura_change",
            arguments: { ...input, input: { company: "Different" } },
          })
        ).isError,
      ).toBe(true);
    } finally {
      await client.close();
      await server.close();
    }
  });
  it("does not allow mixing a session cookie and an agent token", () => {
    expect(() =>
      createProductivityServer({
        origin: "http://localhost:3000",
        session: "synthetic-session",
        agentToken: "fya_" + "t".repeat(43),
      }),
    ).toThrow();
  });
});
