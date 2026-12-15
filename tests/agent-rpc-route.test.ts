import { beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { DomainError } from "../src/server/core/errors";
const state = vi.hoisted(() => ({
  enabled: true,
  authenticate: vi.fn(),
  account: vi.fn(),
  get: vi.fn(),
}));
vi.mock("@/server/config/env", () => ({
  env: {
    APP_URL: "http://localhost:3000",
    ALLOWED_EMAILS: ["a@example.test"],
    get AGENT_PAIRING_ENABLED() {
      return state.enabled;
    },
  },
}));
vi.mock("@/server/auth/auth", () => ({ auth: vi.fn() }));
vi.mock("@/server/modules/agents/service", () => ({
  agentAuthorization: { authenticate: state.authenticate },
}));
vi.mock("@/server/modules/agents/repository", () => ({ getAgentAccount: state.account }));
vi.mock("@/server/core/rate-limit", () => ({ consumeRateLimit: async () => {} }));
vi.mock("@/server/http/resources", () => ({ resource: () => ({ get: state.get }) }));
vi.mock("@/server/modules/project-tracker/board-operations", () => ({ moveCard: vi.fn() }));
import { POST } from "../src/app/api/agent/rpc/route";
const token = "fya_" + "t".repeat(43);
function request(options: { origin?: string; bearer?: string; body?: unknown } = {}) {
  return new Request("http://localhost:3000/api/agent/rpc", {
    method: "POST",
    headers: {
      origin: options.origin ?? "http://localhost:3000",
      "Content-Type": "application/json",
      ...(options.bearer === undefined
        ? { authorization: "Bearer " + token }
        : options.bearer
          ? { authorization: options.bearer }
          : {}),
    },
    body: JSON.stringify(options.body ?? { method: "GET", path: "project-tasks/" + randomUUID() }),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  state.enabled = true;
  state.authenticate.mockResolvedValue({ id: randomUUID(), userId: randomUUID(), canWrite: true });
  state.account.mockResolvedValue({ email: "a@example.test", timezone: "Asia/Jakarta" });
  state.get.mockResolvedValue({ id: randomUUID(), title: "Synthetic" });
});
describe("actual agent RPC route with synthetic identity/storage dependencies", () => {
  it("bounds failed credential lookups before they reach persistent storage", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(1230000);
    try {
      state.authenticate.mockRejectedValue(new DomainError("UNAUTHORIZED", "Invalid"));
      for (let i = 0; i < 120; i++) expect((await POST(request())).status).toBe(401);
      expect((await POST(request())).status).toBe(429);
      expect(state.authenticate).toHaveBeenCalledTimes(120);
    } finally {
      clock.mockRestore();
    }
  });
  it("requires exact Origin, enabled feature and bearer independent of browser session", async () => {
    expect((await POST(request({ origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(request({ bearer: "" }))).status).toBe(401);
    state.enabled = false;
    expect((await POST(request())).status).toBe(503);
    expect(state.authenticate).not.toHaveBeenCalled();
  });
  it("fails closed on revoked credentials, scopes and removed allowlist", async () => {
    state.authenticate.mockRejectedValueOnce(new DomainError("UNAUTHORIZED", "Revoked"));
    expect((await POST(request())).status).toBe(401);
    state.authenticate.mockRejectedValueOnce(new DomainError("FORBIDDEN", "Read-only"));
    expect(
      (await POST(request({ body: { method: "POST", path: "job-applications", body: {} } })))
        .status,
    ).toBe(403);
    state.account.mockResolvedValue({ email: "removed@example.test", timezone: "Asia/Jakarta" });
    expect((await POST(request())).status).toBe(401);
    expect(state.get).not.toHaveBeenCalled();
  });
  it("passes only resolved identity to domain service and keeps the egress cap", async () => {
    const result = await POST(request());
    expect(result.status).toBe(200);
    const grant = await state.authenticate.mock.results[0]!.value;
    expect(state.get.mock.calls[0]?.[0]).toBe(grant.userId);
    state.get.mockResolvedValue({ description: "x".repeat(513 * 1024) });
    expect((await POST(request())).status).toBe(400);
  });
});
