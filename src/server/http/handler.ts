import "server-only";
import { auth } from "@/server/auth/auth";
import { isAllowedEmail } from "@/server/auth/allowlist";
import { env } from "@/server/config/env";
import { DomainError } from "@/server/core/errors";
import { uuid } from "@/server/core/validation";
import { consumeRateLimit } from "@/server/core/rate-limit";
import { failure } from "./response";

export async function handle(request: Request, task: (userId: string) => Promise<Response>) {
  try {
    const session = await auth();
    if (
      !session?.user?.id ||
      !session.user.email ||
      !isAllowedEmail(session.user.email, env.ALLOWED_EMAILS)
    )
      throw new DomainError("UNAUTHORIZED", "Sign in required");
    const identity = uuid.safeParse(session.user.id);
    if (!identity.success) throw new DomainError("UNAUTHORIZED", "Invalid session identity");
    const userId = identity.data;
    const writes = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    if (writes && request.headers.get("origin") !== new URL(env.APP_URL).origin)
      throw new DomainError("FORBIDDEN", "Origin is not allowed");
    await consumeRateLimit(userId, writes ? "write" : "read");
    return await task(userId);
  } catch (error) {
    return failure(error);
  }
}

export async function readBody(request: Request): Promise<unknown> {
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
  )
    throw new DomainError("VALIDATION_FAILED", "JSON body required");
  const max = 65536;
  if (Number(request.headers.get("content-length")) > max)
    throw new DomainError("VALIDATION_FAILED", "Body too large");
  if (!request.body) throw new DomainError("VALIDATION_FAILED", "JSON body required");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > max) {
        await reader.cancel();
        throw new DomainError("VALIDATION_FAILED", "Body too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new DomainError("VALIDATION_FAILED", "Malformed JSON");
  }
}

export function queryInput(request: Request) {
  const params = new URL(request.url).searchParams;
  const entries: Record<string, string> = {};
  for (const [key, value] of params) {
    if (Object.hasOwn(entries, key))
      throw new DomainError("VALIDATION_FAILED", "Duplicate query parameter");
    entries[key] = value;
  }
  return entries;
}
