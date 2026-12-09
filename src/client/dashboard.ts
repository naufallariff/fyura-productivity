import { requestJson } from "./http";
import type { ActivityCategory } from "@/shared/daily-tracker/model";
import {
  sortWidgets,
  type DashboardWidget,
  type DashboardWidgetInput,
  type OverviewData,
} from "@/shared/dashboard/model";

async function listAll<T>(path: string, signal: AbortSignal): Promise<T[]> {
  const items: T[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ limit: "100" });
    if (cursor) query.set("cursor", cursor);
    const page: { items: T[]; nextCursor: string | null } = await requestJson(`${path}?${query}`, {
      signal,
    });
    items.push(...page.items);
    cursor = page.nextCursor;
    if (cursor && seen.has(cursor)) {
      throw new Error("Dashboard data could not be loaded. Refresh and try again.");
    }
    if (cursor) seen.add(cursor);
  } while (cursor);
  return items;
}

export async function listDashboardWidgets(signal: AbortSignal): Promise<DashboardWidget[]> {
  const items = await listAll<DashboardWidget>("/api/v1/dashboard-widgets", signal);
  return sortWidgets(items);
}

export function createDashboardWidget(input: DashboardWidgetInput): Promise<DashboardWidget> {
  return requestJson<DashboardWidget>("/api/v1/dashboard-widgets", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateDashboardWidget(
  id: string,
  input: Partial<DashboardWidgetInput>,
): Promise<DashboardWidget> {
  return requestJson<DashboardWidget>(`/api/v1/dashboard-widgets/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteDashboardWidget(id: string): Promise<{ id: string }> {
  return requestJson<{ id: string }>(`/api/v1/dashboard-widgets/${id}`, {
    method: "DELETE",
  });
}

export function getOverview(signal: AbortSignal): Promise<OverviewData> {
  return requestJson<OverviewData>("/api/v1/overview", { signal });
}

import type { TimeSummary } from "@/shared/daily-tracker/model";
import type { JobStatus } from "@/shared/job-tracker/model";

export interface DashboardBootstrapPayload {
  widgets: DashboardWidget[];
  overview: OverviewData;
  categories: ActivityCategory[];
  jobStatuses: JobStatus[];
  summaries: Record<number, TimeSummary>;
}

export function getDashboardBootstrap(signal?: AbortSignal): Promise<DashboardBootstrapPayload> {
  return requestJson<DashboardBootstrapPayload>("/api/v1/dashboard/bootstrap", { signal });
}

export function listCategories(signal: AbortSignal): Promise<ActivityCategory[]> {
  return listAll<ActivityCategory>("/api/v1/categories", signal);
}
