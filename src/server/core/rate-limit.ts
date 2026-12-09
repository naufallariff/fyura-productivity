import "server-only";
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
  if (!response.ok) throw new Error(`Upstash HTTP ${response.status}`);
  const results = (await response.json()) as { result?: number }[];
  const count = Number(results[0]?.result ?? 0);
  return count <= limit;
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
      // Fall back to in-memory limiter if external Redis is temporarily unreachable.
    }
  }

  if (!consumeInMemoryLimit(userId, bucket, limit, windowStartMs)) {
    throw new DomainError("RATE_LIMITED", "Request limit reached");
  }
}
