import "server-only";
import { and, eq, gt } from "drizzle-orm";
import type { Tx } from "@/server/db/tx";
import { weeklyScheduleItems } from "@/server/db/schema";
import type { z } from "zod";
import * as schemas from "./schemas";

export const scheduleItemsRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.scheduleItemsQuery>) {
    return tx
      .select()
      .from(weeklyScheduleItems)
      .where(
        and(
          eq(weeklyScheduleItems.userId, userId),
          query.cursor ? gt(weeklyScheduleItems.id, query.cursor) : undefined,
          query.weekday !== undefined ? eq(weeklyScheduleItems.weekday, query.weekday) : undefined,
        ),
      )
      .orderBy(weeklyScheduleItems.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(weeklyScheduleItems)
      .where(and(eq(weeklyScheduleItems.userId, userId), eq(weeklyScheduleItems.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.scheduleItemsCreate>) {
    const [row] = await tx
      .insert(weeklyScheduleItems)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(
    tx: Tx,
    userId: string,
    id: string,
    input: z.output<typeof schemas.scheduleItemsPatch>,
  ) {
    const [row] = await tx
      .update(weeklyScheduleItems)
      .set(input)
      .where(and(eq(weeklyScheduleItems.userId, userId), eq(weeklyScheduleItems.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(weeklyScheduleItems)
      .where(and(eq(weeklyScheduleItems.userId, userId), eq(weeklyScheduleItems.id, id)))
      .returning();
    return row;
  },
};
