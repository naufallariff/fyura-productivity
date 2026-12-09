import { requestJson } from "./http";
import type { ActivityCategory, TimeBlock, TimeSummary } from "@/shared/daily-tracker/model";
import type { ScheduleEntry } from "@/shared/weekly-scheduler/model";

export interface DailyBootstrapPayload {
  date: string;
  categories: ActivityCategory[];
  entries: ScheduleEntry[];
  blocks: TimeBlock[];
  summary: TimeSummary;
  previous: TimeSummary;
}

export function getDailyBootstrap(date: string, signal?: AbortSignal) {
  return requestJson<DailyBootstrapPayload>(
    `/api/v1/daily-tracker/bootstrap?${new URLSearchParams({ date })}`,
    { signal },
  );
}

export async function listTimeBlocks(range: { from: string; until: string }, signal: AbortSignal) {
  const items: TimeBlock[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ ...range, limit: "100" });
    if (cursor) query.set("cursor", cursor);
    const page: { items: TimeBlock[]; nextCursor: string | null } = await requestJson(
      `/api/v1/time-blocks?${query}`,
      { signal },
    );
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return items.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}
export function getTimeSummary(range: { from: string; until: string }, signal: AbortSignal) {
  return requestJson<TimeSummary>(`/api/v1/time-summary?${new URLSearchParams(range)}`, { signal });
}
