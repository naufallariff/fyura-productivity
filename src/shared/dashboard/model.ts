import { dayRange, shiftDate } from "@/shared/daily-tracker/model";
import type { JobStatus, Outcome } from "@/shared/job-tracker/model";

export type WidgetKey = "tracked-time" | "time-allocation" | "project-progress" | "job-pipeline";

export interface DashboardWidgetConfig {
  days?: number;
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
}

export const WIDGET_CATALOG: Record<WidgetKey, WidgetMeta> = {
  "tracked-time": {
    key: "tracked-time",
    title: "Tracked time",
    description: "Unique elapsed activity, focus time, and overlap; excludes explicit Night Sleep.",
    href: "/daily-tracker",
    linkLabel: "Open Daily Tracker",
    tone: "ink",
    defaultWidth: 5,
    defaultHeight: 2,
    minWidth: 3,
    minHeight: 1,
    supportsDays: true,
    defaultDays: 7,
  },
  "time-allocation": {
    key: "time-allocation",
    title: "Time allocation",
    description:
      "Summed actual activity by category, excluding Night Sleep and its duration from shares.",
    href: "/daily-tracker",
    linkLabel: "Open Daily Tracker",
    tone: "neutral",
    defaultWidth: 12,
    defaultHeight: 2,
    minWidth: 4,
    minHeight: 1,
    supportsDays: true,
    defaultDays: 7,
  },
  "project-progress": {
    key: "project-progress",
    title: "Project progress",
    description: "Active projects and tasks classified by Done columns.",
    href: "/projects",
    linkLabel: "Open Project Tracker",
    tone: "neutral",
    defaultWidth: 7,
    defaultHeight: 1,
    minWidth: 3,
    minHeight: 1,
    supportsDays: false,
    defaultDays: 7,
  },
  "job-pipeline": {
    key: "job-pipeline",
    title: "Job pipeline",
    description: "Active applications by stage and due follow-ups.",
    href: "/jobs",
    linkLabel: "Open Job Tracker",
    tone: "neutral",
    defaultWidth: 7,
    defaultHeight: 1,
    minWidth: 3,
    minHeight: 1,
    supportsDays: false,
    defaultDays: 7,
  },
};

export const WIDGET_KEYS: WidgetKey[] = [
  "tracked-time",
  "project-progress",
  "job-pipeline",
  "time-allocation",
];

// Asymmetric KPI-first Bento Grid on 12 columns.
export const DEFAULT_DASHBOARD_LAYOUT: DashboardWidgetInput[] = [
  { widgetKey: "tracked-time", gridX: 0, gridY: 0, width: 5, height: 2, config: { days: 7 } },
  { widgetKey: "project-progress", gridX: 5, gridY: 0, width: 7, height: 1 },
  { widgetKey: "job-pipeline", gridX: 5, gridY: 1, width: 7, height: 1 },
  { widgetKey: "time-allocation", gridX: 0, gridY: 2, width: 12, height: 2, config: { days: 7 } },
];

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
