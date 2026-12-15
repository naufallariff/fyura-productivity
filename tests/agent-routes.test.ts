import { beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
const state = vi.hoisted(() => ({
  owner: "",
  signedIn: true,
  enabled: true,
  issue: vi.fn(),
  redeem: vi.fn(),
  list: vi.fn(),
  revoke: vi.fn(),
  revokeAll: vi.fn(),
  auth: vi.fn(),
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
vi.mock("@/server/auth/auth", () => ({
  auth: async () =>
    state.signedIn ? { user: { id: state.owner, email: "a@example.test" } } : null,
}));
vi.mock("@/server/core/rate-limit", () => ({ consumeRateLimit: async () => {} }));
vi.mock("@/server/modules/agents/service", () => ({
  agentAuthorization: { authorize: state.issue, redeem: state.redeem, authenticate: state.auth },
}));
vi.mock("@/server/modules/agents/repository", () => ({
  agentStore: { list: state.list, revoke: state.revoke, revokeAll: state.revokeAll },
}));
import * as authorize from "../src/app/api/v1/agents/authorize/route";
import * as redeem from "../src/app/api/agent/redeem/route";
import * as list from "../src/app/api/v1/agents/route";
import * as revoke from "../src/app/api/v1/agents/revoke/route";
function post(origin = "http://localhost:3000", body: unknown = {}) {
  return new Request("http://localhost:3000/api/v1/agents/authorize", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.clearAllMocks();
  state.owner = randomUUID();
  state.signedIn = true;
  state.enabled = true;
});
describe("agent enrollment routes preserve browser session/CSRF boundaries", () => {
  it("blocks cross-origin and unauthenticated issuance before touching storage", async () => {
    expect((await authorize.POST(post("https://evil.example"))).status).toBe(403);
    state.signedIn = false;
    expect((await authorize.POST(post())).status).toBe(401);
    expect(state.issue).not.toHaveBeenCalled();
  });
  it("binds issuance to authenticated owner, returns code not bearer and honors disabled flag", async () => {
    state.issue.mockResolvedValue({
      code: "ephemeral-code",
      callback: "http://127.0.0.1:43210/fyura-pair",
    });
    const r = await authorize.POST(post());
    expect(r.status).toBe(201);
    expect(state.issue.mock.calls[0]?.[0]).toBe(state.owner);
    expect(JSON.stringify(await r.json())).not.toContain("token");
    state.enabled = false;
    expect((await authorize.POST(post())).status).toBe(503);
  });
  it("redemption requires exact origin and disabled pairing cannot redeem", async () => {
    expect((await redeem.POST(post("https://evil.example"))).status).toBe(403);
    expect(state.redeem).not.toHaveBeenCalled();
    state.enabled = false;
    expect((await redeem.POST(post())).status).toBe(503);
  });
  it("management omits token hash and only revokes authenticated owner", async () => {
    state.list.mockResolvedValue([
      {
        id: randomUUID(),
        userId: state.owner,
        tokenHash: "never-expose",
        name: "Synthetic",
        canWrite: false,
        expiresAt: new Date(),
        revokedAt: null,
      },
    ]);
    const r = await list.GET(new Request("http://localhost:3000/api/v1/agents"));
    expect(JSON.stringify(await r.json())).not.toContain("never-expose");
    expect((await revoke.POST(post("http://localhost:3000", { all: true }))).status).toBe(200);
    expect(state.revokeAll.mock.calls[0]?.[0]).toBe(state.owner);
  });
});
