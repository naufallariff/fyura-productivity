import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./client";
import { DomainError, mapDatabaseError } from "@/server/core/errors";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Runs `fn` inside a transaction that carries the user identity.
 * The RLS policies read `app.user_id`. The `true` flag scopes the
 * setting to the current transaction only.
 */
export async function withUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (!UUID.test(userId)) {
    throw new DomainError("UNAUTHORIZED", "Invalid user identity");
  }
  try {
    return await db.transaction(async (tx) => {
      const [role] = await tx.execute<{ allowed: boolean }>(
        sql`select current_user = 'app_runtime' and not rolsuper and not rolbypassrls as allowed from pg_roles where rolname = current_user`,
      );
      if (!role?.allowed)
        throw new DomainError("INTERNAL", "Runtime database role is not restricted");
      await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
      return fn(tx);
    });
  } catch (error) {
    return mapDatabaseError(error);
  }
}
