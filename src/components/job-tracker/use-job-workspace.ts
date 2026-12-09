"use client";
import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listJobs } from "@/client/job-tracker";
import type { Application, JobStatus } from "@/shared/job-tracker/model";

export interface JobsBootstrapPayload {
  applications: Application[];
  statuses: JobStatus[];
}

export function useJobWorkspace(initialData?: JobsBootstrapPayload) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["jobs", "bootstrap"],
    queryFn: async ({ signal }) => {
      const [applications, statuses] = await Promise.all([
        listJobs<Application>("job-applications", signal),
        listJobs<JobStatus>("job-statuses", signal),
      ]);
      return { applications, statuses };
    },
    initialData,
  });

  const reload = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["jobs"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ]);
  }, [queryClient]);

  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Unable to load jobs."
    : "";

  return {
    applications: query.data?.applications ?? [],
    statuses: query.data?.statuses ?? [],
    error,
    loading: query.isLoading && !query.data,
    reload,
  };
}
