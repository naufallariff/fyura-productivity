import "server-only";
import { withUser, type Tx } from "@/server/db/tx";
import { DomainError, requireRecord } from "@/server/core/errors";
import { assertValid, parse, uuid } from "@/server/core/validation";
import { localDate } from "@/shared/daily-tracker/model";
import {
  computeRecoveryState,
  summarizeTriggers,
  type PrivateEntry,
  type PrivateRoomSettings,
  type RecoveryState,
  type TriggerSummary,
} from "@/shared/private-room/model";
import { serializeList } from "@/server/modules/serialize";
import * as repository from "./repository";
import * as schemas from "./schemas";
import { createUnlockToken, hashPin, verifyPin, verifyUnlockToken } from "./pin";

export interface PrivateRoomBootstrapData {
  settings: PrivateRoomSettings;
  entries: PrivateEntry[];
  recovery: RecoveryState;
  triggers: TriggerSummary;
  today: string;
}

function defaultSettings(today: string): PrivateRoomSettings {
  return {
    pinConfigured: false,
    blurMode: true,
    targetReleaseDays: 180,
    targetFullDays: 365,
    startedOn: today,
  };
}

function toPublicSettings(
  row: Awaited<ReturnType<typeof repository.findSettings>>,
  today: string,
): PrivateRoomSettings {
  if (!row) return defaultSettings(today);
  return {
    pinConfigured: Boolean(row.pinHash),
    blurMode: row.blurMode,
    targetReleaseDays: row.targetReleaseDays,
    targetFullDays: row.targetFullDays,
    startedOn: row.startedOn,
  };
}

async function assertRoomUnlocked(tx: Tx, userId: string, unlockToken: string | undefined) {
  const settings = await repository.findSettings(tx, userId);
  if (!settings?.pinHash) {
    throw new DomainError("FORBIDDEN", "Set a private passcode before entering this space");
  }
  if (!verifyUnlockToken(unlockToken, userId)) {
    throw new DomainError("FORBIDDEN", "Private room is locked");
  }
  return settings;
}

export async function getPrivateRoomStatus(userId: string, unlockToken: string | undefined) {
  return withUser(userId, async (tx) => {
    const settings = await repository.findSettings(tx, userId);
    const pinConfigured = Boolean(settings?.pinHash);
    return {
      pinConfigured,
      unlocked: pinConfigured && verifyUnlockToken(unlockToken, userId),
      blurMode: settings?.blurMode ?? true,
    };
  });
}

export async function setupOrUnlockPrivateRoom(
  userId: string,
  input: unknown,
): Promise<{ token: string | null; locked: boolean; pinConfigured: boolean }> {
  const payload = parse(schemas.unlockSchema, input);
  if (payload.mode === "lock") {
    return { token: null, locked: true, pinConfigured: true };
  }

  return withUser(userId, async (tx) => {
    const existing = await repository.findSettings(tx, userId);

    if (payload.mode === "setup") {
      if (existing?.pinHash) {
        throw new DomainError("CONFLICT", "Passcode is already configured");
      }
      const pinHash = await hashPin(payload.pin);
      await repository.upsertSettings(tx, userId, { pinHash });
      return { token: createUnlockToken(userId), locked: false, pinConfigured: true };
    }

    if (!existing?.pinHash) {
      throw new DomainError("NOT_FOUND", "Passcode has not been set up yet");
    }

    if (payload.mode === "unlock") {
      const ok = await verifyPin(payload.pin, existing.pinHash);
      if (!ok) throw new DomainError("FORBIDDEN", "Incorrect passcode");
      return { token: createUnlockToken(userId), locked: false, pinConfigured: true };
    }

    // mode === "change"
    const ok = await verifyPin(payload.currentPin, existing.pinHash);
    if (!ok) throw new DomainError("FORBIDDEN", "Current passcode is incorrect");
    const nextHash = await hashPin(payload.newPin);
    await repository.upsertSettings(tx, userId, { pinHash: nextHash });
    return { token: createUnlockToken(userId), locked: false, pinConfigured: true };
  });
}

export async function getPrivateRoomBootstrap(
  userId: string,
  timezone: string,
  unlockToken: string | undefined,
): Promise<PrivateRoomBootstrapData> {
  const today = localDate(new Date(), timezone);
  return withUser(userId, async (tx) => {
    const settingsRow = await assertRoomUnlocked(tx, userId, unlockToken);
    const rawEntries = await repository.listEntries(tx, userId);
    const entries = serializeList(rawEntries).map((row) => ({
      ...row,
      entryKind: row.entryKind as PrivateEntry["entryKind"],
      stateTags: Array.isArray(row.stateTags) ? row.stateTags : [],
    }));
    const settings = toPublicSettings(settingsRow, today);
    return {
      settings,
      entries,
      recovery: computeRecoveryState(entries, {
        today,
        targetReleaseDays: settings.targetReleaseDays,
        targetFullDays: settings.targetFullDays,
      }),
      triggers: summarizeTriggers(entries),
      today,
    };
  });
}

export async function updatePrivateSettings(
  userId: string,
  unlockToken: string | undefined,
  input: unknown,
  timezone: string,
) {
  const value = parse(schemas.settingsPatchSchema, input);
  const today = localDate(new Date(), timezone);
  return withUser(userId, async (tx) => {
    const current = await assertRoomUnlocked(tx, userId, unlockToken);
    const nextRelease = value.targetReleaseDays ?? current.targetReleaseDays;
    const nextFull = value.targetFullDays ?? current.targetFullDays;
    assertValid(nextFull >= nextRelease, "Full target days must exceed release target days");
    const updated = requireRecord(await repository.upsertSettings(tx, userId, value));
    return toPublicSettings(updated, today);
  });
}

export async function createPrivateEntry(
  userId: string,
  unlockToken: string | undefined,
  input: unknown,
): Promise<PrivateEntry> {
  const value = parse(schemas.entryCreateSchema, input);
  return withUser(userId, async (tx) => {
    await assertRoomUnlocked(tx, userId, unlockToken);
    const created = requireRecord(
      await repository.createEntry(tx, userId, {
        userId,
        loggedOn: value.loggedOn,
        entryKind: value.entryKind,
        intensity: value.entryKind === "clean_day" ? null : (value.intensity ?? null),
        occurrenceCount: value.entryKind === "clean_day" ? 1 : (value.occurrenceCount ?? 1),
        happenedMinute: value.entryKind === "clean_day" ? null : (value.happenedMinute ?? null),
        stateTags: value.stateTags ?? [],
        cueTrigger: value.cueTrigger ?? null,
        strategy: value.strategy ?? null,
        notes: value.notes ?? null,
        ...(value.occurredAt ? { occurredAt: value.occurredAt } : {}),
      }),
    );
    return {
      ...created,
      entryKind: created.entryKind as PrivateEntry["entryKind"],
      stateTags: Array.isArray(created.stateTags) ? created.stateTags : [],
      occurredAt: created.occurredAt.toISOString(),
    };
  });
}

export async function updatePrivateEntry(
  userId: string,
  unlockToken: string | undefined,
  id: unknown,
  input: unknown,
): Promise<PrivateEntry> {
  const key = parse(uuid, id);
  const value = parse(schemas.entryPatchSchema, input);
  return withUser(userId, async (tx) => {
    await assertRoomUnlocked(tx, userId, unlockToken);
    const updated = requireRecord(
      await repository.updateEntry(
        tx,
        userId,
        key,
        value.entryKind === "clean_day"
          ? { ...value, occurrenceCount: 1, happenedMinute: null, intensity: null }
          : value,
      ),
    );
    return {
      ...updated,
      entryKind: updated.entryKind as PrivateEntry["entryKind"],
      stateTags: Array.isArray(updated.stateTags) ? updated.stateTags : [],
      occurredAt: updated.occurredAt.toISOString(),
    };
  });
}

export async function deletePrivateEntry(
  userId: string,
  unlockToken: string | undefined,
  id: unknown,
) {
  const key = parse(uuid, id);
  return withUser(userId, async (tx) => {
    await assertRoomUnlocked(tx, userId, unlockToken);
    requireRecord(await repository.removeEntry(tx, userId, key));
    return { id: key };
  });
}
