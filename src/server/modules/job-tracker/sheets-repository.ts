import "server-only";
import { and, eq } from "drizzle-orm";
import {
  jobApplications,
  jobApplicationEvents,
  jobStatuses,
  jobSheetSync,
} from "@/server/db/schema";
import type { Tx } from "@/server/db/tx";
import { APP_FIELDS, EVENT_FIELDS, type SyncRecord } from "./sheets-rules";
import { applicationsCreate, statusCreate } from "./schemas";
import { serializeRecord } from "../serialize";
import { DomainError } from "@/server/core/errors";

export async function findState(tx: Tx, userId: string, lock = false) {
  const query = tx.select().from(jobSheetSync).where(eq(jobSheetSync.userId, userId));
  try {
    return (await (lock ? query.for("update") : query))[0];
  } catch (error) {
    const failure = error as { code?: string; cause?: { code?: string } };
    if (["42P01", "42703"].includes(failure.cause?.code ?? failure.code ?? ""))
      throw new DomainError(
        "SERVICE_UNAVAILABLE",
        "Job Sheets storage is not available on the app database yet. Apply migration 0013 to the runtime database.",
      );
    throw error;
  }
}
export async function setEnabled(tx: Tx, userId: string, enabled: boolean, spreadsheetId: string) {
  await tx
    .insert(jobSheetSync)
    .values({ userId, spreadsheetId, enabled })
    .onConflictDoUpdate({ target: jobSheetSync.userId, set: { enabled } });
}
export async function updateState(
  tx: Tx,
  userId: string,
  values: Partial<typeof jobSheetSync.$inferInsert>,
  leaseToken?: string,
) {
  const { userId: _owner, spreadsheetId: _sheet, ...safe } = values;
  void _owner;
  void _sheet;
  await tx
    .update(jobSheetSync)
    .set(safe)
    .where(
      and(
        eq(jobSheetSync.userId, userId),
        leaseToken ? eq(jobSheetSync.leaseToken, leaseToken) : undefined,
      ),
    );
}
export async function readLocked(tx: Tx, userId: string): Promise<SyncRecord[]> {
  const applications = await tx
    .select()
    .from(jobApplications)
    .where(eq(jobApplications.userId, userId))
    .for("update");
  const statuses = await tx
    .select()
    .from(jobStatuses)
    .where(eq(jobStatuses.userId, userId))
    .for("update");
  const events = await tx
    .select()
    .from(jobApplicationEvents)
    .where(eq(jobApplicationEvents.userId, userId))
    .for("update");
  if (applications.length > 5000 || statuses.length > 5000 || events.length > 5000)
    throw new DomainError("VALIDATION_FAILED", "Job sync supports at most 5000 rows per tab.");
  return [
    ...applications.map((row) => {
      const item = serializeRecord(row);
      return {
        kind: "applications" as const,
        id: row.id,
        values: Object.fromEntries(APP_FIELDS.map((key) => [key, item[key] ?? null])),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      };
    }),
    ...statuses.map((row) => ({
      kind: "statuses" as const,
      id: row.name,
      values: { name: row.name, outcome: row.outcome, position: row.position },
    })),
    ...events.map((row) => {
      const item = serializeRecord(row);
      return {
        kind: "events" as const,
        id: row.id,
        values: Object.fromEntries(EVENT_FIELDS.map((key) => [key, item[key] ?? null])),
        createdAt: item.createdAt,
      };
    }),
  ];
}
export async function applyPull(tx: Tx, userId: string, rows: SyncRecord[]) {
  for (const record of rows.filter((row) => row.kind === "statuses")) {
    const input = statusCreate.parse(record.values);
    const existing = (
      await tx
        .select()
        .from(jobStatuses)
        .where(and(eq(jobStatuses.userId, userId), eq(jobStatuses.name, input.name)))
    )[0];
    if (existing)
      await tx
        .update(jobStatuses)
        .set(input)
        .where(and(eq(jobStatuses.userId, userId), eq(jobStatuses.id, existing.id)));
    else await tx.insert(jobStatuses).values({ ...input, userId });
  }
  for (const record of rows.filter((row) => row.kind === "applications")) {
    const input = applicationsCreate.parse(record.values);
    const existing = (
      await tx
        .select({ id: jobApplications.id })
        .from(jobApplications)
        .where(and(eq(jobApplications.userId, userId), eq(jobApplications.id, record.id)))
    )[0];
    if (existing)
      await tx
        .update(jobApplications)
        .set(input)
        .where(and(eq(jobApplications.userId, userId), eq(jobApplications.id, record.id)));
    else
      await tx.insert(jobApplications).values({
        ...input,
        id: record.id,
        userId,
        ...(record.createdAt ? { createdAt: new Date(record.createdAt) } : {}),
        ...(record.updatedAt ? { updatedAt: new Date(record.updatedAt) } : {}),
      });
  }
  for (const record of rows.filter((row) => row.kind === "events")) {
    const input = {
      applicationId: String(record.values.applicationId),
      kind: String(record.values.kind),
      occurredAt: new Date(String(record.values.occurredAt)),
      fromStatus: record.values.fromStatus as string | null,
      toStatus: record.values.toStatus as string | null,
      notes: record.values.notes as string | null,
    };
    const application = (
      await tx
        .select({ id: jobApplications.id })
        .from(jobApplications)
        .where(and(eq(jobApplications.userId, userId), eq(jobApplications.id, input.applicationId)))
    )[0];
    if (!application)
      throw new DomainError("CONFLICT", "History refers to an unavailable application.");
    const existing = (
      await tx
        .select({ id: jobApplicationEvents.id })
        .from(jobApplicationEvents)
        .where(and(eq(jobApplicationEvents.userId, userId), eq(jobApplicationEvents.id, record.id)))
    )[0];
    if (existing)
      await tx
        .update(jobApplicationEvents)
        .set(input)
        .where(
          and(eq(jobApplicationEvents.userId, userId), eq(jobApplicationEvents.id, record.id)),
        );
    else
      await tx.insert(jobApplicationEvents).values({
        ...input,
        id: record.id,
        userId,
        ...(record.createdAt ? { createdAt: new Date(record.createdAt) } : {}),
      });
  }
}
