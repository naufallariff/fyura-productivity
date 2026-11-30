import "server-only";
import { randomUUID } from "node:crypto";
import { withUser } from "@/server/db/tx";
import { requireRecord } from "@/server/core/errors";
import { compressProfilePhoto } from "./photo-image";
import { findPhoto, replacePhoto } from "./repository";

export function getProfilePhoto(userId: string) {
  return withUser(userId, async (tx) => {
    const photo = requireRecord(await findPhoto(tx, userId));
    requireRecord(photo.data ?? undefined);
    return photo;
  });
}
export async function saveProfilePhoto(userId: string, input: Uint8Array) {
  const photoData = await compressProfilePhoto(input);
  return withUser(userId, async (tx) =>
    requireRecord(await replacePhoto(tx, userId, { photoData, photoVersion: randomUUID() })),
  );
}
export function removeProfilePhoto(userId: string) {
  return withUser(userId, async (tx) =>
    requireRecord(await replacePhoto(tx, userId, { photoData: null, photoVersion: null })),
  );
}
