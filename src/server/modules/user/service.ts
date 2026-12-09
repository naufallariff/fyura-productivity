import "server-only";
import { withUser } from "@/server/db/tx";
import { parse } from "@/server/core/validation";
import { requireRecord } from "@/server/core/errors";
import * as schemas from "./schemas";
import * as repository from "./repository";
import { DEFAULT_APPEARANCE } from "@/shared/appearance/model";

type AccountRecord = {
  profile: NonNullable<Awaited<ReturnType<typeof repository.findProfile>>>;
  preferences:
    | NonNullable<Awaited<ReturnType<typeof repository.findPreferences>>>
    | ({ userId: string } & typeof DEFAULT_APPEARANCE);
};

const ACCOUNT_TTL_MS = 60_000;
const accountCache = new Map<string, { value: AccountRecord; expiresAt: number }>();

export function invalidateAccountCache(userId: string) {
  accountCache.delete(userId);
}

export function resetAccountCache() {
  accountCache.clear();
}

export async function getProfile(userId: string) {
  return withUser(userId, async (tx) => requireRecord(await repository.findProfile(tx, userId)));
}
export async function updateProfile(userId: string, input: unknown) {
  const value = parse(schemas.profilePatch, input);
  const updated = await withUser(userId, async (tx) =>
    requireRecord(await repository.updateProfile(tx, userId, value)),
  );
  invalidateAccountCache(userId);
  return updated;
}
export async function getPreferences(userId: string) {
  return withUser(userId, async (tx) => {
    const [profile, preferences] = await Promise.all([
      repository.findProfile(tx, userId),
      repository.findPreferences(tx, userId),
    ]);
    requireRecord(profile);
    return (
      preferences ?? {
        userId,
        ...DEFAULT_APPEARANCE,
      }
    );
  });
}

export async function getAccount(userId: string): Promise<AccountRecord> {
  const now = Date.now();
  const cached = accountCache.get(userId);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }
  const fresh = await withUser(userId, async (tx) => {
    const [rawProfile, preferences] = await Promise.all([
      repository.findProfile(tx, userId),
      repository.findPreferences(tx, userId),
    ]);
    const profile = requireRecord(rawProfile);
    return { profile, preferences: preferences ?? { ...DEFAULT_APPEARANCE, userId } };
  });
  accountCache.set(userId, { value: fresh, expiresAt: now + ACCOUNT_TTL_MS });
  return fresh;
}
export async function savePreferences(userId: string, input: unknown) {
  const value = parse(schemas.preferencesPatch, input);
  const saved = await withUser(userId, async (tx) =>
    requireRecord(await repository.savePreferences(tx, userId, value)),
  );
  invalidateAccountCache(userId);
  return saved;
}
