import "server-only";
import { and, eq, lt, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { withUser } from "@/server/db/tx";
import { agentGrants, agentPairings, users } from "@/server/db/schema";
import { DomainError } from "@/server/core/errors";
import type { AgentGrant, AgentStore } from "./authorization";

type GrantRow = {
  id: string;
  user_id: string;
  token_hash: string;
  name: string;
  can_write: boolean;
  expires_at: Date | string;
  revoked_at: Date | string | null;
};
function decode(r: GrantRow): AgentGrant {
  return {
    id: r.id,
    userId: r.user_id,
    tokenHash: r.token_hash,
    name: r.name,
    canWrite: r.can_write,
    expiresAt: new Date(r.expires_at),
    revokedAt: r.revoked_at ? new Date(r.revoked_at) : null,
  };
}
export const agentStore: AgentStore = {
  async issue(pair) {
    await withUser(pair.userId, async (tx) => {
      await tx.select({ id: users.id }).from(users).where(eq(users.id, pair.userId)).for("update");
      await tx
        .delete(agentPairings)
        .where(and(eq(agentPairings.userId, pair.userId), lt(agentPairings.expiresAt, new Date())));
      await tx
        .delete(agentGrants)
        .where(
          and(
            eq(agentGrants.userId, pair.userId),
            lt(agentGrants.expiresAt, new Date(Date.now() - 30 * 86400_000)),
          ),
        );
      const [pending, existing] = await Promise.all([
        tx
          .select({ id: agentPairings.id })
          .from(agentPairings)
          .where(eq(agentPairings.userId, pair.userId))
          .limit(5),
        tx
          .select({ id: agentGrants.id })
          .from(agentGrants)
          .where(eq(agentGrants.userId, pair.userId))
          .limit(100),
      ]);
      if (pending.length >= 5 || existing.length >= 100)
        throw new DomainError("RATE_LIMITED", "Agent enrollment limit reached");
      await tx.insert(agentPairings).values(pair);
    });
  },
  async redeem(codeHash, challenge, callback, grant) {
    const rows = await db.execute<GrantRow>(
      sql`select * from public.fyura_redeem_agent_pairing(${codeHash},${challenge},${callback},${grant.id}::uuid,${grant.tokenHash})`,
    );
    return rows[0] ? decode(rows[0]) : undefined;
  },
  async lookup(hash) {
    const rows = await db.execute<GrantRow>(
      sql`select * from public.fyura_lookup_agent_grant(${hash})`,
    );
    return rows[0] ? decode(rows[0]) : undefined;
  },
  async list(userId) {
    return withUser(userId, (tx) =>
      tx
        .select()
        .from(agentGrants)
        .where(eq(agentGrants.userId, userId))
        .orderBy(agentGrants.createdAt)
        .limit(100),
    );
  },
  async revoke(userId, id, now) {
    await withUser(userId, (tx) =>
      tx
        .update(agentGrants)
        .set({ revokedAt: now })
        .where(and(eq(agentGrants.userId, userId), eq(agentGrants.id, id))),
    );
  },
  async revokeAll(userId, now) {
    await withUser(userId, async (tx) => {
      await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
      await tx.update(agentGrants).set({ revokedAt: now }).where(eq(agentGrants.userId, userId));
      await tx.delete(agentPairings).where(eq(agentPairings.userId, userId));
    });
  },
};

export async function getAgentAccount(userId: string) {
  return withUser(userId, async (tx) => {
    const [account] = await tx
      .select({ email: users.email, timezone: users.timezone })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!account) throw new DomainError("UNAUTHORIZED", "Agent account is unavailable");
    return account;
  });
}
