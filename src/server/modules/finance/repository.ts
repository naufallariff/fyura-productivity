import "server-only";
import { eq } from "drizzle-orm";
import { financeSnapshots } from "@/server/db/schema";
import type { Tx } from "@/server/db/tx";

export type FinanceSnapshotRow = typeof financeSnapshots.$inferSelect;

export async function findFinanceSnapshot(
  tx: Tx,
  userId: string,
): Promise<FinanceSnapshotRow | undefined> {
  const [row] = await tx
    .select()
    .from(financeSnapshots)
    .where(eq(financeSnapshots.userId, userId))
    .limit(1);
  return row;
}

export async function upsertFinanceSnapshot(
  tx: Tx,
  userId: string,
  values: Partial<{
    spreadsheetId: string;
    spreadsheetTitle: string | null;
    lastSyncedAt: Date | null;
    syncError: string | null;
    snapshot: Record<string, unknown> | null;
  }>,
): Promise<FinanceSnapshotRow> {
  const [row] = await tx
    .insert(financeSnapshots)
    .values({
      userId,
      spreadsheetId: values.spreadsheetId ?? "16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ",
      spreadsheetTitle: values.spreadsheetTitle ?? null,
      lastSyncedAt: values.lastSyncedAt ?? null,
      syncError: values.syncError ?? null,
      snapshot: values.snapshot ?? null,
    })
    .onConflictDoUpdate({
      target: financeSnapshots.userId,
      set: values,
    })
    .returning();
  return row!;
}
