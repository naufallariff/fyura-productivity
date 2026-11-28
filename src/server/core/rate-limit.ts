import "server-only";
import { sql } from "drizzle-orm";
import { rateLimits } from "@/server/db/schema";
import { withUser } from "@/server/db/tx";
import { DomainError } from "./errors";

export async function consumeRateLimit(userId: string, bucket: "read" | "write") {
  const limit = bucket === "write" ? 60 : 300;
  const window = new Date(Math.floor(Date.now() / 60000) * 60000);
  const allowed = await withUser(userId, async (tx) => {
    const [row] = await tx
      .insert(rateLimits)
      .values({ userId, bucket, windowStart: window, count: 1 })
      .onConflictDoUpdate({
        target: [rateLimits.userId, rateLimits.bucket],
        set: {
          windowStart: window,
          count: sql`case when ${rateLimits.windowStart} = ${window.toISOString()} then ${rateLimits.count} + 1 else 1 end`,
        },
        setWhere: sql`${rateLimits.windowStart} <> ${window.toISOString()} or ${rateLimits.count} < ${limit}`,
      })
      .returning({ count: rateLimits.count });
    return Boolean(row);
  });
  if (!allowed) throw new DomainError("RATE_LIMITED", "Request limit reached");
}
