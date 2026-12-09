import { requestJson } from "./http";
import type { ScheduleCategory, ScheduleEntry } from "@/shared/weekly-scheduler/model";

export interface WeeklyBootstrapPayload {
  entries: ScheduleEntry[];
  categories: ScheduleCategory[];
}

export function getWeeklyBootstrap(signal?: AbortSignal): Promise<WeeklyBootstrapPayload> {
  return requestJson<WeeklyBootstrapPayload>("/api/v1/weekly-scheduler/bootstrap", { signal });
}

export async function listScheduleResource<T>(
  resource: "weekly-schedule" | "categories",
  signal: AbortSignal,
) {
  const items: T[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ limit: "100" });
    if (cursor) query.set("cursor", cursor);
    const page: { items: T[]; nextCursor: string | null } = await requestJson(
      `/api/v1/${resource}?${query}`,
      { signal },
    );
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}
