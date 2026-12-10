import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { noteCategories, notes } from "@/server/db/schema";
import type { Tx } from "@/server/db/tx";

export async function listNoteCategories(tx: Tx, userId: string) {
  return tx
    .select()
    .from(noteCategories)
    .where(eq(noteCategories.userId, userId))
    .orderBy(asc(noteCategories.position), asc(noteCategories.createdAt));
}

export async function createNoteCategory(
  tx: Tx,
  userId: string,
  values: { name: string; color: string; position: number },
) {
  const [row] = await tx
    .insert(noteCategories)
    .values({ userId, ...values })
    .returning();
  return row!;
}

export async function removeNoteCategory(tx: Tx, userId: string, id: string) {
  const [row] = await tx
    .delete(noteCategories)
    .where(and(eq(noteCategories.userId, userId), eq(noteCategories.id, id)))
    .returning();
  return row;
}

export async function listNotes(tx: Tx, userId: string) {
  return tx
    .select()
    .from(notes)
    .where(eq(notes.userId, userId))
    .orderBy(desc(notes.pinned), desc(notes.updatedAt));
}

export async function createNote(
  tx: Tx,
  userId: string,
  values: {
    title: string;
    content: string;
    categoryId: string | null;
    pinned: boolean;
  },
) {
  const [row] = await tx
    .insert(notes)
    .values({ userId, ...values })
    .returning();
  return row!;
}

export async function updateNote(
  tx: Tx,
  userId: string,
  id: string,
  patch: Partial<{
    title: string;
    content: string;
    categoryId: string | null;
    pinned: boolean;
    archivedAt: Date | null;
  }>,
) {
  const [row] = await tx
    .update(notes)
    .set(patch)
    .where(and(eq(notes.userId, userId), eq(notes.id, id)))
    .returning();
  return row;
}

export async function removeNote(tx: Tx, userId: string, id: string) {
  const [row] = await tx
    .delete(notes)
    .where(and(eq(notes.userId, userId), eq(notes.id, id)))
    .returning();
  return row;
}
