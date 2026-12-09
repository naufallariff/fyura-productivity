import "server-only";
import { eq } from "drizzle-orm";
import { withUser } from "@/server/db/tx";
import { activityCategories, dashboardWidgets, jobStatuses } from "@/server/db/schema";
import { readOverview } from "./repository";
import { listSummaryBlocks } from "@/server/modules/daily-tracker/repository";
import { summarizeTimeBlocks } from "@/server/modules/daily-tracker/metrics";
import { localDate, type ActivityCategory, type TimeSummary } from "@/shared/daily-tracker/model";
import {
  WIDGET_CATALOG,
  clampDays,
  sortWidgets,
  widgetDateRange,
  type DashboardWidget,
  type OverviewData,
  type WidgetKey,
} from "@/shared/dashboard/model";
import type { JobStatus } from "@/shared/job-tracker/model";
import { findProfile } from "@/server/modules/user/repository";
import { requireRecord } from "@/server/core/errors";
import { serializeList } from "../serialize";

export interface DashboardBootstrapData {
  widgets: (DashboardWidget & { createdAt?: string; updatedAt?: string })[];
  overview: OverviewData;
  categories: ActivityCategory[];
  jobStatuses: JobStatus[];
  summaries: Record<number, TimeSummary>;
}

export async function getDashboardBootstrap(
  userId: string,
  knownTimezone?: string,
): Promise<DashboardBootstrapData> {
  const now = new Date();

  return withUser(userId, async (tx) => {
    const timezone =
      knownTimezone ?? requireRecord(await findProfile(tx, userId)).timezone;
    const today = localDate(now, timezone);
    const [rawWidgets, overview, rawCategories, rawStatuses] = await Promise.all([
      tx
        .select()
        .from(dashboardWidgets)
        .where(eq(dashboardWidgets.userId, userId))
        .orderBy(dashboardWidgets.id),
      readOverview(tx, userId, today),
      tx
        .select()
        .from(activityCategories)
        .where(eq(activityCategories.userId, userId))
        .orderBy(activityCategories.id),
      tx.select().from(jobStatuses).where(eq(jobStatuses.userId, userId)).orderBy(jobStatuses.id),
    ]);

    const widgets = sortWidgets(
      serializeList(rawWidgets).map((row) => ({
        ...row,
        widgetKey: row.widgetKey as WidgetKey,
        config: (row.config ?? {}) as DashboardWidget["config"],
      })),
    );

    const dayList = [
      ...new Set([
        7,
        ...widgets
          .filter((w) => WIDGET_CATALOG[w.widgetKey]?.supportsDays)
          .map((w) => clampDays(w.config.days, WIDGET_CATALOG[w.widgetKey].defaultDays)),
      ]),
    ].sort((a, b) => a - b);

    const ranges = dayList.map((days) => {
      const range = widgetDateRange(today, days, timezone);
      return {
        days,
        from: new Date(range.from),
        until: new Date(Math.min(Date.parse(range.until), now.getTime())),
      };
    });

    const minFrom = ranges.reduce(
      (min, item) => (item.from < min ? item.from : min),
      ranges[0]!.from,
    );
    const maxUntil = ranges.reduce(
      (max, item) => (item.until > max ? item.until : max),
      ranges[0]!.until,
    );

    const summaryRows =
      maxUntil > minFrom ? await listSummaryBlocks(tx, userId, minFrom, maxUntil) : [];

    const summaries: Record<number, TimeSummary> = {};
    if (summaryRows.length <= 10000) {
      for (const item of ranges) {
        summaries[item.days] = summarizeTimeBlocks(summaryRows, item.from, item.until);
      }
    } else {
      const perRange = await Promise.all(
        ranges.map(async (item) => {
          const rows =
            item.until > item.from
              ? await listSummaryBlocks(tx, userId, item.from, item.until)
              : [];
          return [item.days, summarizeTimeBlocks(rows, item.from, item.until)] as const;
        }),
      );
      for (const [days, summary] of perRange) summaries[days] = summary;
    }

    return {
      widgets,
      overview,
      categories: serializeList(rawCategories),
      jobStatuses: serializeList(rawStatuses).map((row) => ({
        ...row,
        outcome: row.outcome as JobStatus["outcome"],
      })),
      summaries,
    };
  });
}
