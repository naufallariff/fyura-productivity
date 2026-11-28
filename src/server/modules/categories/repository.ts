import "server-only";
import { and, eq, gt } from "drizzle-orm";
import type { Tx } from "@/server/db/tx";
import { activityCategories } from "@/server/db/schema";
import type { z } from "zod";
import * as schemas from "./schemas";

export const categoriesRepository = {
  async list(tx: Tx, userId: string, query: z.output<typeof schemas.categoriesQuery>) {
    return tx
      .select()
      .from(activityCategories)
      .where(
        and(
          eq(activityCategories.userId, userId),
          query.cursor ? gt(activityCategories.id, query.cursor) : undefined,
        ),
      )
      .orderBy(activityCategories.id)
      .limit(query.limit + 1);
  },
  async find(tx: Tx, userId: string, id: string, lock = false) {
    const query = tx
      .select()
      .from(activityCategories)
      .where(and(eq(activityCategories.userId, userId), eq(activityCategories.id, id)))
      .limit(1);
    const [row] = await (lock ? query.for("update") : query);
    return row;
  },
  async create(tx: Tx, userId: string, input: z.output<typeof schemas.categoriesCreate>) {
    const [row] = await tx
      .insert(activityCategories)
      .values({ ...input, userId })
      .returning();
    return row;
  },
  async update(
    tx: Tx,
    userId: string,
    id: string,
    input: z.output<typeof schemas.categoriesPatch>,
  ) {
    const [row] = await tx
      .update(activityCategories)
      .set(input)
      .where(and(eq(activityCategories.userId, userId), eq(activityCategories.id, id)))
      .returning();
    return row;
  },
  async remove(tx: Tx, userId: string, id: string) {
    const [row] = await tx
      .delete(activityCategories)
      .where(and(eq(activityCategories.userId, userId), eq(activityCategories.id, id)))
      .returning();
    return row;
  },
};
