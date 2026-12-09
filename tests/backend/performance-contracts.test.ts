import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  execute: vi.fn(),
  transaction: vi.fn(),
  auth: vi.fn(),
  getProfilePhoto: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  db: { transaction: mocks.transaction },
}));

vi.mock("@/server/auth/auth", () => ({ auth: mocks.auth }));
vi.mock("@/server/config/env", () => ({
  env: {
    APP_URL: "http://localhost:3000",
    ALLOWED_EMAILS: ["owner@example.com"],
  },
}));
vi.mock("@/server/modules/user/photo-service", () => ({
  getProfilePhoto: mocks.getProfilePhoto,
  saveProfilePhoto: vi.fn(),
  removeProfilePhoto: vi.fn(),
}));

import { withUser, resetRuntimeRoleVerification } from "@/server/db/tx";
import { consumeRateLimit, resetInMemoryRateLimits } from "@/server/core/rate-limit";
import { GET as getPhoto } from "@/app/api/v1/me/photo/route";

const ownerId = "a0000000-0000-4000-8000-000000000001";

describe("backend performance contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRuntimeRoleVerification();
    resetInMemoryRateLimits();
    mocks.transaction.mockImplementation(async (fn: (tx: { execute: typeof mocks.execute }) => Promise<unknown>) =>
      fn({ execute: mocks.execute }),
    );
  });

  it("verifies runtime role only once per process instead of every withUser transaction", async () => {
    mocks.execute.mockResolvedValueOnce([{ allowed: true }]);
    await withUser(ownerId, async () => "ok-1");
    expect(mocks.execute).toHaveBeenCalledTimes(1);

    mocks.execute.mockResolvedValueOnce([]);
    await withUser(ownerId, async () => "ok-2");
    // Second call only executes set_config without repeating pg_roles check.
    expect(mocks.execute).toHaveBeenCalledTimes(2);
    const secondSql = JSON.stringify(mocks.execute.mock.calls[1]?.[0] ?? "");
    expect(secondSql).not.toContain("pg_roles");
  });

  it("keeps read rate limiting in memory with zero database transactions", async () => {
    for (let i = 0; i < 300; i += 1) {
      await consumeRateLimit(ownerId, "read");
    }
    expect(mocks.transaction).not.toHaveBeenCalled();
    await expect(consumeRateLimit(ownerId, "read")).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("caches versioned avatar responses privately while keeping unversioned requests no-store", async () => {
    mocks.auth.mockResolvedValue({ user: { id: ownerId, email: "owner@example.com" } });
    mocks.getProfilePhoto.mockResolvedValue({ data: Buffer.from([1, 2, 3]), version: "v1" });

    const unversioned = await getPhoto(new Request("http://localhost:3000/api/v1/me/photo"));
    expect(unversioned.headers.get("cache-control")).toBe("private, no-store");

    const versioned = await getPhoto(
      new Request("http://localhost:3000/api/v1/me/photo?v=11111111-1111-4111-8111-111111111111"),
    );
    expect(versioned.headers.get("cache-control")).toBe("private, max-age=31536000, immutable");
  });
});
