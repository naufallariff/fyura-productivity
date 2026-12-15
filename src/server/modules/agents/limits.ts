import { DomainError } from "@/server/core/errors";
const buckets = new Map<string, { window: number; count: number }>();
// Per-instance bound only; existing per-owner write limiter remains authoritative in production.
export function consumeAgentLimit(key: string, limit: number, now = Date.now()) {
  const window = Math.floor(now / 60_000);
  const value = buckets.get(key);
  if (value?.window === window) {
    if (value.count >= limit) throw new DomainError("RATE_LIMITED", "Agent request limit reached");
    value.count++;
    return;
  }
  if (buckets.size >= 1024) {
    for (const [k, v] of buckets) if (v.window !== window) buckets.delete(k);
    if (buckets.size >= 1024) throw new DomainError("RATE_LIMITED", "Agent capacity reached");
  }
  buckets.set(key, { window, count: 1 });
}
