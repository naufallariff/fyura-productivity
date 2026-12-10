import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { Tx } from "@/server/db/tx";
import { privateRoomEntries, privateRoomSettings } from "@/server/db/schema";

export async function findSettings(tx: Tx, userId: string) {
  const [row] = await tx
    .select()
    .from(privateRoomSettings)
    .where(eq(privateRoomSettings.userId, userId))
    .limit(1);
  return row;
}

export async function upsertSettings(
  tx: Tx,
  userId: string,
  values: Partial<typeof privateRoomSettings.$inferInsert>,
) {
  const [row] = await tx
    .insert(privateRoomSettings)
    .values({ userId, ...values })
    .onConflictDoUpdate({
      target: privateRoomSettings.userId,
      set: values,
    })
    .returning();
  return row;
}

export async function listEntries(tx: Tx, userId: string) {
  return tx
    .select()
    .from(privateRoomEntries)
    .where(eq(privateRoomEntries.userId, userId))
    .orderBy(desc(privateRoomEntries.loggedOn), desc(privateRoomEntries.occurredAt))
    .limit(2000);
}

export async function createEntry(
  tx: Tx,
  userId: string,
  input: typeof privateRoomEntries.$inferInsert,
) {
  const [row] = await tx
    .insert(privateRoomEntries)
    .values({ ...input, userId })
    .returning();
  return row;
}

export async function updateEntry(
  tx: Tx,
  userId: string,
  id: string,
  input: Partial<typeof privateRoomEntries.$inferInsert>,
) {
  const [row] = await tx
    .update(privateRoomEntries)
    .set(input)
    .where(and(eq(privateRoomEntries.userId, userId), eq(privateRoomEntries.id, id)))
    .returning();
  return row;
}

export async function removeEntry(tx: Tx, userId: string, id: string) {
  const [row] = await tx
    .delete(privateRoomEntries)
    .where(and(eq(privateRoomEntries.userId, userId), eq(privateRoomEntries.id, id)))
    .returning();
  return row;
}
