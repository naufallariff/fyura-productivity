import "server-only";
import { sql } from "drizzle-orm";
import { withUser } from "@/server/db/tx";
import { DomainError } from "./errors";

const buckets = new Map<string, { windowStartMs: number; count: number }>();

export function resetInMemoryRateLimits() {
  buckets.clear();
}

function consumeInMemoryLimit(
  userId: string,
  bucket: "read" | "write",
  limit: number,
  windowStartMs: number,
): boolean {
  if (buckets.size > 2000) {
    for (const [key, entry] of buckets) {
      if (entry.windowStartMs !== windowStartMs) buckets.delete(key);
    }
  }
  const key = `${userId}:${bucket}`;
  const existing = buckets.get(key);
  if (!existing || existing.windowStartMs !== windowStartMs) {
    buckets.set(key, { windowStartMs, count: 1 });
    return true;
  }
  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

async function consumeUpstashLimit(
  url: string,
  token: string,
  userId: string,
  bucket: "read" | "write",
  limit: number,
  windowStartMs: number,
): Promise<boolean> {
  const key = `rl:${userId}:${bucket}:${windowStartMs}`;
  const response = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, 65, "NX"],
    ]),
    signal: AbortSignal.timeout(1500),
  });
  if (!response.ok) {
    throw new DomainError("SERVICE_UNAVAILABLE", "Rate limiter unavailable");
  }
  const results = (await response.json()) as { result?: unknown; error?: unknown }[];
  const rawCount = results[0]?.result;
  if (results[0]?.error !== undefined || typeof rawCount !== "number") {
    throw new DomainError("SERVICE_UNAVAILABLE", "Rate limiter unavailable");
  }
  return rawCount <= limit;
}

async function consumeDatabaseWriteLimit(
  userId: string,
  bucket: "write",
  limit: number,
  windowStartMs: number,
): Promise<boolean> {
  const windowIso = new Date(windowStartMs).toISOString();
  return withUser(userId, async (tx) => {
    const rows = await tx.execute<{ count: number }>(sql`
      insert into public.rate_limits (user_id, bucket, window_start, count)
      values (${userId}, ${bucket}, ${windowIso}::timestamptz, 1)
      on conflict (user_id, bucket) do update
        set window_start = excluded.window_start,
            count = case
              when public.rate_limits.window_start = excluded.window_start
                then public.rate_limits.count + 1
              else 1
            end
      where public.rate_limits.window_start <> excluded.window_start
         or public.rate_limits.count < ${limit}
      returning count
    `);
    return rows.length > 0;
  });
}

export async function consumeRateLimit(userId: string, bucket: "read" | "write") {
  const limit = bucket === "write" ? 60 : 300;
  const windowStartMs = Math.floor(Date.now() / 60000) * 60000;
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    try {
      const allowed = await consumeUpstashLimit(
        upstashUrl,
        upstashToken,
        userId,
        bucket,
        limit,
        windowStartMs,
      );
      if (!allowed) throw new DomainError("RATE_LIMITED", "Request limit reached");
      return;
    } catch (error) {
      if (error instanceof DomainError) throw error;
      throw new DomainError("SERVICE_UNAVAILABLE", "Rate limiter unavailable");
    }
  }

  if (process.env.NODE_ENV === "production" && bucket === "write") {
    const allowed = await consumeDatabaseWriteLimit(userId, bucket, limit, windowStartMs);
    if (!allowed) throw new DomainError("RATE_LIMITED", "Request limit reached");
    return;
  }

  if (!consumeInMemoryLimit(userId, bucket, limit, windowStartMs)) {
    throw new DomainError("RATE_LIMITED", "Request limit reached");
  }
}
