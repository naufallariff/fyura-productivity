import "server-only";
import { and, eq, gt, lte } from "drizzle-orm";
import type { Tx } from "@/server/db/tx";
import { jobApplications, jobApplicationEvents, jobStatuses, users } from "@/server/db/schema";
import type { z } from "zod";
import * as schemas from "./schemas";

export const applicationsRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.applicationsQuery>) {
    return tx
      .select()
      .from(jobApplications)
      .where(
        and(
          eq(jobApplications.userId, userId),
          query.cursor ? gt(jobApplications.id, query.cursor) : undefined,
          query.status !== undefined ? eq(jobApplications.status, query.status) : undefined,
          query.followUpBefore ? lte(jobApplications.followUpOn, query.followUpBefore) : undefined,
        ),
      )
      .orderBy(jobApplications.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(jobApplications)
      .where(and(eq(jobApplications.userId, userId), eq(jobApplications.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.applicationsCreate>) {
    const [row] = await tx
      .insert(jobApplications)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(
    tx: Tx,
    userId: string,
    id: string,
    input: z.output<typeof schemas.applicationsPatch>,
  ) {
    const [row] = await tx
      .update(jobApplications)
      .set(input)
      .where(and(eq(jobApplications.userId, userId), eq(jobApplications.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(jobApplications)
      .where(and(eq(jobApplications.userId, userId), eq(jobApplications.id, id)))
      .returning();
    return row;
  },
};

export const eventsRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.eventsQuery>) {
    return tx
      .select()
      .from(jobApplicationEvents)
      .where(
        and(
          eq(jobApplicationEvents.userId, userId),
          query.cursor ? gt(jobApplicationEvents.id, query.cursor) : undefined,
          query.applicationId !== undefined
            ? eq(jobApplicationEvents.applicationId, query.applicationId)
            : undefined,
        ),
      )
      .orderBy(jobApplicationEvents.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(jobApplicationEvents)
      .where(and(eq(jobApplicationEvents.userId, userId), eq(jobApplicationEvents.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.eventsCreate>) {
    const [row] = await tx
      .insert(jobApplicationEvents)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(tx: Tx, userId: string, id: string, input: z.output<typeof schemas.eventsPatch>) {
    const [row] = await tx
      .update(jobApplicationEvents)
      .set(input)
      .where(and(eq(jobApplicationEvents.userId, userId), eq(jobApplicationEvents.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(jobApplicationEvents)
      .where(and(eq(jobApplicationEvents.userId, userId), eq(jobApplicationEvents.id, id)))
      .returning();
    return row;
  },
};

export async function insertApplicationEvent(
  tx: Tx,
  input: typeof jobApplicationEvents.$inferInsert,
) {
  await tx.insert(jobApplicationEvents).values(input);
}

export const statusesRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.statusQuery>) {
    return tx
      .select()
      .from(jobStatuses)
      .where(
        and(
          eq(jobStatuses.userId, userId),
          query.cursor ? gt(jobStatuses.id, query.cursor) : undefined,
        ),
      )
      .orderBy(jobStatuses.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(jobStatuses)
      .where(and(eq(jobStatuses.userId, userId), eq(jobStatuses.id, id)))
      .limit(1);
    return (await (lock ? query.for("update") : query))[0];
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.statusCreate>) {
    return (
      await tx
        .insert(jobStatuses)
        .values({ ...input, userId })
        .returning()
    )[0];
  },
  async update(tx: Tx, userId: string, id: string, input: z.output<typeof schemas.statusPatch>) {
    return (
      await tx
        .update(jobStatuses)
        .set(input)
        .where(and(eq(jobStatuses.userId, userId), eq(jobStatuses.id, id)))
        .returning()
    )[0];
  },
  async remove(tx: Tx, userId: string, id: string) {
    return (
      await tx
        .delete(jobStatuses)
        .where(and(eq(jobStatuses.userId, userId), eq(jobStatuses.id, id)))
        .returning()
    )[0];
  },
};
export async function renameCurrentStatus(tx: Tx, userId: string, before: string, after: string) {
  await tx
    .update(jobApplications)
    .set({ status: after })
    .where(and(eq(jobApplications.userId, userId), eq(jobApplications.status, before)));
}
export async function lockJobOwner(tx: Tx, userId: string) {
  return (
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update")
  )[0];
}
