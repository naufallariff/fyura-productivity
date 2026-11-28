import "server-only";
import { and, eq, gt, lte } from "drizzle-orm";
import type { Tx } from "@/server/db/tx";
import { jobApplications, jobApplicationEvents } from "@/server/db/schema";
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
