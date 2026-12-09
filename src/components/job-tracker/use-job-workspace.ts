"use client";
import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getJobsBootstrap, type JobsBootstrapPayload } from "@/client/job-tracker";

export type { JobsBootstrapPayload };

export function useJobWorkspace(initialData?: JobsBootstrapPayload) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["jobs", "bootstrap"],
    queryFn: ({ signal }) => getJobsBootstrap(signal),
    initialData,
  });

  const reload = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["jobs"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ]);
  }, [queryClient]);

  const applyOptimistic = useCallback(
    async <T,>(
      updater: (current: JobsBootstrapPayload) => JobsBootstrapPayload,
      operation: () => Promise<T>,
      reconcile?: (result: T, current: JobsBootstrapPayload) => JobsBootstrapPayload,
    ) => {
      const previous = queryClient.getQueryData<JobsBootstrapPayload>(["jobs", "bootstrap"]);
      queryClient.setQueryData<JobsBootstrapPayload>(["jobs", "bootstrap"], (current) =>
        current ? updater(current) : current,
      );
      try {
        const result = await operation();
        if (reconcile) {
          queryClient.setQueryData<JobsBootstrapPayload>(["jobs", "bootstrap"], (current) =>
            current ? reconcile(result, current) : current,
          );
        }
        void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        return result;
      } catch (failure) {
        if (previous) queryClient.setQueryData(["jobs", "bootstrap"], previous);
        throw failure;
      }
    },
    [queryClient],
  );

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
    applyOptimistic,
  };
}
