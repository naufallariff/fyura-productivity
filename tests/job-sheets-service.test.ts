import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  google: vi.fn(),
  token: vi.fn(),
  state: vi.fn(),
  update: vi.fn(),
  local: vi.fn(),
  apply: vi.fn(),
  metadata: vi.fn(),
  read: vi.fn(),
  write: vi.fn(),
}));
vi.mock("../src/server/modules/google/service", () => ({
  getGoogleConnectionStatus: mocks.google,
  getValidGoogleAccessToken: mocks.token,
}));
vi.mock("../src/server/db/tx", () => ({
  withUser: async (_user: string, fn: (tx: unknown) => unknown) => fn({}),
}));
vi.mock("../src/server/modules/job-tracker/sheets-repository", () => ({
  findState: mocks.state,
  updateState: mocks.update,
  readLocked: mocks.local,
  applyPull: mocks.apply,
  setEnabled: vi.fn(),
}));
vi.mock("../src/server/modules/job-tracker/sheets-transport", () => ({
  JOB_SPREADSHEET_ID: "book",
  createJobSheetsTransport: () => ({
    metadata: mocks.metadata,
    read: mocks.read,
    write: mocks.write,
  }),
}));
import { syncJobSheets } from "../src/server/modules/job-tracker/sheets-service";
import {
  APP_HEADERS,
  MASTER_HEADERS,
  EVENT_HEADERS,
} from "../src/server/modules/job-tracker/sheets-rules";
describe("Job sync coordinator", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const state = {
      enabled: true,
      baseline: {},
      conflicts: [],
      lastAttemptAt: null,
      leaseUntil: null,
      leaseToken: null,
    };
    mocks.update.mockImplementation(
      async (_tx: unknown, _userId: string, values: Record<string, unknown>) => {
        Object.assign(state, values);
      },
    );
    mocks.google.mockResolvedValue({
      connected: true,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    mocks.token.mockResolvedValue("synthetic");
    mocks.state.mockResolvedValue(state);
    mocks.local.mockResolvedValue([]);
    mocks.metadata.mockResolvedValue([1000, 1000, 1000]);
    mocks.read.mockResolvedValue([[APP_HEADERS], [MASTER_HEADERS], [EVENT_HEADERS]]);
  });
  it("requires dedicated write consent before Google reads or writes", async () => {
    mocks.google.mockResolvedValue({
      connected: true,
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    });
    await expect(syncJobSheets("owner-a")).rejects.toThrow(/reconnect/i);
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.write).not.toHaveBeenCalled();
  });
  it("commits an unchanged baseline without a Google write", async () => {
    await syncJobSheets("owner-a");
    expect(mocks.read).toHaveBeenCalledTimes(1);
    expect(mocks.write).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledWith(
      expect.anything(),
      "owner-a",
      expect.objectContaining({ baseline: {}, conflicts: [] }),
      expect.any(String),
    );
  });
  it("does not make Google calls during cooldown", async () => {
    mocks.state.mockResolvedValue({ enabled: true, lastAttemptAt: new Date(), leaseUntil: null });
    await expect(syncJobSheets("owner-a")).rejects.toThrow(/wait/i);
    expect(mocks.metadata).not.toHaveBeenCalled();
  });
  it("detects a changed preflight workbook and never writes or imports stale data", async () => {
    mocks.local.mockResolvedValue([
      {
        kind: "statuses",
        id: "Applied",
        values: { name: "Applied", outcome: "open", position: 1 },
      },
    ]);
    mocks.read
      .mockResolvedValueOnce([[APP_HEADERS], [MASTER_HEADERS], [EVENT_HEADERS]])
      .mockResolvedValueOnce([
        [APP_HEADERS],
        [MASTER_HEADERS, ["Applied", "open", 3]],
        [EVENT_HEADERS],
      ]);
    await expect(syncJobSheets("owner-a")).rejects.toThrow(/changed/i);
    expect(mocks.write).not.toHaveBeenCalled();
    expect(mocks.apply).not.toHaveBeenCalled();
  });
});
