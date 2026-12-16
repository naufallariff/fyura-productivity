import { dayRange, shiftDate } from "@/shared/daily-tracker/model";
import type { JobStatus, Outcome } from "@/shared/job-tracker/model";

export const WIDGET_KEYS = [
  "finance-cashflow",
  "portfolio",
  "focus-share",
  "daily-routine",
  "time-allocation",
  "night-sleep",
  "tracked-time",
  "project-progress",
  "job-pipeline",
  "notes",
] as const;
export type WidgetKey = (typeof WIDGET_KEYS)[number];

export const WIDGET_CHARTS = ["stat", "bars", "donut", "trend", "line", "table"] as const;
export type WidgetChart = (typeof WIDGET_CHARTS)[number];

export const WIDGET_CHART_LABELS: Record<WidgetChart, string> = {
  stat: "Key figure",
  bars: "Horizontal bars",
  donut: "Doughnut",
  trend: "Monthly columns",
  line: "Line",
  table: "Table",
};

export const WIDGET_METRICS = ["net", "inflow", "outflow", "weekdays", "habits"] as const;
export type WidgetMetric = (typeof WIDGET_METRICS)[number];
export const WIDGET_METRIC_OPTIONS: Partial<
  Record<WidgetKey, readonly { value: WidgetMetric; label: string }[]>
> = {
  "finance-cashflow": [
    { value: "net", label: "Net cash flow" },
    { value: "inflow", label: "Inflows" },
    { value: "outflow", label: "Outflows" },
  ],
  "daily-routine": [
    { value: "weekdays", label: "Completion by day" },
    { value: "habits", label: "Completion by habit" },
  ],
};

export function isWidgetMetricAllowed(key: WidgetKey, metric: WidgetMetric) {
  return WIDGET_METRIC_OPTIONS[key]?.some((option) => option.value === metric) ?? false;
}

export interface DashboardWidgetConfig {
  days?: number;
  months?: number;
  chart?: WidgetChart;
  metric?: WidgetMetric;
  title?: string;
  rowLimit?: number;
}

export interface DashboardWidget {
  id: string;
  widgetKey: WidgetKey;
  gridX: number;
  gridY: number;
  width: number;
  height: number;
  config: DashboardWidgetConfig;
}

export interface DashboardWidgetInput {
  widgetKey: WidgetKey;
  gridX: number;
  gridY: number;
  width: number;
  height: number;
  config?: DashboardWidgetConfig;
}

export interface OverviewData {
  today: string;
  activeProjects: number;
  tasks: { done: boolean; total: number }[];
  jobPipeline: { status: string; total: number }[];
  followUpsDue: number;
}

export interface WidgetMeta {
  key: WidgetKey;
  title: string;
  description: string;
  href: string;
  linkLabel: string;
  tone: "neutral" | "ink" | "aqua" | "violet" | "blue" | "pink" | "lime" | "orange";
  defaultWidth: number;
  defaultHeight: number;
  minWidth: number;
  minHeight: number;
  supportsDays: boolean;
  defaultDays: number;
  supportsMonths?: boolean;
  charts: readonly WidgetChart[];
  source: string;
  calculation: string;
  purpose: string;
}

function report(
  key: WidgetKey,
  title: string,
  href: string,
  source: string,
  purpose: string,
  calculation: string,
  charts: readonly WidgetChart[],
  size: [number, number],
  options: Pick<WidgetMeta, "supportsDays" | "supportsMonths"> & { tone?: WidgetMeta["tone"] },
): WidgetMeta {
  return {
    key,
    title,
    href,
    source,
    purpose,
    calculation,
    charts,
    description: purpose,
    linkLabel: "Open source",
    tone: options.tone ?? "neutral",
    defaultWidth: size[0],
    defaultHeight: size[1],
    minWidth: 3,
    minHeight: 1,
    defaultDays: 7,
    ...options,
  };
}

export const WIDGET_CATALOG: Record<WidgetKey, WidgetMeta> = {
  "finance-cashflow": report(
    "finance-cashflow",
    "Personal finances",
    "/finance/cashflow",
    "Finance · synced ledger",
    "Compare monthly inflows, outflows, and net cash flow.",
    "Net is inflow minus outflow. Cash flow uses the selected latest recorded months; net worth is the all-records finance snapshot.",
    ["trend", "line", "bars", "table", "stat"],
    [8, 3],
    { supportsDays: false, supportsMonths: true },
  ),
  portfolio: report(
    "portfolio",
    "Portfolio allocation",
    "/finance/portfolio",
    "Finance · synced holdings",
    "See how market value is distributed across asset classes.",
    "Each asset class share is market value divided by total portfolio market value. Quotes can be cached.",
    ["donut", "bars", "table", "stat"],
    [4, 3],
    { supportsDays: false },
  ),
  "focus-share": report(
    "focus-share",
    "Productivity",
    "/daily-tracker",
    "Daily Tracker · actual time blocks",
    "See how much recorded activity was spent in focus categories.",
    "Unique focus minutes divided by unique activity minutes. Night Sleep is excluded and overlapping minutes count once.",
    ["donut", "bars", "table", "stat"],
    [4, 2],
    { supportsDays: true },
  ),
  "daily-routine": report(
    "daily-routine",
    "Daily routine & habits",
    "/weekly-scheduler",
    "Weekly Scheduler · this browser",
    "Compare completion across this week's planned routine.",
    "Checked agenda entries divided by planned entries through today, using local browser checkmarks. Future days don't count.",
    ["bars", "line", "table", "stat"],
    [8, 2],
    { supportsDays: false },
  ),
  "time-allocation": report(
    "time-allocation",
    "Time allocation",
    "/daily-tracker",
    "Daily Tracker · actual time blocks",
    "Compare where your recorded activity time went.",
    "Category duration divided by the sum of recorded activity duration. Overlaps are included and Night Sleep is excluded.",
    ["bars", "donut", "table", "stat"],
    [6, 3],
    { supportsDays: true },
  ),
  "night-sleep": report(
    "night-sleep",
    "Night Sleep",
    "/daily-tracker",
    "Daily Tracker · Night Sleep blocks",
    "Review logged sleep durations, start times, and wake times.",
    "Unique sleep combines overlapping Night Sleep intervals. Session durations use elapsed time inside the selected window. Completeness describes the record.",
    ["bars", "table", "stat"],
    [6, 3],
    { supportsDays: true },
  ),
  "tracked-time": report(
    "tracked-time",
    "Tracked time",
    "/daily-tracker",
    "Daily Tracker · actual time blocks",
    "Compare focus, other activity, and overlapping time entries.",
    "Unique time is the union of actual activity blocks. Overlap is recorded minutes minus unique minutes. Night Sleep is excluded.",
    ["donut", "bars", "table", "stat"],
    [4, 3],
    { supportsDays: true },
  ),
  "project-progress": report(
    "project-progress",
    "Project progress",
    "/projects",
    "Projects · current active work",
    "See completion of tasks in active projects.",
    "Task completion is the share of active tasks in a Done column, using the current snapshot.",
    ["donut", "bars", "table", "stat"],
    [6, 2],
    { supportsDays: false },
  ),
  "job-pipeline": report(
    "job-pipeline",
    "Job pipeline",
    "/jobs",
    "Job Tracker · current applications",
    "See active applications by stage and follow-ups due.",
    "Counts use current application stages without archived records. Due follow-ups use the current local date.",
    ["donut", "bars", "table", "stat"],
    [6, 3],
    { supportsDays: false },
  ),
  notes: report(
    "notes",
    "Notes",
    "/notes",
    "Notes · current inventory",
    "Compare active and archived notes.",
    "Active and archived counts use the current notes snapshot. Categories count configured note categories.",
    ["donut", "bars", "table", "stat"],
    [6, 2],
    { supportsDays: false },
  ),
};

export function isWidgetChartAllowed(key: WidgetKey, chart: WidgetChart, metric?: WidgetMetric) {
  if (metric === "habits" && chart === "line") return false;
  return WIDGET_CATALOG[key].charts.includes(chart);
}

export function widgetChart(
  key: WidgetKey,
  chart: WidgetChart | undefined,
  metric?: WidgetMetric,
): WidgetChart {
  return chart && isWidgetChartAllowed(key, chart, metric) ? chart : WIDGET_CATALOG[key].charts[0]!;
}

function starterWidget(
  widgetKey: WidgetKey,
  [gridX, gridY, width, height]: [number, number, number, number],
  config: DashboardWidgetConfig = {},
): DashboardWidgetInput {
  const meta = WIDGET_CATALOG[widgetKey];
  return {
    widgetKey,
    gridX,
    gridY,
    width,
    height,
    config: {
      chart: meta.charts[0],
      ...(meta.supportsDays ? { days: meta.defaultDays } : {}),
      ...(meta.supportsMonths ? { months: 6 } : {}),
      ...config,
    },
  };
}

export const DEFAULT_DASHBOARD_LAYOUT: DashboardWidgetInput[] = [
  starterWidget("focus-share", [0, 0, 3, 1], { title: "Focus" }),
  starterWidget("tracked-time", [3, 0, 3, 1], { title: "Tracked time" }),
  starterWidget("project-progress", [6, 0, 3, 1], { title: "Projects" }),
  starterWidget("notes", [9, 0, 3, 1], { title: "Notes" }),
  starterWidget("finance-cashflow", [0, 1, 8, 2], { title: "Monthly cash flow" }),
  starterWidget("portfolio", [8, 1, 4, 2], { title: "Portfolio" }),
  starterWidget("time-allocation", [0, 3, 4, 2], { title: "Time allocation", rowLimit: 4 }),
  starterWidget("night-sleep", [4, 3, 4, 2], { title: "Night Sleep", rowLimit: 6 }),
  starterWidget("job-pipeline", [8, 3, 4, 2], { title: "Job pipeline", rowLimit: 4 }),
  starterWidget("daily-routine", [0, 5, 6, 2], {
    title: "Daily routine",
    metric: "weekdays",
    chart: "line",
  }),
  starterWidget("daily-routine", [6, 5, 6, 2], {
    title: "Habit tracking",
    metric: "habits",
    rowLimit: 4,
  }),
];

export function starterWidgetKey({ widgetKey, config }: DashboardWidgetInput) {
  return widgetKey === "daily-routine"
    ? `${widgetKey}:${config?.metric === "habits" ? "habits" : "weekdays"}`
    : widgetKey;
}

export function defaultWidgetsToAdd(existing: readonly DashboardWidget[]): DashboardWidgetInput[] {
  if (!existing.length) return DEFAULT_DASHBOARD_LAYOUT;
  const occupied = [...existing];
  const savedKeys = new Set(existing.map(starterWidgetKey));
  return DEFAULT_DASHBOARD_LAYOUT.filter((widget) => !savedKeys.has(starterWidgetKey(widget))).map(
    (widget) => {
      const spec = { ...widget, ...findNextSlot(occupied, widget.width, widget.height) };
      occupied.push({
        ...spec,
        id: "starter-" + starterWidgetKey(widget),
        config: spec.config ?? {},
      });
      return spec;
    },
  );
}

export interface SizePreset {
  id: string;
  label: string;
  hint: string;
  width: number;
  height: number;
}

export const WIDGET_SIZE_PRESETS: readonly SizePreset[] = [
  { id: "compact", label: "Compact", hint: "4 cols × 1 row", width: 4, height: 1 },
  { id: "wide", label: "Wide", hint: "7 cols × 1 row", width: 7, height: 1 },
  { id: "tall", label: "Bento Tall", hint: "5 cols × 2 rows", width: 5, height: 2 },
  { id: "feature", label: "Feature", hint: "8 cols × 2 rows", width: 8, height: 2 },
  { id: "full", label: "Full Row", hint: "12 cols × 2 rows", width: 12, height: 2 },
];

export const DAY_PRESETS = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
] as const;

export function clampDays(value: number | undefined, fallback = 7): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.min(366, Math.round(value)));
}

export function clampWidgetPlacement(input: {
  gridX: number;
  gridY: number;
  width: number;
  height: number;
}) {
  const width = Math.max(1, Math.min(12, Math.round(input.width)));
  const gridX = Math.max(0, Math.min(12 - width, Math.round(input.gridX)));
  const gridY = Math.max(0, Math.round(input.gridY));
  const height = Math.max(1, Math.min(100, Math.round(input.height)));
  return { gridX, gridY, width, height };
}

export function snapMovedWidget(
  origin: { gridX: number; gridY: number; width: number; height: number },
  deltaCols: number,
  deltaRows: number,
) {
  return clampWidgetPlacement({
    gridX: origin.gridX + deltaCols,
    gridY: origin.gridY + deltaRows,
    width: origin.width,
    height: origin.height,
  });
}

export type ResizeEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export function snapResizedWidget(
  origin: { gridX: number; gridY: number; width: number; height: number },
  deltaCols: number,
  deltaRows: number,
  minWidth = 3,
  minHeight = 1,
  edge: ResizeEdge = "se",
) {
  let gridX = origin.gridX;
  let gridY = origin.gridY;
  let width = origin.width;
  let height = origin.height;

  if (edge.includes("e")) {
    width = Math.max(minWidth, Math.min(12 - origin.gridX, Math.round(origin.width + deltaCols)));
  }
  if (edge.includes("w")) {
    const rightEdge = origin.gridX + origin.width;
    const nextX = Math.max(0, Math.min(rightEdge - minWidth, Math.round(origin.gridX + deltaCols)));
    gridX = nextX;
    width = rightEdge - nextX;
  }
  if (edge.includes("s")) {
    height = Math.max(minHeight, Math.min(12, Math.round(origin.height + deltaRows)));
  }
  if (edge.includes("n")) {
    const bottomEdge = origin.gridY + origin.height;
    const nextY = Math.max(
      0,
      Math.min(bottomEdge - minHeight, Math.round(origin.gridY + deltaRows)),
    );
    gridY = nextY;
    height = bottomEdge - nextY;
  }

  return clampWidgetPlacement({ gridX, gridY, width, height });
}

export function sortWidgets<T extends Pick<DashboardWidget, "id" | "gridX" | "gridY">>(
  widgets: readonly T[],
): T[] {
  return [...widgets].sort(
    (a, b) => a.gridY - b.gridY || a.gridX - b.gridX || a.id.localeCompare(b.id),
  );
}

export function widgetsOverlap(
  a: Pick<DashboardWidget, "gridX" | "gridY" | "width" | "height">,
  b: Pick<DashboardWidget, "gridX" | "gridY" | "width" | "height">,
): boolean {
  return (
    a.gridX < b.gridX + b.width &&
    a.gridX + a.width > b.gridX &&
    a.gridY < b.gridY + b.height &&
    a.gridY + a.height > b.gridY
  );
}

export function findNextSlot(
  widgets: readonly Pick<DashboardWidget, "gridX" | "gridY" | "width" | "height">[],
  width: number,
  height: number,
): { gridX: number; gridY: number } {
  const safe = clampWidgetPlacement({ gridX: 0, gridY: 0, width, height });
  const maxRow = widgets.reduce((max, item) => Math.max(max, item.gridY + item.height), 0);
  for (let y = 0; y <= maxRow; y += 1) {
    for (let x = 0; x <= 12 - safe.width; x += 1) {
      const candidate = { gridX: x, gridY: y, width: safe.width, height: safe.height };
      if (!widgets.some((existing) => widgetsOverlap(existing, candidate))) {
        return { gridX: x, gridY: y };
      }
    }
  }
  return { gridX: 0, gridY: maxRow };
}

export function widgetDateRange(today: string, days: number, timezone: string) {
  const span = clampDays(days);
  const startDate = shiftDate(today, -(span - 1));
  return {
    days: span,
    startDate,
    endDate: today,
    from: dayRange(startDate, timezone).from,
    until: dayRange(today, timezone).until,
  };
}

export function formatMinutes(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins}m`;
  return `${hours}h ${String(mins).padStart(2, "0")}m`;
}

export function summarizeOverviewTasks(tasks: readonly { done: boolean; total: number }[]) {
  let done = 0;
  let remaining = 0;
  for (const row of tasks) {
    if (row.done) done += row.total;
    else remaining += row.total;
  }
  const total = done + remaining;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, remaining, total, percent };
}

export function summarizeJobPipeline(
  pipeline: readonly { status: string; total: number }[],
  statuses: readonly JobStatus[],
) {
  const order = new Map(
    statuses
      .toSorted((a, b) => a.position - b.position || a.name.localeCompare(b.name))
      .map((s, index) => [s.name, { index, outcome: s.outcome as Outcome }]),
  );
  let totalApplications = 0;
  const outcomeTotals: Record<Outcome | "unclassified", number> = {
    open: 0,
    successful: 0,
    unsuccessful: 0,
    withdrawn: 0,
    unclassified: 0,
  };
  const stages = pipeline
    .map((item) => {
      totalApplications += item.total;
      const meta = order.get(item.status);
      const outcome: Outcome | "unclassified" = meta ? meta.outcome : "unclassified";
      outcomeTotals[outcome] += item.total;
      return {
        status: item.status,
        total: item.total,
        outcome,
        order: meta ? meta.index : Number.MAX_SAFE_INTEGER,
      };
    })
    .sort((a, b) => a.order - b.order || b.total - a.total || a.status.localeCompare(b.status));

  return {
    totalApplications,
    outcomeTotals,
    stages,
  };
}
