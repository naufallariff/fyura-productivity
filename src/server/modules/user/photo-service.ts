import "server-only";
import { randomUUID } from "node:crypto";
import { withUser } from "@/server/db/tx";
import { requireRecord } from "@/server/core/errors";
import { compressProfilePhoto } from "./photo-image";
import { findPhoto, replacePhoto } from "./repository";
import { invalidateAccountCache } from "./service";

export function getProfilePhoto(userId: string) {
  return withUser(userId, async (tx) => {
    const photo = requireRecord(await findPhoto(tx, userId));
    requireRecord(photo.data ?? undefined);
    return photo;
  });
}
export async function saveProfilePhoto(userId: string, input: Uint8Array) {
  const photoData = await compressProfilePhoto(input);
  const saved = await withUser(userId, async (tx) =>
    requireRecord(await replacePhoto(tx, userId, { photoData, photoVersion: randomUUID() })),
  );
  invalidateAccountCache(userId);
  return saved;
}
export async function removeProfilePhoto(userId: string) {
  const removed = await withUser(userId, async (tx) =>
    requireRecord(await replacePhoto(tx, userId, { photoData: null, photoVersion: null })),
  );
  invalidateAccountCache(userId);
  return removed;
}
