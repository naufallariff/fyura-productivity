import "server-only";
import { and, eq, gt, lt } from "drizzle-orm";
import { withUser } from "@/server/db/tx";
import { activityCategories, timeBlocks, weeklyScheduleItems } from "@/server/db/schema";
import { listSummaryBlocks } from "./repository";
import { summarizeTimeBlocks } from "./metrics";
import { localDate, dayRange, shiftDate, type ActivityCategory, type TimeBlock, type TimeSummary } from "@/shared/daily-tracker/model";
import type { ScheduleEntry } from "@/shared/weekly-scheduler/model";
import { findProfile } from "@/server/modules/user/repository";
import { requireRecord } from "@/server/core/errors";
import { serializeList } from "../serialize";

export interface DailyBootstrapData {
  date: string;
  categories: ActivityCategory[];
  entries: ScheduleEntry[];
  blocks: TimeBlock[];
  summary: TimeSummary;
  previous: TimeSummary;
}

export async function getDailyBootstrap(
  userId: string,
  knownTimezone?: string,
  requestedDate?: string,
): Promise<DailyBootstrapData> {
  return withUser(userId, async (tx) => {
    const timezone =
      knownTimezone ?? requireRecord(await findProfile(tx, userId)).timezone;
    const date = requestedDate ?? localDate(new Date(), timezone);
    const currentRange = dayRange(date, timezone);
    const previousRange = dayRange(shiftDate(date, -1), timezone);
    const currentFrom = new Date(currentRange.from);
    const currentUntil = new Date(currentRange.until);
    const previousFrom = new Date(previousRange.from);
    const previousUntil = new Date(previousRange.until);
    const nowMs = Date.now();
    const clippedCurrentUntil = new Date(Math.min(currentUntil.getTime(), nowMs));
    const clippedPreviousUntil = new Date(Math.min(previousUntil.getTime(), nowMs));
    const summaryFrom = previousFrom < currentFrom ? previousFrom : currentFrom;
    const summaryUntil =
      clippedCurrentUntil > clippedPreviousUntil ? clippedCurrentUntil : clippedPreviousUntil;

    const [rawCategories, rawEntries, rawBlocks, summaryRows] = await Promise.all([
      tx
        .select()
        .from(activityCategories)
        .where(eq(activityCategories.userId, userId))
        .orderBy(activityCategories.id),
      tx
        .select()
        .from(weeklyScheduleItems)
        .where(eq(weeklyScheduleItems.userId, userId))
        .orderBy(weeklyScheduleItems.id),
      tx
        .select()
        .from(timeBlocks)
        .where(
          and(
            eq(timeBlocks.userId, userId),
            gt(timeBlocks.endedAt, currentFrom),
            lt(timeBlocks.startedAt, currentUntil),
          ),
        )
        .orderBy(timeBlocks.id),
      summaryUntil > summaryFrom
        ? listSummaryBlocks(tx, userId, summaryFrom, summaryUntil)
        : Promise.resolve([]),
    ]);

    const categories = serializeList(rawCategories).sort(
      (a, b) => a.position - b.position || a.name.localeCompare(b.name),
    );
    const blocks = serializeList(rawBlocks).sort((a, b) =>
      a.startedAt.localeCompare(b.startedAt),
    );
    const entries = serializeList(rawEntries);

    return {
      date,
      categories,
      entries,
      blocks,
      summary: summarizeTimeBlocks(summaryRows, currentFrom, clippedCurrentUntil),
      previous: summarizeTimeBlocks(summaryRows, previousFrom, clippedPreviousUntil),
    };
  });
}
