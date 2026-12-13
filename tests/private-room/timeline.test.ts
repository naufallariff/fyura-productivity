import { expect, it } from "vitest";
import { summarizeHabitTimeline } from "@/shared/private-room/timeline";

it("counts a mixed day as a slip, omits missing days and keeps zero distinct from missing", () => {
  const report = summarizeHabitTimeline(
    [
      { loggedOn: "2026-12-10", entryKind: "clean_day", intensity: null },
      { loggedOn: "2026-12-12", entryKind: "urge_resisted", intensity: 7 },
      { loggedOn: "2026-12-12", entryKind: "lapse", intensity: 8 },
      { loggedOn: "2026-12-13", entryKind: "urge_resisted", intensity: 6 },
      { loggedOn: "2026-12-14", entryKind: "clean_day", intensity: null },
    ],
    "2026-12-13",
  );
  expect(report.days.slice(-4).map((day) => day.status)).toEqual([
    "clean",
    "missing",
    "slip",
    "resisted",
  ]);
  expect(report.days.at(-2)).toMatchObject({
    resisted: 1,
    slips: 1,
    peakIntensity: 8,
    rollingRate: 50,
  });
  expect(report.days.at(-1)).toMatchObject({ rollingRate: 67, recordedInWindow: 3, change: 17 });
  expect(report.days[0]?.rollingRate).toBeNull();
  expect(report.logged).toBe(3);
  expect(report.daysWithoutSlip).toBe(2);
});

it("keeps day counts independent from grouped events and compares rates across unequal coverage", () => {
  const report = summarizeHabitTimeline(
    [
      { loggedOn: "2026-12-05", entryKind: "lapse", intensity: null, occurrenceCount: 4 },
      { loggedOn: "2026-12-12", entryKind: "lapse", intensity: 7, occurrenceCount: 5 },
      { loggedOn: "2026-12-12", entryKind: "urge_resisted", intensity: 8, occurrenceCount: 3 },
      { loggedOn: "2026-12-13", entryKind: "clean_day", intensity: null },
    ],
    "2026-12-13",
    7,
  );
  expect(report.logged).toBe(2);
  expect(report.slipDays).toBe(1);
  expect(report.days.at(-2)).toMatchObject({
    slips: 5,
    resisted: 3,
    peakIntensity: 8,
    status: "slip",
  });
  expect(report.comparison).toMatchObject({
    current: { slipEvents: 5, loggedDays: 2, slipRate: 2.5 },
    previous: { slipEvents: 4, loggedDays: 1, slipRate: 4 },
    relativeChange: -37.5,
  });
});

it("uses only explicit first local times to describe spacing between separate batches", () => {
  const report = summarizeHabitTimeline(
    [
      {
        loggedOn: "2026-12-13",
        entryKind: "lapse",
        intensity: 6,
        occurrenceCount: 3,
        happenedMinute: 1380,
      },
      {
        loggedOn: "2026-12-13",
        entryKind: "lapse",
        intensity: 4,
        occurrenceCount: 1,
        happenedMinute: 1320,
      },
      { loggedOn: "2026-12-13", entryKind: "lapse", intensity: null, occurrenceCount: 2 },
      { loggedOn: "2026-12-13", entryKind: "urge_resisted", intensity: 5, happenedMinute: 1330 },
    ],
    "2026-12-13",
    7,
  );
  const day = report.days.at(-1);
  expect(day).toMatchObject({ slips: 6, resisted: 1, shortestSlipClockGap: 60 });
  expect(day?.timedEntries.map((entry) => [entry.minute, entry.kind, entry.count])).toEqual([
    [1320, "lapse", 1],
    [1330, "urge_resisted", 1],
    [1380, "lapse", 3],
  ]);
  expect(report.comparison.relativeChange).toBeNull();
});
