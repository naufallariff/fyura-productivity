import { expect, it } from "vitest";
import { summarizeTimeBlocks } from "@/server/modules/daily-tracker/metrics";
it("separates explicit night sleep while preserving legacy rest and naps", () => {
  const from = new Date("2026-12-10T00:00Z");
  const until = new Date("2026-12-11T12:00Z");
  const blocks = [
    {
      categoryId: "sleep",
      categoryName: " Night Sleep ",
      startedAt: new Date("2026-12-10T23:00Z"),
      endedAt: new Date("2026-12-11T07:00Z"),
      isFocus: true,
    },
    {
      categoryId: "rest",
      categoryName: "Rest",
      startedAt: new Date("2026-12-11T08:00Z"),
      endedAt: new Date("2026-12-11T08:30Z"),
      isFocus: false,
    },
  ];
  const result = summarizeTimeBlocks(blocks, from, until);
  expect(result.uniqueMinutes).toBe(30);
  expect(result.recordedMinutes).toBe(30);
  expect(result.focusMinutes).toBe(0);
  expect(result.categories).toEqual([{ categoryId: "rest", minutes: 30 }]);
  expect(result.nightSleep?.uniqueMinutes).toBe(480);
  expect(result.nightSleep?.sessions[0]?.endedAt).toEqual(blocks[0]!.endedAt.toISOString());
});
it("clips sleep at reporting boundaries and keeps unknown categories as activity", () => {
  const result = summarizeTimeBlocks(
    [
      {
        categoryId: "s",
        categoryName: "Night Sleep",
        startedAt: new Date("2026-12-10T23:00Z"),
        endedAt: new Date("2026-12-11T07:00Z"),
        isFocus: false,
      },
      {
        categoryId: "legacy",
        startedAt: new Date("2026-12-11T00:00Z"),
        endedAt: new Date("2026-12-11T00:15Z"),
        isFocus: false,
      },
    ],
    new Date("2026-12-11T00:00Z"),
    new Date("2026-12-11T06:00Z"),
  );
  expect(result.nightSleep?.uniqueMinutes).toBe(360);
  expect(result.nightSleep?.sessions[0]?.endedAt).toBeNull();
  expect(result.nightSleep?.sessions[0]?.clipped).toBe(true);
  expect(result.uniqueMinutes).toBe(15);
});
it("recognizes explicit Night Sleep activity in legacy Rest without moving naps", () => {
  const from = new Date("2026-12-11T00:00Z"),
    until = new Date("2026-12-12T00:00Z");
  const base = {
    categoryId: "rest",
    categoryName: "Rest",
    startedAt: from,
    endedAt: new Date("2026-12-11T01:00Z"),
    isFocus: false,
  };
  const result = summarizeTimeBlocks(
    [
      { ...base, activity: "Night Sleep" },
      { ...base, activity: "nap" },
    ],
    from,
    until,
  );
  expect(result.uniqueMinutes).toBe(60);
  expect(result.recordedMinutes).toBe(60);
  expect(result.nightSleep.uniqueMinutes).toBe(60);
});
