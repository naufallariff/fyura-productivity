import { requestJson } from "./http";
import type {
  EntryKind,
  PrivateEntry,
  PrivateRoomSettings,
  RecoveryState,
  TriggerSummary,
} from "@/shared/private-room/model";

export interface PrivateRoomStatusPayload {
  pinConfigured: boolean;
  unlocked: boolean;
  blurMode: boolean;
}

export interface PrivateRoomBootstrapPayload {
  settings: PrivateRoomSettings;
  entries: PrivateEntry[];
  recovery: RecoveryState;
  triggers: TriggerSummary;
  today: string;
}

export function getPrivateRoomStatus(signal?: AbortSignal) {
  return requestJson<PrivateRoomStatusPayload>("/api/v1/private-room/status", { signal });
}

export function postPrivateUnlock(
  payload:
    | { mode: "setup" | "unlock"; pin: string }
    | { mode: "change"; currentPin: string; newPin: string }
    | { mode: "lock" },
) {
  return requestJson<{ locked: boolean; pinConfigured: boolean }>("/api/v1/private-room/unlock", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getPrivateRoomBootstrap(signal?: AbortSignal) {
  return requestJson<PrivateRoomBootstrapPayload>("/api/v1/private-room/bootstrap", { signal });
}

export function patchPrivateSettings(
  patch: Partial<{
    blurMode: boolean;
    targetReleaseDays: number;
    targetFullDays: number;
    startedOn: string;
  }>,
) {
  return requestJson<PrivateRoomSettings>("/api/v1/private-room/settings", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export interface PrivateEntryInput {
  loggedOn: string;
  entryKind: EntryKind;
  intensity?: number | null;
  occurrenceCount?: number;
  happenedMinute?: number | null;
  stateTags?: string[];
  cueTrigger?: string | null;
  strategy?: string | null;
  notes?: string | null;
  occurredAt?: string;
}

export function createPrivateEntryClient(input: PrivateEntryInput) {
  return requestJson<PrivateEntry>("/api/v1/private-room/entries", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updatePrivateEntryClient(id: string, input: PrivateEntryInput) {
  return requestJson<PrivateEntry>(`/api/v1/private-room/entries/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deletePrivateEntryClient(id: string) {
  return requestJson<{ id: string }>(`/api/v1/private-room/entries/${id}`, {
    method: "DELETE",
  });
}
