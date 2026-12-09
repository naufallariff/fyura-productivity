import "server-only";
import { eq } from "drizzle-orm";
import { withUser } from "@/server/db/tx";
import { activityCategories, weeklyScheduleItems } from "@/server/db/schema";
import type { ScheduleCategory, ScheduleEntry } from "@/shared/weekly-scheduler/model";
import { serializeList } from "../serialize";

export interface WeeklyBootstrapData {
  entries: ScheduleEntry[];
  categories: ScheduleCategory[];
}

export async function getWeeklyBootstrap(userId: string): Promise<WeeklyBootstrapData> {
  return withUser(userId, async (tx) => {
    const [entries, categories] = await Promise.all([
      tx
        .select()
        .from(weeklyScheduleItems)
        .where(eq(weeklyScheduleItems.userId, userId))
        .orderBy(weeklyScheduleItems.id),
      tx
        .select({
          id: activityCategories.id,
          name: activityCategories.name,
          archivedAt: activityCategories.archivedAt,
        })
        .from(activityCategories)
        .where(eq(activityCategories.userId, userId))
        .orderBy(activityCategories.id),
    ]);
    return {
      entries: serializeList(entries),
      categories: serializeList(categories),
    };
  });
}
