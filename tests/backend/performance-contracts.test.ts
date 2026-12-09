import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  execute: vi.fn(),
  transaction: vi.fn(),
  auth: vi.fn(),
  getProfilePhoto: vi.fn(),
  findProfile: vi.fn(),
  findPreferences: vi.fn(),
  updateProfile: vi.fn(),
  savePreferences: vi.fn(),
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
vi.mock("@/server/modules/user/repository", () => ({
  findProfile: mocks.findProfile,
  findPreferences: mocks.findPreferences,
  updateProfile: mocks.updateProfile,
  savePreferences: mocks.savePreferences,
}));

import { withUser, resetRuntimeRoleVerification } from "@/server/db/tx";
import { consumeRateLimit, resetInMemoryRateLimits } from "@/server/core/rate-limit";
import { GET as getPhoto } from "@/app/api/v1/me/photo/route";
import {
  getAccount,
  updateProfile,
  savePreferences,
  resetAccountCache,
} from "@/server/modules/user/service";

const ownerId = "a0000000-0000-4000-8000-000000000001";

describe("performance & low-latency architecture contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRuntimeRoleVerification();
    resetInMemoryRateLimits();
    resetAccountCache();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    mocks.transaction.mockImplementation(
      async (fn: (tx: { execute: typeof mocks.execute }) => Promise<unknown>) =>
        fn({ execute: mocks.execute }),
    );
  });

  it("verifies runtime role only once per process instead of every withUser transaction", async () => {
    mocks.execute.mockResolvedValueOnce([{ allowed: true }]);
    await withUser(ownerId, async () => "ok-1");
    expect(mocks.execute).toHaveBeenCalledTimes(1);

    mocks.execute.mockResolvedValueOnce([]);
    await withUser(ownerId, async () => "ok-2");
    expect(mocks.execute).toHaveBeenCalledTimes(2);
    const secondSql = JSON.stringify(mocks.execute.mock.calls[1]?.[0] ?? "");
    expect(secondSql).not.toContain("pg_roles");
  });

  it("enforces both read and write rate limits without opening database transactions", async () => {
    for (let i = 0; i < 300; i += 1) {
      await consumeRateLimit(ownerId, "read");
    }
    await expect(consumeRateLimit(ownerId, "read")).rejects.toMatchObject({ code: "RATE_LIMITED" });

    for (let i = 0; i < 60; i += 1) {
      await consumeRateLimit(ownerId, "write");
    }
    await expect(consumeRateLimit(ownerId, "write")).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("uses Upstash Redis REST pipeline for rate limiting when configured", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.invalid";
    process.env.UPSTASH_REDIS_REST_TOKEN = "token";
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 1 }, { result: 1 }]), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 61 }, { result: 1 }]), { status: 200 }),
      );
    try {
      await consumeRateLimit(ownerId, "write");
      await expect(consumeRateLimit(ownerId, "write")).rejects.toMatchObject({
        code: "RATE_LIMITED",
      });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(mocks.transaction).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("enforces a shared quota in production without Redis", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mocks.execute.mockResolvedValueOnce([{ allowed: true }]).mockResolvedValueOnce([]);
    try {
      await expect(consumeRateLimit(ownerId, "write")).rejects.toMatchObject({
        code: "RATE_LIMITED",
      });
      expect(mocks.transaction).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("rejects requests when Redis cannot confirm the shared quota", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.invalid");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json([{ error: "Unavailable" }, { result: 0 }]),
    );
    try {
      await expect(consumeRateLimit(ownerId, "write")).rejects.toMatchObject({
        code: "SERVICE_UNAVAILABLE",
      });
      expect(mocks.transaction).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
      vi.unstubAllEnvs();
    }
  });

  it("caches getAccount per user within TTL and invalidates on profile/preferences writes", async () => {
    const profile = {
      id: ownerId,
      email: "owner@example.com",
      name: "Owner",
      locale: "en",
      timezone: "Asia/Jakarta",
      photoVersion: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mocks.execute.mockResolvedValue([{ allowed: true }]);
    mocks.findProfile.mockResolvedValue(profile);
    mocks.findPreferences.mockResolvedValue(undefined);
    mocks.updateProfile.mockResolvedValue({ ...profile, name: "Updated" });
    mocks.savePreferences.mockResolvedValue({ userId: ownerId, themeMode: "dark" });

    await getAccount(ownerId);
    await getAccount(ownerId);
    expect(mocks.transaction).toHaveBeenCalledTimes(1);

    await updateProfile(ownerId, { name: "Updated" });
    await getAccount(ownerId);
    expect(mocks.transaction).toHaveBeenCalledTimes(3);

    await savePreferences(ownerId, { themeMode: "dark" });
    await getAccount(ownerId);
    expect(mocks.transaction).toHaveBeenCalledTimes(5);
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

  it("pins Vercel deployment functions to sin1 (Singapore) to minimize Supabase RTT", () => {
    const config = JSON.parse(readFileSync(join(process.cwd(), "vercel.json"), "utf8")) as {
      regions?: string[];
    };
    expect(config.regions).toEqual(["sin1"]);
  });
});
