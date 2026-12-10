import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { env } from "@/server/config/env";

function deriveKey(purpose: string): Buffer {
  return createHash("sha256").update(`${env.AUTH_SECRET}:${purpose}`).digest();
}

export function encryptToken(plaintext: string): string {
  const key = deriveKey("google-oauth-token");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptToken(payload: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) throw new Error("Invalid encrypted token format");
  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64!, "base64url");
  const tag = Buffer.from(tagB64!, "base64url");
  const data = Buffer.from(dataB64!, "base64url");
  const key = deriveKey("google-oauth-token");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

const STATE_TTL_MS = 10 * 60 * 1000;

export function createGoogleOAuthState(userId: string, returnTo: string): string {
  const safeReturn = returnTo.startsWith("/") ? returnTo : "/finance";
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      ret: safeReturn,
      exp: Date.now() + STATE_TTL_MS,
      nonce: randomBytes(8).toString("hex"),
    }),
    "utf8",
  ).toString("base64url");
  const sig = createHmac("sha256", deriveKey("google-oauth-state"))
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyGoogleOAuthState(
  token: string,
  expectedUserId: string,
): { returnTo: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = createHmac("sha256", deriveKey("google-oauth-state"))
    .update(payload)
    .digest();
  const providedSig = Buffer.from(sig, "base64url");
  if (expectedSig.length !== providedSig.length || !timingSafeEqual(expectedSig, providedSig)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      uid?: string;
      ret?: string;
      exp?: number;
    };
    if (
      parsed.uid !== expectedUserId ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    const returnTo =
      typeof parsed.ret === "string" && parsed.ret.startsWith("/") ? parsed.ret : "/finance";
    return { returnTo };
  } catch {
    return null;
  }
}
