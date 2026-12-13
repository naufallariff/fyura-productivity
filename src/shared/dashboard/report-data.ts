import type { ActivityCategory, TimeSummary } from "@/shared/daily-tracker/model";
import { localClock, localDate } from "@/shared/daily-tracker/model";
import type { FinanceAnalyticsResult, MonthlyCashflowPoint } from "@/shared/finance/analytics";
import type { JobStatus } from "@/shared/job-tracker/model";
import type { NoteItem } from "@/shared/notes/model";
import {
  summarizeJobPipeline,
  summarizeOverviewTasks,
  type DashboardWidgetConfig,
  type OverviewData,
  type WidgetKey,
} from "./model";
import { summarizeRoutine } from "./routine";

export interface WidgetRow {
  label: string;
  value: number;
  color?: string;
  hint?: string;
}

export type WidgetUnit = "minutes" | "idr" | "percent" | "count";
export interface WidgetReport {
  rows: WidgetRow[];
  unit: WidgetUnit;
  primary: { label: string; value: number | null; unit?: WidgetUnit };
  secondary?: { label: string; value: number; unit?: WidgetUnit }[];
  scale?: number;
  months?: MonthlyCashflowPoint[];
  scope?: string;
}

export interface WidgetSourceData {
  timezone: string;
  today: string;
  overview: OverviewData | null;
  categories: readonly ActivityCategory[];
  jobStatuses: readonly JobStatus[];
  finance?: FinanceAnalyticsResult | null;
  notes?: { notes: readonly Pick<NoteItem, "archivedAt">[]; categoryCount: number };
  routine?: ReturnType<typeof summarizeRoutine>;
}

const fraction = (part: number, total: number) => (total ? Math.round((100 * part) / total) : null);

export function buildWidgetReport(
  key: WidgetKey,
  config: DashboardWidgetConfig,
  source: WidgetSourceData,
  time?: TimeSummary,
): WidgetReport | undefined {
  switch (key) {
    case "finance-cashflow": {
      const finance = source.finance;
      if (!finance) return;
      const months = finance.monthlyTrend.slice(-Math.max(1, Math.min(config.months ?? 6, 12)));
      const inflow = months.reduce((total, month) => total + month.inflow, 0);
      const outflow = months.reduce((total, month) => total + month.outflow, 0);
      const net = inflow - outflow;
      const metric = config.chart === "trend" ? "net" : config.metric;
      const label =
        metric === "inflow" ? "Inflow" : metric === "outflow" ? "Outflow" : "Net cash flow";
      const value = metric === "inflow" ? inflow : metric === "outflow" ? outflow : net;
      return {
        unit: "idr",
        primary: { label, value: months.length ? value : null },
        secondary: [
          { label: "Inflow", value: inflow },
          { label: "Outflow", value: outflow },
          { label: "Net worth · all records", value: finance.ifrs.equityNetWorth },
        ],
        rows: months.map((month) => ({
          label: month.label,
          value:
            metric === "inflow" ? month.inflow : metric === "outflow" ? month.outflow : month.net,
        })),
        months,
        scope: months.length
          ? months[0]!.label + " to " + months.at(-1)!.label
          : "No monthly records",
      };
    }
    case "portfolio": {
      const portfolio = source.finance?.portfolio;
      if (!portfolio) return;
      return {
        unit: "idr",
        primary: { label: "Market value", value: portfolio.totalMarketValue },
        secondary: [{ label: "Unrealized P/L", value: portfolio.unrealizedPnlIdr }],
        rows: portfolio.breakdownByClass.map((item) => ({
          label: item.label,
          value: item.value,
          color: item.color,
          hint: item.pct + "%",
        })),
      };
    }
    case "focus-share":
      if (!time) return;
      return {
        unit: "minutes",
        primary: {
          label: "Focus share",
          value: fraction(time.focusMinutes, time.uniqueMinutes),
          unit: "percent",
        },
        secondary: [{ label: "Unique activity", value: time.uniqueMinutes }],
        rows: [
          { label: "Focus", value: time.focusMinutes, color: "var(--lime)" },
          {
            label: "Other activity",
            value: Math.max(0, time.uniqueMinutes - time.focusMinutes),
            color: "var(--aqua)",
          },
        ],
        scale: time.uniqueMinutes,
      };
    case "daily-routine": {
      const routine = source.routine;
      if (!routine) return;
      const weekdayRows = routine.days
        .filter((day) => !day.future && day.planned)
        .map((day) => ({
          label: day.date.slice(5),
          value: fraction(day.checked, day.planned) ?? 0,
          hint: day.checked + " / " + day.planned,
        }));
      return {
        unit: "percent",
        primary: {
          label: "Agenda completion",
          value: fraction(routine.completed, routine.eligible),
        },
        secondary: [
          { label: "Checked", value: routine.completed, unit: "count" },
          { label: "Planned through today", value: routine.eligible, unit: "count" },
        ],
        rows:
          config.metric === "habits"
            ? routine.habits.map((habit) => ({
                label: habit.title,
                value: fraction(habit.checked, habit.planned) ?? 0,
                hint: habit.checked + " / " + habit.planned,
              }))
            : weekdayRows,
        scale: 100,
        scope: "This week · this browser",
      };
    }
    case "time-allocation": {
      if (!time) return;
      const categories = new Map(source.categories.map((category) => [category.id, category]));
      return {
        unit: "minutes",
        primary: { label: "Recorded activity", value: time.recordedMinutes },
        rows: time.categories.map((row) => ({
          label: categories.get(row.categoryId)?.name ?? "Uncategorized",
          value: row.minutes,
          color: categories.get(row.categoryId)?.color,
          hint: (fraction(row.minutes, time.recordedMinutes) ?? 0) + "%",
        })),
        scale: time.recordedMinutes,
      };
    }
    case "night-sleep": {
      const sleep = time?.nightSleep;
      if (!sleep) return;
      return {
        unit: "minutes",
        primary: { label: "Unique sleep", value: sleep.uniqueMinutes },
        secondary: [
          {
            label: "Complete intervals",
            value: sleep.sessions.filter((session) => !session.clipped).length,
            unit: "count",
          },
          { label: "Recorded intervals", value: sleep.sessions.length, unit: "count" },
        ],
        rows: sleep.sessions.map((session) => ({
          label:
            localDate(new Date(session.startedAt), source.timezone).slice(5) +
            " " +
            localClock(session.startedAt, source.timezone) +
            " to " +
            (session.endedAt
              ? localDate(new Date(session.endedAt), source.timezone).slice(5) +
                " " +
                localClock(session.endedAt, source.timezone)
              : "wake pending"),
          value: session.minutes,
          color: "var(--violet)",
          hint: session.clipped ? "Partial interval" : undefined,
        })),
      };
    }
    case "tracked-time":
      if (!time) return;
      return {
        unit: "minutes",
        primary: { label: "Unique activity", value: time.uniqueMinutes },
        secondary: [{ label: "Recorded activity", value: time.recordedMinutes }],
        rows: [
          { label: "Focus", value: time.focusMinutes, color: "var(--lime)" },
          {
            label: "Other unique time",
            value: Math.max(0, time.uniqueMinutes - time.focusMinutes),
            color: "var(--aqua)",
          },
          { label: "Overlap", value: time.overlapMinutes, color: "var(--violet)" },
        ],
        scale: time.recordedMinutes,
      };
    case "project-progress": {
      if (!source.overview) return;
      const tasks = summarizeOverviewTasks(source.overview.tasks);
      return {
        unit: "count",
        primary: {
          label: "Tasks complete",
          value: fraction(tasks.done, tasks.total),
          unit: "percent",
        },
        secondary: [{ label: "Active projects", value: source.overview.activeProjects }],
        rows: [
          { label: "Done", value: tasks.done, color: "var(--aqua)" },
          { label: "Remaining", value: tasks.remaining, color: "var(--violet)" },
        ],
      };
    }
    case "job-pipeline": {
      if (!source.overview) return;
      const pipeline = summarizeJobPipeline(source.overview.jobPipeline, source.jobStatuses);
      return {
        unit: "count",
        primary: { label: "Active applications", value: pipeline.totalApplications },
        secondary: [{ label: "Follow-ups due", value: source.overview.followUpsDue }],
        rows: pipeline.stages.map((stage) => ({
          label: stage.status,
          value: stage.total,
          color: {
            open: "var(--aqua)",
            successful: "var(--lime)",
            unsuccessful: "var(--pink)",
            withdrawn: "var(--orange)",
            unclassified: "var(--violet)",
          }[stage.outcome],
        })),
      };
    }
    case "notes": {
      if (!source.notes) return;
      const { notes, categoryCount } = source.notes;
      const active = notes.filter((note) => !note.archivedAt).length;
      return {
        unit: "count",
        primary: { label: "Total notes", value: notes.length },
        secondary: [{ label: "Categories", value: categoryCount }],
        rows: [
          { label: "Active", value: active, color: "var(--aqua)" },
          { label: "Archived", value: notes.length - active, color: "var(--violet)" },
        ],
      };
    }
  }
}
