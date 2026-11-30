import "server-only";
import { eq } from "drizzle-orm";
import type { z } from "zod";
import type { Tx } from "@/server/db/tx";
import { users, userPreferences } from "@/server/db/schema";
import type { profilePatch, preferencesPatch } from "./schemas";

export async function findProfile(tx: Tx, userId: string) {
  const [row] = await tx.select(profileColumns).from(users).where(eq(users.id, userId)).limit(1);
  return row;
}
export async function updateProfile(tx: Tx, userId: string, input: z.output<typeof profilePatch>) {
  const [row] = await tx
    .update(users)
    .set(input)
    .where(eq(users.id, userId))
    .returning(profileColumns);
  return row;
}

// Never include photo bytes in account/layout or profile JSON responses.
const profileColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  locale: users.locale,
  timezone: users.timezone,
  photoVersion: users.photoVersion,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

export async function findPhoto(tx: Tx, userId: string) {
  const [row] = await tx
    .select({ data: users.photoData, version: users.photoVersion })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row;
}
export async function replacePhoto(
  tx: Tx,
  userId: string,
  photo: { photoData: Buffer | null; photoVersion: string | null },
) {
  const [row] = await tx
    .update(users)
    .set(photo)
    .where(eq(users.id, userId))
    .returning({ photoVersion: users.photoVersion });
  return row;
}
export async function findPreferences(tx: Tx, userId: string) {
  const [row] = await tx
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);
  return row;
}
export async function savePreferences(
  tx: Tx,
  userId: string,
  input: z.output<typeof preferencesPatch>,
) {
  const [row] = await tx
    .insert(userPreferences)
    .values({ userId, ...input })
    .onConflictDoUpdate({ target: userPreferences.userId, set: input })
    .returning();
  return row;
}
