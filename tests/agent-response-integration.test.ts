import { describe, expect, it, vi } from "vitest";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { pairAgent } from "../src/server/mcp/pairing-client";
import { createProductivityServer } from "../src/server/mcp/server";
import { REDEEM_RESPONSE_BYTES, RPC_RESPONSE_BYTES } from "../src/server/mcp/bounded-json";
describe("bounded response integration with both MCP callers", () => {
  it("fails oversized RPC responses safely and retains the uncertain-write ledger", async () => {
    const cancel = vi.fn();
    let attempts = 0;
    const server = createProductivityServer({
      origin: "http://localhost:3000",
      agentToken: "fya_" + "t".repeat(43),
      fetch: async () => {
        attempts++;
        return new Response(
          new ReadableStream({
            pull(c) {
              c.enqueue(new Uint8Array(RPC_RESPONSE_BYTES + 1));
            },
            cancel,
          }),
        );
      },
    });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const client = new Client({ name: "bounded", version: "1" });
    await client.connect(b);
    try {
      const args = {
        requestId: "oversized-response-once",
        action: "create_application",
        input: { company: "Synthetic" },
      };
      const result = await client.callTool({ name: "fyura_change", arguments: args });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).toContain("REQUEST_UNCERTAIN");
      await client.callTool({ name: "fyura_change", arguments: args });
      expect(attempts).toBe(1);
      expect(cancel).toHaveBeenCalledOnce();
    } finally {
      await client.close();
      await server.close();
    }
  });
  it("cancels oversized redeem response, closes callback and never saves a credential", async () => {
    const base = await mkdtemp(join(tmpdir(), "fyura-bound-fixture-"));
    const original = globalThis.fetch,
      cancel = vi.fn();
    let callback = "";
    let callbackResult: Promise<{ status: number; text: string }> | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            new ReadableStream({
              pull(c) {
                c.enqueue(new Uint8Array(REDEEM_RESPONSE_BYTES + 1));
              },
              cancel,
            }),
          ),
      ),
    );
    try {
      const pairing = pairAgent({
        origin: "http://localhost:43210",
        profile: "synthetic-bound",
        credentialBase: base,
        timeoutMs: 3000,
        announce(url) {
          const u = new URL(url);
          callback = u.searchParams.get("callback")!;
          const target = new URL(callback);
          target.searchParams.set("code", "c".repeat(43));
          target.searchParams.set("state", u.searchParams.get("state")!);
          callbackResult = original(target).then(async (r) => ({
            status: r.status,
            text: await r.text(),
          }));
        },
      });
      await expect(pairing).rejects.toThrow("Pairing failed; check Settings and start again");
      expect((await callbackResult)?.status).toBe(400);
      expect((await callbackResult)?.text).not.toContain("fya_");
      expect(cancel).toHaveBeenCalledOnce();
      expect(await readdir(base)).toEqual([]);
      await expect(original(callback)).rejects.toThrow();
    } finally {
      vi.unstubAllGlobals();
      await rm(base, { recursive: true, force: true });
    }
  }, 6000);
});
