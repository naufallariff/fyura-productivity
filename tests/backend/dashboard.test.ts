import { describe, expect, it } from "vitest";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  clampDays,
  clampWidgetPlacement,
  findNextSlot,
  formatMinutes,
  snapMovedWidget,
  snapResizedWidget,
  sortWidgets,
  summarizeJobPipeline,
  summarizeOverviewTasks,
  widgetDateRange,
  widgetsOverlap,
} from "@/shared/dashboard/model";

describe("dashboard domain helpers", () => {
  it("clamps widget placement within the 12-column grid", () => {
    expect(clampWidgetPlacement({ gridX: 10, gridY: -2, width: 6, height: 0 })).toEqual({
      gridX: 6,
      gridY: 0,
      width: 6,
      height: 1,
    });
    expect(clampWidgetPlacement({ gridX: 0, gridY: 3, width: 20, height: 150 })).toEqual({
      gridX: 0,
      gridY: 3,
      width: 12,
      height: 100,
    });
  });

  it("uses a non-overlapping asymmetric KPI-first bento default layout", () => {
    for (let i = 0; i < DEFAULT_DASHBOARD_LAYOUT.length; i += 1) {
      const a = DEFAULT_DASHBOARD_LAYOUT[i]!;
      expect(a.gridX + a.width).toBeLessThanOrEqual(12);
      for (let j = i + 1; j < DEFAULT_DASHBOARD_LAYOUT.length; j += 1) {
        expect(widgetsOverlap(a, DEFAULT_DASHBOARD_LAYOUT[j]!)).toBe(false);
      }
    }
  });

  it("snaps canvas drag-move and drag-resize within grid bounds", () => {
    expect(snapMovedWidget({ gridX: 2, gridY: 1, width: 5, height: 2 }, 6, -3)).toEqual({
      gridX: 7,
      gridY: 0,
      width: 5,
      height: 2,
    });

    expect(snapResizedWidget({ gridX: 5, gridY: 0, width: 5, height: 2 }, 5, -2, 3, 1)).toEqual({
      gridX: 5,
      gridY: 0,
      width: 7,
      height: 1,
    });
    expect(
      snapResizedWidget({ gridX: 5, gridY: 2, width: 5, height: 2 }, -2, -1, 3, 1, "nw"),
    ).toEqual({ gridX: 3, gridY: 1, width: 7, height: 3 });
  });

  it("finds the first non-overlapping slot on the 12-column grid", () => {
    const existing = [
      { gridX: 0, gridY: 0, width: 6, height: 2 },
      { gridX: 6, gridY: 0, width: 4, height: 1 },
    ];
    expect(findNextSlot(existing, 2, 1)).toEqual({ gridX: 10, gridY: 0 });
    expect(findNextSlot(existing, 6, 1)).toEqual({ gridX: 6, gridY: 1 });
    expect(findNextSlot(existing, 8, 2)).toEqual({ gridX: 0, gridY: 2 });
    expect(
      widgetsOverlap(
        { gridX: 0, gridY: 0, width: 6, height: 2 },
        { gridX: 5, gridY: 1, width: 4, height: 2 },
      ),
    ).toBe(true);
  });

  it("sorts widgets by row, column, and id", () => {
    const sorted = sortWidgets([
      { id: "b", gridX: 6, gridY: 0 },
      { id: "c", gridX: 0, gridY: 1 },
      { id: "a", gridX: 0, gridY: 0 },
    ]);
    expect(sorted.map((w) => w.id)).toEqual(["a", "b", "c"]);
  });

  it("computes timezone-aware date ranges and clamps days", () => {
    expect(clampDays(undefined, 7)).toBe(7);
    expect(clampDays(0, 7)).toBe(1);
    expect(clampDays(500, 7)).toBe(366);
    const range = widgetDateRange("2026-11-29", 7, "Asia/Jakarta");
    expect(range.startDate).toBe("2026-11-23");
    expect(range.endDate).toBe("2026-11-29");
    expect(range.from).toBe("2026-11-22T17:00:00.000Z");
    expect(range.until).toBe("2026-11-29T17:00:00.000Z");
  });

  it("formats minutes and summarizes project tasks and job pipeline", () => {
    expect(formatMinutes(0)).toBe("0m");
    expect(formatMinutes(45)).toBe("45m");
    expect(formatMinutes(125)).toBe("2h 05m");

    expect(
      summarizeOverviewTasks([
        { done: false, total: 5 },
        { done: true, total: 3 },
      ]),
    ).toEqual({ done: 3, remaining: 5, total: 8, percent: 38 });

    const pipeline = summarizeJobPipeline(
      [
        { status: "Custom", total: 2 },
        { status: "Interview", total: 3 },
        { status: "Offer", total: 1 },
      ],
      [
        { id: "1", name: "Interview", outcome: "open", position: 3 },
        { id: "2", name: "Offer", outcome: "successful", position: 4 },
      ],
    );
    expect(pipeline.totalApplications).toBe(6);
    expect(pipeline.outcomeTotals).toEqual({
      open: 3,
      successful: 1,
      unsuccessful: 0,
      withdrawn: 0,
      unclassified: 2,
    });
    expect(pipeline.stages.map((s) => s.status)).toEqual(["Interview", "Offer", "Custom"]);
  });
});
