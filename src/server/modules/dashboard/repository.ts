import "server-only";
import { and, count, eq, gt, isNull, lte, inArray, notExists } from "drizzle-orm";
import type { Tx } from "@/server/db/tx";
import {
  dashboardWidgets,
  jobApplications,
  jobStatuses,
  projectColumns,
  projectTasks,
  projects,
} from "@/server/db/schema";
import { inactiveFollowUpOutcomes } from "@/shared/job-tracker/model";
import type { z } from "zod";
import * as schemas from "./schemas";

export const widgetsRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.widgetsQuery>) {
    return tx
      .select()
      .from(dashboardWidgets)
      .where(
        and(
          eq(dashboardWidgets.userId, userId),
          query.cursor ? gt(dashboardWidgets.id, query.cursor) : undefined,
        ),
      )
      .orderBy(dashboardWidgets.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(dashboardWidgets)
      .where(and(eq(dashboardWidgets.userId, userId), eq(dashboardWidgets.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.widgetsCreate>) {
    const [row] = await tx
      .insert(dashboardWidgets)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(tx: Tx, userId: string, id: string, input: z.output<typeof schemas.widgetsPatch>) {
    const [row] = await tx
      .update(dashboardWidgets)
      .set(input)
      .where(and(eq(dashboardWidgets.userId, userId), eq(dashboardWidgets.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(dashboardWidgets)
      .where(and(eq(dashboardWidgets.userId, userId), eq(dashboardWidgets.id, id)))
      .returning();
    return row;
  },
};

export async function readOverview(tx: Tx, userId: string, today: string) {
  const [activeProjects, taskCounts, pipeline, followUps] = await Promise.all([
    tx
      .select({ total: count() })
      .from(projects)
      .where(and(eq(projects.userId, userId), isNull(projects.archivedAt))),
    tx
      .select({ done: projectColumns.isDone, total: count() })
      .from(projectTasks)
      .innerJoin(
        projectColumns,
        and(eq(projectTasks.columnId, projectColumns.id), eq(projectColumns.userId, userId)),
      )
      .innerJoin(projects, and(eq(projectTasks.projectId, projects.id), eq(projects.userId, userId)))
      .where(
        and(
          eq(projectTasks.userId, userId),
          isNull(projectTasks.archivedAt),
          isNull(projects.archivedAt),
        ),
      )
      .groupBy(projectColumns.isDone),
    tx
      .select({ status: jobApplications.status, total: count() })
      .from(jobApplications)
      .where(and(eq(jobApplications.userId, userId), isNull(jobApplications.archivedAt)))
      .groupBy(jobApplications.status),
    tx
      .select({ total: count() })
      .from(jobApplications)
      .where(
        and(
          eq(jobApplications.userId, userId),
          isNull(jobApplications.archivedAt),
          lte(jobApplications.followUpOn, today),
          notExists(
            tx.select({ id: jobStatuses.id }).from(jobStatuses).where(
              and(
                eq(jobStatuses.userId, jobApplications.userId),
                eq(jobStatuses.name, jobApplications.status),
                inArray(jobStatuses.outcome, inactiveFollowUpOutcomes),
              ),
            ),
          ),
        ),
      ),
  ]);
  return {
    today,
    activeProjects: activeProjects[0]!.total,
    tasks: taskCounts,
    jobPipeline: pipeline,
    followUpsDue: followUps[0]!.total,
  };
}
