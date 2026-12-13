import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { createProductivityServer } from "../src/server/mcp/server";
async function connect(fetcher: typeof fetch) {
  const server = createProductivityServer({
    origin: "http://localhost:3000",
    session: "synthetic-session",
    fetch: fetcher,
  });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  const client = new Client({ name: "test", version: "1" });
  await client.connect(b);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}
describe("MCP authenticated discovery", () => {
  it("discovers mutation input contracts and current timezone without returning the profile", async () => {
    const c = await connect(async () =>
      Response.json({ data: { timezone: "Asia/Jakarta", email: "private@example.com" } }),
    );
    try {
      const result = await c.client.callTool({ name: "fyura_describe", arguments: {} });
      expect(result.isError).not.toBe(true);
      expect(JSON.stringify(result)).toContain("startMinute");
      expect(JSON.stringify(result)).toContain("Asia/Jakarta");
      expect(JSON.stringify(result)).not.toContain("private@example.com");
    } finally {
      await c.close();
    }
  });
  it("forwards credentials privately and returns links", async () => {
    const context = await connect(async (_url, init) => {
      expect(new Headers(init?.headers).get("cookie")).toBe("synthetic-session");
      expect(init?.redirect).toBe("error");
      return Response.json({
        data: { items: [{ id: "project-1", title: "Demo" }], nextCursor: null },
      });
    });
    try {
      expect((await context.client.listTools()).tools.map((t) => t.name)).toContain("fyura_read");
      const result = await context.client.callTool({
        name: "fyura_read",
        arguments: { resource: "projects", search: "Demo" },
      });
      expect(result.isError).not.toBe(true);
      expect(JSON.stringify(result)).toContain("http://localhost:3000/projects");
      expect(JSON.stringify(result)).not.toContain("synthetic-session");
    } finally {
      await context.close();
    }
  });
  it("rejects missing credentials and remote HTTP", () => {
    expect(() =>
      createProductivityServer({ origin: "http://example.com", session: "x" }),
    ).toThrow();
    expect(() =>
      createProductivityServer({ origin: "http://localhost:3000", session: "" }),
    ).toThrow();
  });
  it("sanitizes unauthorized errors", async () => {
    const c = await connect(async () =>
      Response.json({ error: { message: "synthetic-session" } }, { status: 401 }),
    );
    try {
      const result = await c.client.callTool({
        name: "fyura_read",
        arguments: { resource: "projects" },
      });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).not.toContain("synthetic-session");
    } finally {
      await c.close();
    }
  });
});

describe("MCP mutations", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  it.each([
    ["create_card", { projectId: id, columnId: id, title: "Card", position: 0 }, "project-tasks"],
    ["update_card", { id, changes: { title: "Updated" } }, `project-tasks/${id}`],
    [
      "move_card",
      { projectId: id, taskId: id, columnId: id, beforeId: null },
      `projects/${id}/move-card`,
    ],
    ["create_application", { company: "Synthetic", role: "Engineer" }, "job-applications"],
    ["update_application", { id, changes: { status: "Interview" } }, `job-applications/${id}`],
  ])("executes %s once across concurrent retries", async (action, input, path) => {
    let writes = 0;
    const c = await connect(async (url) => {
      expect(String(url)).toContain(`/api/v1/${path}`);
      writes++;
      return Response.json({ data: { id } });
    });
    try {
      const call = () =>
        c.client.callTool({
          name: "fyura_change",
          arguments: { requestId: "retry-1", action, input },
        });
      const results = await Promise.all([call(), call()]);
      expect(results[0].isError).not.toBe(true);
      expect(results[0]).toEqual(results[1]);
      expect(writes).toBe(1);
      const mismatch = await c.client.callTool({
        name: "fyura_change",
        arguments: {
          requestId: "retry-1",
          action: "create_application",
          input: { company: "Different" },
        },
      });
      expect(mismatch.isError).toBe(true);
      expect(writes).toBe(1);
    } finally {
      await c.close();
    }
  });
  it("uses account timezone and warns about Sunday overnight conflicts", async () => {
    let writes = 0;
    const c = await connect(async (url, init) => {
      if (String(url).endsWith("/me")) return Response.json({ data: { timezone: "Asia/Jakarta" } });
      if (init?.method === "GET")
        return Response.json({
          data: {
            items: [
              {
                id,
                weekday: 7,
                title: "Sunday",
                startMinute: 1380,
                endMinute: 60,
                endDayOffset: 1,
              },
            ],
            nextCursor: null,
          },
        });
      writes++;
      return Response.json({ data: { id } });
    });
    try {
      const input = {
        timezone: "Asia/Jakarta",
        weekday: 1,
        title: "Monday",
        startMinute: 0,
        endMinute: 90,
      };
      const result = await c.client.callTool({
        name: "fyura_change",
        arguments: { requestId: "schedule", action: "create_slot", input },
      });
      expect(result.isError).not.toBe(true);
      expect(JSON.stringify(result)).toContain("overlap");
      expect(writes).toBe(1);
      const bad = await c.client.callTool({
        name: "fyura_change",
        arguments: {
          requestId: "bad-zone",
          action: "create_slot",
          input: { ...input, timezone: "UTC" },
        },
      });
      expect(bad.isError).toBe(true);
      expect(writes).toBe(1);
    } finally {
      await c.close();
    }
  });
  it("never retries an uncertain write and never returns transport secrets", async () => {
    let writes = 0;
    const c = await connect(async () => {
      writes++;
      throw new Error("synthetic-session");
    });
    try {
      const call = () =>
        c.client.callTool({
          name: "fyura_change",
          arguments: {
            requestId: "uncertain",
            action: "create_application",
            input: { company: "Demo" },
          },
        });
      expect((await call()).isError).toBe(true);
      expect(JSON.stringify(await call())).not.toContain("synthetic-session");
      expect(writes).toBe(1);
    } finally {
      await c.close();
    }
  });
  it("rejects unsafe links, unknown owner assignment and ambiguous names before HTTP", async () => {
    let calls = 0;
    const c = await connect(async () => {
      calls++;
      return Response.json({ data: {} });
    });
    try {
      for (const [action, input] of [
        ["create_application", { listingUrl: "javascript:alert(1)" }],
        ["create_application", { userId: id, company: "Other" }],
        ["update_card", { id: "Ambiguous title", changes: { title: "New" } }],
      ]) {
        const result = await c.client.callTool({
          name: "fyura_change",
          arguments: { requestId: String(action) + JSON.stringify(input), action, input },
        });
        expect(result.isError).toBe(true);
      }
      expect(calls).toBe(0);
    } finally {
      await c.close();
    }
  });
  it("preserves unauthorized and cross-owner denial for mutations", async () => {
    for (const status of [401, 403, 404]) {
      const c = await connect(async () =>
        Response.json({ error: { message: "synthetic-session" } }, { status }),
      );
      try {
        const result = await c.client.callTool({
          name: "fyura_change",
          arguments: {
            requestId: "denied",
            action: "update_application",
            input: { id, changes: { status: "Offer" } },
          },
        });
        expect(result.isError).toBe(true);
        expect(JSON.stringify(result)).not.toContain("synthetic-session");
      } finally {
        await c.close();
      }
    }
  });
  it("updates a recurring slot using merged duration validation", async () => {
    let writes = 0;
    const c = await connect(async (url, init) => {
      const data = String(url).endsWith("/me")
        ? { timezone: "Asia/Jakarta" }
        : init?.method === "GET" && String(url).includes("?")
          ? { items: [], nextCursor: null }
          : {
              id,
              weekday: 1,
              title: "Synthetic",
              startMinute: 60,
              endMinute: 120,
              endDayOffset: 0,
            };
      if (init?.method === "PATCH") writes++;
      return Response.json({ data });
    });
    try {
      const call = (endMinute: number) =>
        c.client.callTool({
          name: "fyura_change",
          arguments: {
            requestId: `end-${endMinute}`,
            action: "update_slot",
            input: { id, timezone: "Asia/Jakarta", changes: { endMinute } },
          },
        });
      expect((await call(180)).isError).not.toBe(true);
      expect((await call(30)).isError).toBe(true);
      expect(writes).toBe(1);
    } finally {
      await c.close();
    }
  });
});

it("initializes a real stdio child with official MCP client", async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [
      "--import",
      pathToFileURL(resolve(import.meta.dirname, "../node_modules/tsx/dist/loader.mjs")).href,
      resolve(import.meta.dirname, "../src/server/mcp/stdio.ts"),
    ],
    cwd: tmpdir(),
    env: {
      ...(Object.fromEntries(
        Object.entries(process.env).filter(
          ([key, value]) =>
            value !== undefined && !/SECRET|TOKEN|PASSWORD|DATABASE|AUTH|COOKIE/i.test(key),
        ),
      ) as Record<string, string>),
      FYURA_MCP_SESSION_COOKIE: "synthetic-session",
      FYURA_MCP_ORIGIN: "http://localhost:3000",
      TSX_TSCONFIG_PATH: resolve(import.meta.dirname, "../tsconfig.json"),
    },
    stderr: "pipe",
  });
  const client = new Client({ name: "stdio-test", version: "1" });
  try {
    await client.connect(transport);
    expect((await client.listTools()).tools.map((t) => t.name)).toEqual(
      expect.arrayContaining(["fyura_read", "fyura_change"]),
    );
  } finally {
    await client.close();
    await transport.close();
  }
});
