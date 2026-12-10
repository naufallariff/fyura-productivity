import "server-only";
import { eq } from "drizzle-orm";
import { googleConnections } from "@/server/db/schema";
import type { Tx } from "@/server/db/tx";

export type GoogleConnectionRow = typeof googleConnections.$inferSelect;

export async function findGoogleConnection(
  tx: Tx,
  userId: string,
): Promise<GoogleConnectionRow | undefined> {
  const [row] = await tx
    .select()
    .from(googleConnections)
    .where(eq(googleConnections.userId, userId))
    .limit(1);
  return row;
}

export async function upsertGoogleConnection(
  tx: Tx,
  userId: string,
  values: {
    googleEmail?: string | null;
    scopes: string[];
    accessTokenEncrypted: string;
    refreshTokenEncrypted?: string | null;
    expiresAt: Date | null;
    status: "connected" | "needs_reconnect";
  },
): Promise<GoogleConnectionRow> {
  const [row] = await tx
    .insert(googleConnections)
    .values({
      userId,
      googleEmail: values.googleEmail ?? null,
      scopes: values.scopes,
      accessTokenEncrypted: values.accessTokenEncrypted,
      refreshTokenEncrypted: values.refreshTokenEncrypted ?? null,
      expiresAt: values.expiresAt,
      status: values.status,
    })
    .onConflictDoUpdate({
      target: googleConnections.userId,
      set: {
        ...(values.googleEmail !== undefined ? { googleEmail: values.googleEmail } : {}),
        scopes: values.scopes,
        accessTokenEncrypted: values.accessTokenEncrypted,
        ...(values.refreshTokenEncrypted !== undefined
          ? { refreshTokenEncrypted: values.refreshTokenEncrypted }
          : {}),
        expiresAt: values.expiresAt,
        status: values.status,
      },
    })
    .returning();
  return row!;
}

export async function updateGoogleConnectionStatus(
  tx: Tx,
  userId: string,
  patch: Partial<{
    accessTokenEncrypted: string;
    expiresAt: Date | null;
    status: "connected" | "needs_reconnect";
  }>,
) {
  await tx
    .update(googleConnections)
    .set(patch)
    .where(eq(googleConnections.userId, userId));
}

export async function deleteGoogleConnection(tx: Tx, userId: string) {
  await tx.delete(googleConnections).where(eq(googleConnections.userId, userId));
}
