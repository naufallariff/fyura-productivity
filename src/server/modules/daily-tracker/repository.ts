import "server-only";
import { and, eq, gt, lt } from "drizzle-orm";
import type { Tx } from "@/server/db/tx";
import { timeBlocks, activityCategories } from "@/server/db/schema";
import type { z } from "zod";
import * as schemas from "./schemas";

export const timeBlocksRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.timeBlocksQuery>) {
    return tx
      .select()
      .from(timeBlocks)
      .where(
        and(
          eq(timeBlocks.userId, userId),
          query.cursor ? gt(timeBlocks.id, query.cursor) : undefined,
          query.categoryId !== undefined ? eq(timeBlocks.categoryId, query.categoryId) : undefined,
          query.from ? gt(timeBlocks.endedAt, query.from) : undefined,
          query.until ? lt(timeBlocks.startedAt, query.until) : undefined,
        ),
      )
      .orderBy(timeBlocks.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(timeBlocks)
      .where(and(eq(timeBlocks.userId, userId), eq(timeBlocks.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.timeBlocksCreate>) {
    const [row] = await tx
      .insert(timeBlocks)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(
    tx: Tx,
    userId: string,
    id: string,
    input: z.output<typeof schemas.timeBlocksPatch>,
  ) {
    const [row] = await tx
      .update(timeBlocks)
      .set(input)
      .where(and(eq(timeBlocks.userId, userId), eq(timeBlocks.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(timeBlocks)
      .where(and(eq(timeBlocks.userId, userId), eq(timeBlocks.id, id)))
      .returning();
    return row;
  },
};

export function listSummaryBlocks(tx: Tx, userId: string, from: Date, until: Date) {
  return tx
    .select({
      categoryId: timeBlocks.categoryId,
      startedAt: timeBlocks.startedAt,
      endedAt: timeBlocks.endedAt,
      isFocus: activityCategories.isFocus,
      categoryName: activityCategories.name,
      activity: timeBlocks.activity,
    })
    .from(timeBlocks)
    .innerJoin(
      activityCategories,
      and(eq(timeBlocks.categoryId, activityCategories.id), eq(activityCategories.userId, userId)),
    )
    .where(
      and(
        eq(timeBlocks.userId, userId),
        gt(timeBlocks.endedAt, from),
        lt(timeBlocks.startedAt, until),
      ),
    )
    .limit(10001);
}
