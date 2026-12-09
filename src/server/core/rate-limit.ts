import "server-only";
import { sql } from "drizzle-orm";
import { rateLimits } from "@/server/db/schema";
import { withUser } from "@/server/db/tx";
import { DomainError } from "./errors";

const readBuckets = new Map<string, { windowStartMs: number; count: number }>();

export function resetInMemoryRateLimits() {
  readBuckets.clear();
}

function consumeInMemoryReadLimit(userId: string, limit: number, windowStartMs: number): boolean {
  if (readBuckets.size > 1000) {
    for (const [key, entry] of readBuckets) {
      if (entry.windowStartMs !== windowStartMs) readBuckets.delete(key);
    }
  }
  const existing = readBuckets.get(userId);
  if (!existing || existing.windowStartMs !== windowStartMs) {
    readBuckets.set(userId, { windowStartMs, count: 1 });
    return true;
  }
  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

export async function consumeRateLimit(userId: string, bucket: "read" | "write") {
  const limit = bucket === "write" ? 60 : 300;
  const windowStartMs = Math.floor(Date.now() / 60000) * 60000;
  if (bucket === "read") {
    if (!consumeInMemoryReadLimit(userId, limit, windowStartMs)) {
      throw new DomainError("RATE_LIMITED", "Request limit reached");
    }
    return;
  }
  const window = new Date(windowStartMs);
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
