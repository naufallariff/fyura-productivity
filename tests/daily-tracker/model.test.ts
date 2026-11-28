import { describe, expect, it } from "vitest";
import {
  dayRange,
  localInstant,
  localDate,
  shiftDate,
  weekKey,
  dragRange,
  layoutBlocks,
} from "@/shared/daily-tracker/model";
import { readWeekState } from "@/shared/daily-tracker/browser-state";

describe("Daily date and calendar boundaries", () => {
  it("uses the account timezone rather than the device day", () => {
    expect(localDate(new Date("2026-11-28T18:00:00Z"), "Asia/Jakarta")).toBe("2026-11-29");
    expect(dayRange("2026-11-28", "Asia/Jakarta")).toEqual({
      from: "2026-11-27T17:00:00.000Z",
      until: "2026-11-28T17:00:00.000Z",
    });
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("keeps 23 and 25 hour reporting days intact", () => {
    for (const [date, hours] of [
      ["2026-03-08", 23],
      ["2026-11-01", 25],
    ] as const) {
      const range = dayRange(date, "America/New_York");
      expect((Date.parse(range.until) - Date.parse(range.from)) / 3600000).toBe(hours);
    }
    expect(() => localInstant("2026-03-08", "02:30", "America/New_York")).toThrow();
    expect(localInstant("2026-11-01", "01:30", "America/New_York")).toBe(
      "2026-11-01T05:30:00.000Z",
    );
  });
  it("snaps reverse and out-of-bounds drags without zero-length ranges", () => {
    expect(dragRange(630, 540)).toEqual({ start: 540, end: 645 });
    expect(dragRange(-100, 9999)).toEqual({ start: 0, end: 1440 });
    expect(dragRange(1440, 1440)).toEqual({ start: 1425, end: 1440 });
  });
  it("gives overlapping intervals separate lanes and reuses lanes", () => {
    const layout = layoutBlocks([
      { id: "a", start: 60, end: 180 },
      { id: "b", start: 90, end: 120 },
      { id: "c", start: 180, end: 240 },
    ]);
    expect(layout.map(({ lane, lanes }) => [lane, lanes])).toEqual([
      [0, 2],
      [1, 2],
      [0, 1],
    ]);
  });
});

describe("browser-only weekly records", () => {
  it("expires at Monday midnight in the account timezone, including reopening", () => {
    expect(weekKey(new Date("2026-11-29T16:59:59Z"), "Asia/Jakarta")).toBe("2026-11-23");
    const now = new Date("2026-11-29T17:00:00Z");
    expect(weekKey(now, "Asia/Jakarta")).toBe("2026-11-30");
    expect(
      readWeekState(
        JSON.stringify({ week: "2026-11-23", checks: { "2026-11-29:a": true }, history: [] }),
        now,
        "Asia/Jakarta",
      ).checks,
    ).toEqual({});
  });
  it("retains date-separated current-week checkmarks and rejects malformed storage", () => {
    const now = new Date("2026-11-28T10:00:00Z");
    const state = readWeekState(
      JSON.stringify({
        week: "2026-11-23",
        checks: { "2026-11-23:a": true, "2026-11-24:a": false },
        history: [],
      }),
      now,
      "Asia/Jakarta",
    );
    expect(state.checks["2026-11-23:a"]).toBe(true);
    expect(state.checks["2026-11-24:a"]).toBe(false);
    expect(readWeekState("broken", now, "Asia/Jakarta").checks).toEqual({});
  });
});
