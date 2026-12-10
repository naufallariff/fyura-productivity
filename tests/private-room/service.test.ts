import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  withUser: vi.fn(),
  findSettings: vi.fn(),
  upsertSettings: vi.fn(),
  listEntries: vi.fn(),
  createEntry: vi.fn(),
  updateEntry: vi.fn(),
  removeEntry: vi.fn(),
}));

vi.mock("@/server/config/env", () => ({
  env: {
    APP_URL: "http://localhost:3000",
    AUTH_SECRET: "01234567890123456789012345678901",
    ALLOWED_EMAILS: ["owner@example.com"],
  },
}));
vi.mock("@/server/db/tx", () => ({ withUser: mocks.withUser }));
vi.mock("@/server/modules/private-room/repository", () => ({
  findSettings: mocks.findSettings,
  upsertSettings: mocks.upsertSettings,
  listEntries: mocks.listEntries,
  createEntry: mocks.createEntry,
  updateEntry: mocks.updateEntry,
  removeEntry: mocks.removeEntry,
}));

import {
  createUnlockToken,
  hashPin,
  verifyPin,
  verifyUnlockToken,
} from "@/server/modules/private-room/pin";
import {
  createPrivateEntry,
  getPrivateRoomBootstrap,
  getPrivateRoomStatus,
  setupOrUnlockPrivateRoom,
} from "@/server/modules/private-room/service";

const ownerId = "a0000000-0000-4000-8000-000000000001";
const otherId = "a0000000-0000-4000-8000-000000000002";

describe("private room PIN security & service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.withUser.mockImplementation(async (_uid, fn) => fn({}));
  });

  it("hashes and verifies PINs with argon2 and scopes unlock tokens to ownerId", async () => {
    const hash = await hashPin("4829");
    expect(hash).not.toContain("4829");
    expect(await verifyPin("4829", hash)).toBe(true);
    expect(await verifyPin("0000", hash)).toBe(false);

    const token = createUnlockToken(ownerId, 60_000);
    expect(verifyUnlockToken(token, ownerId)).toBe(true);
    expect(verifyUnlockToken(token, otherId)).toBe(false);
    expect(verifyUnlockToken(`${token}x`, ownerId)).toBe(false);
  });

  it("blocks bootstrap and entry writes when a PIN is configured but unlock token is missing", async () => {
    const hash = await hashPin("4829");
    mocks.findSettings.mockResolvedValue({
      userId: ownerId,
      pinHash: hash,
      blurMode: true,
      targetReleaseDays: 180,
      targetFullDays: 365,
      startedOn: "2026-12-01",
    });

    const status = await getPrivateRoomStatus(ownerId, undefined);
    expect(status).toEqual({
      pinConfigured: true,
      unlocked: false,
      blurMode: true,
    });
    expect(status).not.toHaveProperty("pinHash");

    await expect(
      getPrivateRoomBootstrap(ownerId, "Asia/Jakarta", undefined),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      createPrivateEntry(ownerId, undefined, {
        loggedOn: "2026-12-10",
        entryKind: "clean_day",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("sets up or unlocks PIN and returns bootstrap data without exposing pinHash", async () => {
    mocks.findSettings.mockResolvedValueOnce(undefined);
    mocks.upsertSettings.mockImplementation(async (_tx, _uid, patch) => ({
      userId: ownerId,
      pinHash: patch.pinHash ?? null,
      blurMode: true,
      targetReleaseDays: 180,
      targetFullDays: 365,
      startedOn: "2026-12-10",
    }));

    const setupResult = await setupOrUnlockPrivateRoom(ownerId, {
      mode: "setup",
      pin: "4829",
    });
    expect(setupResult.token).toBeTruthy();
    const token = setupResult.token ?? "";
    expect(verifyUnlockToken(token, ownerId)).toBe(true);

    const savedHash = mocks.upsertSettings.mock.calls[0]?.[2]?.pinHash as string;
    mocks.findSettings.mockResolvedValue({
      userId: ownerId,
      pinHash: savedHash,
      blurMode: true,
      targetReleaseDays: 180,
      targetFullDays: 365,
      startedOn: "2026-12-10",
    });
    mocks.listEntries.mockResolvedValue([]);

    const bootstrap = await getPrivateRoomBootstrap(ownerId, "Asia/Jakarta", token);
    expect(bootstrap.settings.pinConfigured).toBe(true);
    expect(bootstrap.settings).not.toHaveProperty("pinHash");
    expect(bootstrap.recovery.burdenPercent).toBe(100);
  });
});
