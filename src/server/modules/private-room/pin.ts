import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { env } from "@/server/config/env";

export const PRIVATE_UNLOCK_COOKIE = "fyura-private-unlock";
export const UNLOCK_TTL_MS = 15 * 60 * 1000;

export async function hashPin(pin: string): Promise<string> {
  return hash(pin, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPin(pin: string, encodedHash: string): Promise<boolean> {
  try {
    return await verify(encodedHash, pin);
  } catch {
    return false;
  }
}

function signPayload(payload: string): string {
  return createHmac("sha256", env.AUTH_SECRET).update(payload).digest("base64url");
}

export function createUnlockToken(userId: string, ttlMs = UNLOCK_TTL_MS): string {
  const expiresAt = Date.now() + ttlMs;
  const payload = `${userId}.${expiresAt}`;
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifyUnlockToken(token: string | undefined, userId: string): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [tokenUserId, expRaw, sig] = parts as [string, string, string];
  if (tokenUserId !== userId) return false;
  const expiresAt = Number(expRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;
  const expectedSig = signPayload(`${tokenUserId}.${expRaw}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && timingSafeEqual(a, b);
}
