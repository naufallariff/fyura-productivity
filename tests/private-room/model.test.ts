import { describe, expect, it } from "vitest";
import {
  BRAIN_REGIONS,
  STATE_TAGS,
  computeRecoveryState,
  summarizeTriggers,
  type PrivateEntry,
} from "@/shared/private-room/model";

function makeEntry(
  overrides: Partial<PrivateEntry> & Pick<PrivateEntry, "loggedOn" | "entryKind">,
): PrivateEntry {
  return {
    id: `entry-${overrides.loggedOn}-${overrides.entryKind}`,
    intensity: null,
    stateTags: [],
    cueTrigger: null,
    strategy: null,
    notes: null,
    occurredAt: `${overrides.loggedOn}T12:00:00.000Z`,
    ...overrides,
  };
}

describe("private room neuroscience recovery model", () => {
  it("starts at 100% neural burden and reaches 100% release at 180 clean days and 0% burden at 365 clean days", () => {
    const start = computeRecoveryState([], {
      today: "2027-01-01",
      targetReleaseDays: 180,
      targetFullDays: 365,
    });
    expect(start.burdenPercent).toBe(100);
    expect(start.clarityPercent).toBe(0);
    expect(start.phase).toBe("acute");

    const day180Entries: PrivateEntry[] = Array.from({ length: 180 }, (_, index) => {
      const date = new Date(Date.UTC(2026, 6, 5 + index)).toISOString().slice(0, 10);
      return makeEntry({ loggedOn: date, entryKind: "clean_day" });
    });
    const atRelease = computeRecoveryState(day180Entries, {
      today: "2026-12-31",
      targetReleaseDays: 180,
      targetFullDays: 365,
    });
    expect(atRelease.releaseProgressPercent).toBe(100);
    expect(atRelease.burdenPercent).toBeCloseTo(25, 1);
    expect(atRelease.clarityPercent).toBeCloseTo(75, 1);
    expect(atRelease.phase).toBe("consolidation");

    const day365Entries: PrivateEntry[] = Array.from({ length: 365 }, (_, index) => {
      const date = new Date(Date.UTC(2027, 0, 1 + index)).toISOString().slice(0, 10);
      return makeEntry({ loggedOn: date, entryKind: "clean_day" });
    });
    const atFullYear = computeRecoveryState(day365Entries, {
      today: "2027-12-31",
      targetReleaseDays: 180,
      targetFullDays: 365,
    });
    expect(atFullYear.burdenPercent).toBe(0);
    expect(atFullYear.clarityPercent).toBe(100);
    expect(atFullYear.fullYearProgressPercent).toBe(100);
  });

  it("models 3 clean days followed by 1 lapse as partial regression without resetting to 100% burden", () => {
    const threeClean = computeRecoveryState(
      [
        makeEntry({ loggedOn: "2026-12-01", entryKind: "clean_day" }),
        makeEntry({ loggedOn: "2026-12-02", entryKind: "clean_day" }),
        makeEntry({ loggedOn: "2026-12-03", entryKind: "clean_day" }),
      ],
      { today: "2026-12-03", targetReleaseDays: 180, targetFullDays: 365 },
    );
    expect(threeClean.burdenPercent).toBeLessThan(100);

    const afterSingleLapse = computeRecoveryState(
      [
        makeEntry({ loggedOn: "2026-12-01", entryKind: "clean_day" }),
        makeEntry({ loggedOn: "2026-12-02", entryKind: "clean_day" }),
        makeEntry({ loggedOn: "2026-12-03", entryKind: "clean_day" }),
        makeEntry({
          loggedOn: "2026-12-04",
          entryKind: "lapse",
          intensity: 6,
          stateTags: ["tired", "late_night"],
        }),
      ],
      { today: "2026-12-04", targetReleaseDays: 180, targetFullDays: 365 },
    );

    // A single lapse increases burden relative to day 3, but preserves partial neural gains (< 100%).
    expect(afterSingleLapse.burdenPercent).toBeGreaterThan(threeClean.burdenPercent);
    expect(afterSingleLapse.burdenPercent).toBeLessThan(100);
    expect(afterSingleLapse.currentStreak).toBe(0);
    expect(afterSingleLapse.longestStreak).toBe(3);
  });

  it("penalizes clustered lapses more steeply than an isolated lapse and rewards urge resistance on PFC health", () => {
    const baseDays = Array.from({ length: 10 }, (_, index) => {
      const date = new Date(Date.UTC(2026, 11, 1 + index)).toISOString().slice(0, 10);
      return makeEntry({ loggedOn: date, entryKind: "clean_day" });
    });

    const singleLapse = computeRecoveryState(
      [...baseDays, makeEntry({ loggedOn: "2026-12-11", entryKind: "lapse" })],
      { today: "2026-12-11", targetReleaseDays: 180, targetFullDays: 365 },
    );

    const clusteredLapses = computeRecoveryState(
      [
        ...baseDays,
        makeEntry({ loggedOn: "2026-12-11", entryKind: "lapse" }),
        makeEntry({ loggedOn: "2026-12-12", entryKind: "lapse" }),
      ],
      { today: "2026-12-12", targetReleaseDays: 180, targetFullDays: 365 },
    );

    expect(clusteredLapses.burdenPercent - singleLapse.burdenPercent).toBeGreaterThan(
      singleLapse.burdenPercent -
        computeRecoveryState(baseDays, {
          today: "2026-12-10",
          targetReleaseDays: 180,
          targetFullDays: 365,
        }).burdenPercent,
    );

    const withResisted = computeRecoveryState(
      [
        ...baseDays,
        makeEntry({ loggedOn: "2026-12-11", entryKind: "urge_resisted", intensity: 8 }),
      ],
      { today: "2026-12-11", targetReleaseDays: 180, targetFullDays: 365 },
    );
    expect(withResisted.regionHealth.pfc).toBeGreaterThan(
      computeRecoveryState(baseDays, {
        today: "2026-12-10",
        targetReleaseDays: 180,
        targetFullDays: 365,
      }).regionHealth.pfc,
    );
  });

  it("summarizes top psychological state tags and defines all 4 brain regions", () => {
    expect(BRAIN_REGIONS.map((r) => r.id)).toEqual(["pfc", "nac", "amygdala", "acc"]);
    expect(STATE_TAGS.length).toBeGreaterThanOrEqual(6);

    const summary = summarizeTriggers([
      makeEntry({
        loggedOn: "2026-12-01",
        entryKind: "urge_resisted",
        intensity: 7,
        stateTags: ["stressed", "late_night"],
        cueTrigger: "Doomscrolling",
      }),
      makeEntry({
        loggedOn: "2026-12-02",
        entryKind: "lapse",
        intensity: 8,
        occurrenceCount: 4,
        stateTags: ["stressed", "tired"],
        cueTrigger: "Doomscrolling",
      }),
    ]);

    expect(summary.topStates[0]).toEqual({ tag: "stressed", count: 5 });
    expect(summary.topCues[0]).toEqual({ cue: "Doomscrolling", count: 5 });
    expect(summary.averageIntensity).toBe(7.5);
  });
});
