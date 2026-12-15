import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { pairAgent } from "../src/server/mcp/pairing-client";
import { startAgentFixture } from "./fixtures/agent-server";
describe("local paired MCP end-to-end: synthetic HTTP/domain store, actual DPAPI/stdio", () => {
  it.skipIf(process.platform !== "win32")(
    "approves PKCE, saves encrypted profile, reads and writes without cookie",
    async () => {
      const f = await startAgentFixture(),
        profile = "synthetic-" + randomUUID();
      f.remember(profile);
      try {
        const pairing = pairAgent({
          origin: f.origin,
          profile,
          timeoutMs: 10000,
          announce(url) {
            void (async () => {
              const u = new URL(url),
                callback = u.searchParams.get("callback")!;
              const p = await f.authorization.authorize(f.owner, {
                challenge: u.searchParams.get("challenge"),
                callback,
                name: profile,
                canWrite: true,
              });
              const redirect = new URL(callback);
              redirect.searchParams.set("code", p.code);
              redirect.searchParams.set("state", u.searchParams.get("state")!);
              await fetch(redirect);
            })();
          },
        });
        await pairing;
        const transport = new StdioClientTransport({
          command: process.execPath,
          args: [
            "--import",
            pathToFileURL(resolve("node_modules/tsx/dist/loader.mjs")).href,
            resolve("src/server/mcp/stdio.ts"),
          ],
          env: {
            TSX_TSCONFIG_PATH: resolve("tsconfig.json"),
            FYURA_MCP_ORIGIN: f.origin,
            FYURA_MCP_PROFILE: profile,
            ...Object.fromEntries(
              ["SystemRoot", "WINDIR", "TEMP", "TMP", "LOCALAPPDATA", "USERPROFILE"].flatMap((k) =>
                process.env[k] ? [[k, process.env[k]!]] : [],
              ),
            ),
          },
        });
        const client = new Client({ name: "paired-fixture", version: "1" });
        try {
          await client.connect(transport);
          expect((await client.listTools()).tools.map((t) => t.name)).toContain("fyura_change");
          expect(
            (await client.callTool({ name: "fyura_describe", arguments: {} })).isError,
          ).not.toBe(true);
          expect(
            (
              await client.callTool({
                name: "fyura_change",
                arguments: {
                  requestId: "synthetic-create",
                  action: "create_application",
                  input: { company: "Synthetic fixture", role: "Test" },
                },
              })
            ).isError,
          ).not.toBe(true);
          expect(f.records.size).toBe(1);
          expect(f.calls).toEqual([
            { path: "me", method: "GET" },
            { path: "job-applications", method: "POST" },
          ]);
        } finally {
          await client.close();
        }
      } finally {
        await f.close();
      }
    },
    25000,
  );
});
