import { expect, it } from "vitest";
import { widgetsCreate } from "@/server/modules/dashboard/schemas";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  WIDGET_KEYS,
  defaultWidgetsToAdd,
  isWidgetChartAllowed,
  widgetsOverlap,
} from "@/shared/dashboard/model";
import { buildWidgetReport } from "@/shared/dashboard/report-data";
import { summarizeRoutine } from "@/shared/dashboard/routine";

it("offers a starter widget for every report and keeps existing placements intact", () => {
  expect([...new Set(DEFAULT_DASHBOARD_LAYOUT.map((widget) => widget.widgetKey))].sort()).toEqual(
    [...WIDGET_KEYS].sort(),
  );
  expect(DEFAULT_DASHBOARD_LAYOUT.map((widget) => widget.widgetKey)).toContain("finance-cashflow");
  const existing = [
    {
      id: "saved",
      widgetKey: "tracked-time" as const,
      gridX: 3,
      gridY: 1,
      width: 6,
      height: 3,
      config: { days: 30 },
    },
  ];
  const added = defaultWidgetsToAdd(existing);
  expect(added.map((widget) => widget.widgetKey)).not.toContain("tracked-time");
  expect(added.every((widget) => !widgetsOverlap(widget, existing[0]!))).toBe(true);
  expect(
    added.every((widget, index) =>
      added.slice(index + 1).every((other) => !widgetsOverlap(widget, other)),
    ),
  ).toBe(true);
  expect(existing[0]?.config.days).toBe(30);
});

it("covers two routine measures and fills every row of the curated canvas", () => {
  expect(
    DEFAULT_DASHBOARD_LAYOUT.filter((widget) => widget.widgetKey === "daily-routine").map(
      (widget) => [widget.config?.metric, widget.config?.chart],
    ),
  ).toEqual([
    ["weekdays", "line"],
    ["habits", "bars"],
  ]);
  expect(DEFAULT_DASHBOARD_LAYOUT.every((widget) => widgetsCreate.safeParse(widget).success)).toBe(
    true,
  );

  const cells = new Set<string>();
  let height = 0;
  for (const widget of DEFAULT_DASHBOARD_LAYOUT) {
    height = Math.max(height, widget.gridY + widget.height);
    for (let x = widget.gridX; x < widget.gridX + widget.width; x++) {
      for (let y = widget.gridY; y < widget.gridY + widget.height; y++) {
        cells.add(`${x}:${y}`);
      }
    }
  }
  expect(cells.size).toBe(height * 12);
});

it("adds only the missing routine measure and leaves existing custom widgets alone", () => {
  const weekdays = {
    id: "custom-routine",
    widgetKey: "daily-routine" as const,
    gridX: 1,
    gridY: 0,
    width: 6,
    height: 2,
    config: { title: "My routine" },
  };
  const habits = {
    ...weekdays,
    id: "custom-habits",
    config: { metric: "habits" as const },
  };
  for (const [saved, missing] of [
    [weekdays, "habits"],
    [habits, "weekdays"],
  ] as const) {
    const added = defaultWidgetsToAdd([saved]);
    expect(
      added
        .filter((widget) => widget.widgetKey === "daily-routine")
        .map((widget) => widget.config?.metric),
    ).toEqual([missing]);
    expect(
      defaultWidgetsToAdd([
        saved,
        ...added.map((widget, index) => ({
          ...widget,
          id: String(index),
          config: widget.config ?? {},
        })),
      ]),
    ).toEqual([]);
  }
});

it("accepts persisted editor settings and prevents a share chart for signed cash flow", () => {
  const widget = { widgetKey: "finance-cashflow", gridX: 0, gridY: 0, width: 8, height: 3 };
  expect(
    widgetsCreate.safeParse({
      ...widget,
      config: { chart: "trend", months: 12, title: "Ledger review", rowLimit: 5 },
    }).success,
  ).toBe(true);
  expect(widgetsCreate.safeParse({ ...widget, config: { title: "x".repeat(81) } }).success).toBe(
    false,
  );
  expect(isWidgetChartAllowed("finance-cashflow", "donut")).toBe(false);
  expect(isWidgetChartAllowed("portfolio", "donut")).toBe(true);
});

it("uses compatible measures and keeps habit completion distinct from the overall rate", () => {
  expect(isWidgetChartAllowed("daily-routine", "line", "habits")).toBe(false);
  expect(isWidgetChartAllowed("daily-routine", "bars", "habits")).toBe(true);
  const routine = summarizeRoutine(
    [
      { id: "read", weekday: 1, title: "Reading" },
      { id: "run", weekday: 2, title: "Running" },
    ],
    { "2026-12-07:read": true },
    "2026-12-08",
  );
  const report = buildWidgetReport(
    "daily-routine",
    { metric: "habits" },
    {
      routine,
      today: "2026-12-08",
      timezone: "Asia/Jakarta",
      overview: null,
      categories: [],
      jobStatuses: [],
    },
  );
  expect(report?.primary.value).toBe(50);
  expect(report?.rows).toEqual([
    { label: "Reading", value: 100, hint: "1 / 1" },
    { label: "Running", value: 0, hint: "0 / 1" },
  ]);
});
