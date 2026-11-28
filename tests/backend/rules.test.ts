import { describe, expect, it } from "vitest";
import { validateTimeBlock } from "@/server/modules/daily-tracker/rules";
import { validateScheduleItem } from "@/server/modules/weekly-scheduler/rules";
import { summarizeTimeBlocks } from "@/server/modules/daily-tracker/metrics";

describe("actual activity and weekly agenda", () => {
  it("accepts an ongoing activity whose end is later than now", () => {
    const now = new Date("2026-11-28T09:00:00Z");
    expect(() =>
      validateTimeBlock(
        { startedAt: new Date("2026-11-28T08:00:00Z"), endedAt: new Date("2026-11-28T10:00:00Z") },
        now,
      ),
    ).not.toThrow();
    expect(() =>
      validateTimeBlock(
        { startedAt: new Date("2026-11-28T10:00:00Z"), endedAt: new Date("2026-11-28T11:00:00Z") },
        now,
      ),
    ).toThrow();
  });
  it("supports independent agenda ranges and midnight crossings", () => {
    expect(() =>
      validateScheduleItem({ startMinute: 23 * 60, endMinute: 30, endDayOffset: 1 }),
    ).not.toThrow();
    expect(() =>
      validateScheduleItem({ startMinute: 600, endMinute: 500, endDayOffset: 0 }),
    ).toThrow();
  });
  it("clips actual intervals and distinguishes overlap from unique elapsed time", () => {
    const result = summarizeTimeBlocks(
      [
        {
          categoryId: "work",
          startedAt: new Date("2026-11-28T07:00:00Z"),
          endedAt: new Date("2026-11-28T10:00:00Z"),
          isFocus: true,
        },
        {
          categoryId: "work",
          startedAt: new Date("2026-11-28T09:00:00Z"),
          endedAt: new Date("2026-11-28T11:00:00Z"),
          isFocus: true,
        },
      ],
      new Date("2026-11-28T08:00:00Z"),
      new Date("2026-11-28T10:00:00Z"),
    );
    expect(result.recordedMinutes).toBe(180);
    expect(result.uniqueMinutes).toBe(120);
    expect(result.overlapMinutes).toBe(60);
    expect(result.focusMinutes).toBe(120);
  });
});
