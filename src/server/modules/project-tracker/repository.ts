import "server-only";
import { and, eq, gt } from "drizzle-orm";
import type { Tx } from "@/server/db/tx";
import {
  projects,
  projectColumns,
  projectTasks,
  projectTaskChecklistItems,
  projectLabels,
  projectTaskLabels,
} from "@/server/db/schema";
import type { z } from "zod";
import * as schemas from "./schemas";

export const projectsRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.projectsQuery>) {
    return tx
      .select()
      .from(projects)
      .where(
        and(eq(projects.userId, userId), query.cursor ? gt(projects.id, query.cursor) : undefined),
      )
      .orderBy(projects.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(projects)
      .where(and(eq(projects.userId, userId), eq(projects.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.projectsCreate>) {
    const [row] = await tx
      .insert(projects)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(tx: Tx, userId: string, id: string, input: z.output<typeof schemas.projectsPatch>) {
    const [row] = await tx
      .update(projects)
      .set(input)
      .where(and(eq(projects.userId, userId), eq(projects.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(projects)
      .where(and(eq(projects.userId, userId), eq(projects.id, id)))
      .returning();
    return row;
  },
};

export const columnsRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.columnsQuery>) {
    return tx
      .select()
      .from(projectColumns)
      .where(
        and(
          eq(projectColumns.userId, userId),
          query.cursor ? gt(projectColumns.id, query.cursor) : undefined,
          query.projectId !== undefined ? eq(projectColumns.projectId, query.projectId) : undefined,
        ),
      )
      .orderBy(projectColumns.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(projectColumns)
      .where(and(eq(projectColumns.userId, userId), eq(projectColumns.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.columnsCreate>) {
    const [row] = await tx
      .insert(projectColumns)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(tx: Tx, userId: string, id: string, input: z.output<typeof schemas.columnsPatch>) {
    const [row] = await tx
      .update(projectColumns)
      .set(input)
      .where(and(eq(projectColumns.userId, userId), eq(projectColumns.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(projectColumns)
      .where(and(eq(projectColumns.userId, userId), eq(projectColumns.id, id)))
      .returning();
    return row;
  },
};

export const tasksRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.tasksQuery>) {
    return tx
      .select()
      .from(projectTasks)
      .where(
        and(
          eq(projectTasks.userId, userId),
          query.cursor ? gt(projectTasks.id, query.cursor) : undefined,
          query.projectId !== undefined ? eq(projectTasks.projectId, query.projectId) : undefined,
          query.columnId !== undefined ? eq(projectTasks.columnId, query.columnId) : undefined,
        ),
      )
      .orderBy(projectTasks.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(projectTasks)
      .where(and(eq(projectTasks.userId, userId), eq(projectTasks.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.tasksCreate>) {
    const [row] = await tx
      .insert(projectTasks)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(tx: Tx, userId: string, id: string, input: z.output<typeof schemas.tasksPatch>) {
    const [row] = await tx
      .update(projectTasks)
      .set(input)
      .where(and(eq(projectTasks.userId, userId), eq(projectTasks.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(projectTasks)
      .where(and(eq(projectTasks.userId, userId), eq(projectTasks.id, id)))
      .returning();
    return row;
  },
};

export const taskChecklistRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.taskChecklistQuery>) {
    return tx
      .select()
      .from(projectTaskChecklistItems)
      .where(
        and(
          eq(projectTaskChecklistItems.userId, userId),
          query.cursor ? gt(projectTaskChecklistItems.id, query.cursor) : undefined,
          query.taskId !== undefined
            ? eq(projectTaskChecklistItems.taskId, query.taskId)
            : undefined,
          query.projectId !== undefined
            ? eq(projectTaskChecklistItems.projectId, query.projectId)
            : undefined,
        ),
      )
      .orderBy(projectTaskChecklistItems.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(projectTaskChecklistItems)
      .where(
        and(eq(projectTaskChecklistItems.userId, userId), eq(projectTaskChecklistItems.id, id)),
      )
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.taskChecklistCreate>) {
    const [row] = await tx
      .insert(projectTaskChecklistItems)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(
    tx: Tx,
    userId: string,
    id: string,
    input: z.output<typeof schemas.taskChecklistPatch>,
  ) {
    const [row] = await tx
      .update(projectTaskChecklistItems)
      .set(input)
      .where(
        and(eq(projectTaskChecklistItems.userId, userId), eq(projectTaskChecklistItems.id, id)),
      )
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(projectTaskChecklistItems)
      .where(
        and(eq(projectTaskChecklistItems.userId, userId), eq(projectTaskChecklistItems.id, id)),
      )
      .returning();
    return row;
  },
};

export const labelsRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.labelsQuery>) {
    return tx
      .select()
      .from(projectLabels)
      .where(
        and(
          eq(projectLabels.userId, userId),
          query.cursor ? gt(projectLabels.id, query.cursor) : undefined,
          query.projectId !== undefined ? eq(projectLabels.projectId, query.projectId) : undefined,
        ),
      )
      .orderBy(projectLabels.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(projectLabels)
      .where(and(eq(projectLabels.userId, userId), eq(projectLabels.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.labelsCreate>) {
    const [row] = await tx
      .insert(projectLabels)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(tx: Tx, userId: string, id: string, input: z.output<typeof schemas.labelsPatch>) {
    const [row] = await tx
      .update(projectLabels)
      .set(input)
      .where(and(eq(projectLabels.userId, userId), eq(projectLabels.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(projectLabels)
      .where(and(eq(projectLabels.userId, userId), eq(projectLabels.id, id)))
      .returning();
    return row;
  },
};

export function findTaskLabels(tx: Tx, userId: string, taskId: string) {
  return tx
    .select({ id: projectLabels.id, name: projectLabels.name, color: projectLabels.color })
    .from(projectTaskLabels)
    .innerJoin(
      projectLabels,
      and(eq(projectLabels.id, projectTaskLabels.labelId), eq(projectLabels.userId, userId)),
    )
    .where(and(eq(projectTaskLabels.taskId, taskId), eq(projectTaskLabels.userId, userId)))
    .orderBy(projectLabels.id);
}
export async function insertTaskLabel(tx: Tx, input: typeof projectTaskLabels.$inferInsert) {
  await tx.insert(projectTaskLabels).values(input).onConflictDoNothing();
}
export async function deleteTaskLabel(tx: Tx, userId: string, taskId: string, labelId: string) {
  const [row] = await tx
    .delete(projectTaskLabels)
    .where(
      and(
        eq(projectTaskLabels.userId, userId),
        eq(projectTaskLabels.taskId, taskId),
        eq(projectTaskLabels.labelId, labelId),
      ),
    )
    .returning();
  return row;
}

export function lockBoardTasks(tx: Tx, userId: string, projectId: string, columnId: string) {
  return tx
    .select()
    .from(projectTasks)
    .where(
      and(
        eq(projectTasks.userId, userId),
        eq(projectTasks.projectId, projectId),
        eq(projectTasks.columnId, columnId),
      ),
    )
    .for("update");
}
export function lockBoardColumns(tx: Tx, userId: string, projectId: string) {
  return tx
    .select()
    .from(projectColumns)
    .where(and(eq(projectColumns.userId, userId), eq(projectColumns.projectId, projectId)))
    .for("update");
}
