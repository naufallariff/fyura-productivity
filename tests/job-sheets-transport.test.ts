import { describe, it, expect } from "vitest";
import {
  createJobSheetsTransport,
  JOB_SHEET_IDS,
} from "../src/server/modules/job-tracker/sheets-transport";
import { SHEET_TABS } from "../src/server/modules/job-tracker/sheets-rules";
describe("Job Sheets transport", () => {
  it("batches only the three Job ranges and writes RAW values without touching master dropdown sources", async () => {
    const calls: { url: string; body: unknown }[] = [];
    const api = createJobSheetsTransport("synthetic", async (url, init) => {
      calls.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null });
      return Response.json(
        String(url).includes("batchGet")
          ? {
              valueRanges: JOB_SHEET_IDS.map((sheetId) => ({
                values: [],
                dataFilters: [{ gridRange: { sheetId } }],
                valueRange: { values: [] },
              })),
            }
          : {},
      );
    });
    await api.read();
    await api.write(
      [
        {
          kind: "statuses",
          id: "Applied",
          values: { name: "Applied", outcome: "open", position: 1 },
          row: 2,
        },
      ],
      [],
      [1, 1, 1],
      [1000, 1000, 1000],
    );
    expect(calls[0]!.body).toMatchObject({
      dataFilters: JOB_SHEET_IDS.map((sheetId, index) => ({
        gridRange: {
          sheetId,
          startRowIndex: 0,
          startColumnIndex: 0,
          endColumnIndex: [19, 7, 9][index],
        },
      })),
    });
    expect(calls[1]!.body).toEqual({
      valueInputOption: "RAW",
      data: [
        {
          dataFilter: {
            gridRange: {
              sheetId: 454698186,
              startRowIndex: 1,
              endRowIndex: 2,
              startColumnIndex: 0,
              endColumnIndex: 3,
            },
          },
          majorDimension: "ROWS",
          values: [["Applied", "open", 1]],
        },
      ],
    });
  });
  it("rejects a renamed tab instead of writing by a coincidentally matching title", async () => {
    const api = createJobSheetsTransport("synthetic", async () =>
      Response.json({
        sheets: SHEET_TABS.map((title, i) => ({
          properties: { title, sheetId: JOB_SHEET_IDS[i]! + 1 },
        })),
      }),
    );
    await expect(api.metadata()).rejects.toThrow(/tab ID/);
  });
  it("rejects an oversized Job grid rather than silently ignoring rows beyond the sync limit", async () => {
    const api = createJobSheetsTransport("synthetic", async () =>
      Response.json({
        sheets: SHEET_TABS.map((title, index) => ({
          properties: {
            title,
            sheetId: JOB_SHEET_IDS[index],
            gridProperties: { rowCount: index === 0 ? 5002 : 1000 },
          },
        })),
      }),
    );
    await expect(api.metadata()).rejects.toThrow(/5000/);
  });
  it("does not retry uncertain writes, and performs no write for unchanged data", async () => {
    let calls = 0;
    const api = createJobSheetsTransport("synthetic", async () => {
      calls++;
      throw Error("offline");
    });
    await api.write([], [], [], []);
    expect(calls).toBe(0);
    await expect(
      api.write(
        [
          {
            kind: "statuses",
            id: "Applied",
            values: { name: "Applied", outcome: "open", position: 1 },
            row: 2,
          },
        ],
        [],
        [1, 1, 1],
        [1000, 1000, 1000],
      ),
    ).rejects.toThrow(/uncertain/);
    expect(calls).toBe(1);
  });
  it("surfaces authorization and rate-limit errors without leaking response bodies", async () => {
    for (const status of [401, 403, 429]) {
      const api = createJobSheetsTransport("synthetic", async () =>
        Response.json({ secret: "private" }, { status }),
      );
      await expect(api.read()).rejects.not.toThrow(/private/);
    }
    const denied = createJobSheetsTransport("synthetic", async () =>
      Response.json(
        { error: { status: "PERMISSION_DENIED", message: "private detail" } },
        { status: 403 },
      ),
    );
    await expect(
      denied.write(
        [
          {
            kind: "statuses",
            id: "Applied",
            values: { name: "Applied", outcome: "open", position: 1 },
            row: 2,
          },
        ],
        [],
        [1, 1, 1],
        [1000, 1000, 1000],
      ),
    ).rejects.toThrow(/HTTP 403 PERMISSION_DENIED/);
    const badRange = createJobSheetsTransport("synthetic", async () =>
      Response.json(
        { error: { status: "INVALID_ARGUMENT", message: "Range exceeds grid limits secret-id" } },
        { status: 400 },
      ),
    );
    await expect(
      badRange.write(
        [
          {
            kind: "statuses",
            id: "Applied",
            values: { name: "Applied", outcome: "open", position: 1 },
            row: 2,
          },
        ],
        [],
        [1, 1, 1],
        [1000, 1000, 1000],
      ),
    ).rejects.toThrow(/HTTP 400 INVALID_ARGUMENT · grid limit exceeded/);
  });
  it("rejects tabs with too few columns for sync writes", async () => {
    const api = createJobSheetsTransport("synthetic", async () =>
      Response.json({
        sheets: SHEET_TABS.map((title, index) => ({
          properties: {
            title,
            sheetId: JOB_SHEET_IDS[index],
            gridProperties: { rowCount: 100, columnCount: index === 0 ? 18 : 10 },
          },
        })),
      }),
    );
    await expect(api.metadata()).rejects.toThrow(/at least 19 columns/);
  });
});
