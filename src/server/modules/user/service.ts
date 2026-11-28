import "server-only";
import { withUser } from "@/server/db/tx";
import { parse } from "@/server/core/validation";
import { requireRecord } from "@/server/core/errors";
import * as schemas from "./schemas";
import * as repository from "./repository";
import { DEFAULT_APPEARANCE } from "@/shared/appearance/model";

export async function getProfile(userId: string) {
  return withUser(userId, async (tx) => requireRecord(await repository.findProfile(tx, userId)));
}
export async function updateProfile(userId: string, input: unknown) {
  const value = parse(schemas.profilePatch, input);
  return withUser(userId, async (tx) =>
    requireRecord(await repository.updateProfile(tx, userId, value)),
  );
}
export async function getPreferences(userId: string) {
  return withUser(userId, async (tx) => {
    requireRecord(await repository.findProfile(tx, userId));
    return (
      (await repository.findPreferences(tx, userId)) ?? {
        userId,
        ...DEFAULT_APPEARANCE,
      }
    );
  });
}

export async function getAccount(userId: string) {
  return withUser(userId, async (tx) => {
    const profile = requireRecord(await repository.findProfile(tx, userId));
    const preferences = await repository.findPreferences(tx, userId);
    return { profile, preferences: preferences ?? { ...DEFAULT_APPEARANCE, userId } };
  });
}
export async function savePreferences(userId: string, input: unknown) {
  const value = parse(schemas.preferencesPatch, input);
  return withUser(userId, async (tx) =>
    requireRecord(await repository.savePreferences(tx, userId, value)),
  );
}
