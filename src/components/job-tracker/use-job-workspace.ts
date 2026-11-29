"use client";
import { useCallback, useEffect, useState } from "react";
import { listJobs } from "@/client/job-tracker";
import type { Application, JobStatus } from "@/shared/job-tracker/model";
export function useJobWorkspace() {
  const [snapshot, setSnapshot] = useState<{
    applications: Application[];
    statuses: JobStatus[];
    revision: number;
  }>({ applications: [], statuses: [], revision: -1 });
  const [revision, setRevision] = useState(0);
  const [failure, setFailure] = useState<{ revision: number; message: string } | null>(null);
  const reload = useCallback(async () => {
    setRevision((n) => n + 1);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      listJobs<Application>("job-applications", controller.signal),
      listJobs<JobStatus>("job-statuses", controller.signal),
    ])
      .then(([applications, statuses]) => {
        if (!controller.signal.aborted) {
          setSnapshot({ applications, statuses, revision });
          setFailure(null);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setFailure({
            revision,
            message: error instanceof Error ? error.message : "Unable to load jobs.",
          });
      });
    return () => controller.abort();
  }, [revision]);
  const error = failure?.revision === revision ? failure.message : "";
  return { ...snapshot, error, loading: snapshot.revision !== revision && !error, reload };
}
