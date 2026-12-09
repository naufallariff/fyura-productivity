import "server-only";
import { eq } from "drizzle-orm";
import { withUser } from "@/server/db/tx";
import { jobApplications, jobStatuses } from "@/server/db/schema";
import type { Application, JobStatus } from "@/shared/job-tracker/model";
import { serializeList } from "../serialize";

export interface JobsBootstrapData {
  applications: Application[];
  statuses: JobStatus[];
}

export async function getJobsBootstrap(userId: string): Promise<JobsBootstrapData> {
  return withUser(userId, async (tx) => {
    const [applications, statuses] = await Promise.all([
      tx
        .select()
        .from(jobApplications)
        .where(eq(jobApplications.userId, userId))
        .orderBy(jobApplications.id),
      tx.select().from(jobStatuses).where(eq(jobStatuses.userId, userId)).orderBy(jobStatuses.id),
    ]);
    return {
      applications: serializeList(applications),
      statuses: serializeList(statuses).map((row) => ({
        ...row,
        outcome: row.outcome as JobStatus["outcome"],
      })),
    };
  });
}
