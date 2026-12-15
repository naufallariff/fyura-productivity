import { requestJson } from "./http";
import type { Application, JobStatus } from "@/shared/job-tracker/model";

export interface JobsBootstrapPayload {
  applications: Application[];
  statuses: JobStatus[];
}

export function getJobsBootstrap(signal?: AbortSignal): Promise<JobsBootstrapPayload> {
  return requestJson<JobsBootstrapPayload>("/api/v1/job-tracker/bootstrap", { signal });
}
export type JobResource = "job-applications" | "job-events" | "job-statuses";
export async function listJobs<T>(
  resource: JobResource,
  signal: AbortSignal,
  filters: Record<string, string> = {},
): Promise<T[]> {
  const items: T[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ ...filters, limit: "100" });
    if (cursor) query.set("cursor", cursor);
    const page: { items: T[]; nextCursor: string | null } = await requestJson(
      `/api/v1/${resource}?${query}`,
      { signal },
    );
    items.push(...page.items);
    cursor = page.nextCursor;
    if (cursor && seen.has(cursor))
      throw new Error("Job records could not be loaded. Refresh and try again.");
    if (cursor) seen.add(cursor);
  } while (cursor);
  return items;
}
export function writeJob<T>(
  resource: JobResource,
  method: "POST" | "PATCH" | "DELETE",
  input?: unknown,
  id?: string,
) {
  return requestJson<T>(`/api/v1/${resource}${id ? `/${id}` : ""}`, {
    method,
    ...(input === undefined ? {} : { body: JSON.stringify(input) }),
  }).then((result) => {
    if (typeof window !== "undefined") window.dispatchEvent(new Event("fyura-jobs-changed"));
    return result;
  });
}
export function jobCommand<T>(path: string, input: unknown) {
  return requestJson<T>(`/api/v1/${path}`, { method: "POST", body: JSON.stringify(input) }).then(
    (result) => {
      if (typeof window !== "undefined") window.dispatchEvent(new Event("fyura-jobs-changed"));
      return result;
    },
  );
}
