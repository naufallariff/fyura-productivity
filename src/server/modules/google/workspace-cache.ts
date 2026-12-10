import "server-only";
import { eq } from "drizzle-orm";
import { googleWorkspaceCache } from "@/server/db/schema";
import { withUser } from "@/server/db/tx";

export async function getWorkspaceCache(userId: string) {
  return withUser(userId, async (tx) => {
    const [row] = await tx
      .select()
      .from(googleWorkspaceCache)
      .where(eq(googleWorkspaceCache.userId, userId))
      .limit(1);
    return row;
  });
}

export async function upsertWorkspaceCache(
  userId: string,
  patch: Partial<{
    gmailSnapshot: Record<string, unknown> | null;
    calendarSnapshot: Record<string, unknown> | null;
    gmailSyncedAt: Date | null;
    calendarSyncedAt: Date | null;
  }>,
) {
  return withUser(userId, async (tx) => {
    const [row] = await tx
      .insert(googleWorkspaceCache)
      .values({
        userId,
        ...patch,
      })
      .onConflictDoUpdate({
        target: googleWorkspaceCache.userId,
        set: patch,
      })
      .returning();
    return row!;
  });
}
