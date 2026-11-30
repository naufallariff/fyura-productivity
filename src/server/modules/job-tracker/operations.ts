import "server-only";
import { withUser } from "@/server/db/tx";
import { parse, uuid } from "@/server/core/validation";
import { z } from "zod";
import { STANDARD_STATUSES } from "@/shared/job-tracker/model";
import { DomainError, requireRecord } from "@/server/core/errors";
import { changeSchema, followUpSchema } from "./schemas";
import {
  applicationsRepository,
  insertApplicationEvent,
  statusesRepository,
  lockJobOwner,
} from "./repository";

export async function initializeStatuses(userId: string, input: unknown) {
  parse(z.object({}).strict(), input);
  return withUser(userId, async (tx) => {
    requireRecord(await lockJobOwner(tx, userId));
    if ((await statusesRepository.list(tx, userId, { limit: 1 })).length)
      throw new DomainError("CONFLICT", "Statuses already exist. Edit them instead.");
    const rows = [];
    for (const status of STANDARD_STATUSES)
      rows.push(requireRecord(await statusesRepository.create(tx, userId, status)));
    return rows;
  });
}

// Effective dates describe the event; saving always updates the current record.
export async function confirmApplicationChange(userId: string, id: unknown, input: unknown) {
  const key = parse(uuid, id);
  const value = parse(changeSchema, input);
  return withUser(userId, async (tx) => {
    const before = requireRecord(await applicationsRepository.find(tx, userId, key, true));
    if (before.status !== value.expectedStatus)
      throw new DomainError("CONFLICT", "Status changed elsewhere. Refresh before confirming.");
    if (value.changes.followUpOn !== undefined && before.followUpOn !== value.expectedFollowUpOn)
      throw new DomainError(
        "CONFLICT",
        "Follow-up date changed elsewhere. Refresh before confirming.",
      );
    const after = requireRecord(
      await applicationsRepository.update(tx, userId, key, value.changes),
    );
    if (before.status !== after.status)
      await insertApplicationEvent(tx, {
        userId,
        applicationId: key,
        kind: "STATUS_CHANGED",
        occurredAt: value.occurredAt,
        fromStatus: before.status,
        toStatus: after.status,
        notes: value.notes,
      });
    if (before.followUpOn !== after.followUpOn)
      await insertApplicationEvent(tx, {
        userId,
        applicationId: key,
        kind: "NOTE",
        occurredAt: value.occurredAt,
        notes: `Follow-up schedule: ${before.followUpOn ?? "none"} → ${after.followUpOn ?? "none"}`,
      });
    return after;
  });
}
export async function recordFollowUp(userId: string, id: unknown, input: unknown) {
  const key = parse(uuid, id);
  const value = parse(followUpSchema, input);
  return withUser(userId, async (tx) => {
    const before = requireRecord(await applicationsRepository.find(tx, userId, key, true));
    if (before.followUpOn !== value.expectedFollowUpOn)
      throw new DomainError(
        "CONFLICT",
        "Follow-up date changed elsewhere. Refresh before confirming.",
      );
    const after = requireRecord(
      await applicationsRepository.update(tx, userId, key, { followUpOn: value.followUpOn }),
    );
    await insertApplicationEvent(tx, {
      userId,
      applicationId: key,
      kind: "FOLLOW_UP",
      occurredAt: value.occurredAt,
      notes: `Previous due: ${before.followUpOn ?? "none"}. Next due: ${value.followUpOn ?? "none"}.${value.notes ? `\n${value.notes}` : ""}`,
    });
    return after;
  });
}
