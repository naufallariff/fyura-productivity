import { DomainError, mapDatabaseError, type ErrorCode } from "@/server/core/errors";
import { logEvent } from "@/server/observability/logger";

const statuses: Record<ErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  SERVICE_UNAVAILABLE: 503,
  INTERNAL: 500,
};
export function json(data: unknown, status = 200) {
  return Response.json({ data }, { status, headers: { "Cache-Control": "no-store" } });
}
export function failure(error: unknown) {
  let mapped: unknown = error;
  try {
    mapDatabaseError(error);
  } catch (value) {
    mapped = value;
  }
  const expected = mapped instanceof DomainError ? mapped : null;
  const code: ErrorCode = expected?.code ?? "INTERNAL";
  if (!expected || code === "INTERNAL")
    logEvent("error", "API request failed", {
      name: mapped instanceof Error ? mapped.name : "unknown",
    });
  return Response.json(
    {
      error: {
        code,
        message: expected && code !== "INTERNAL" ? expected.message : "Request failed",
      },
    },
    {
      status: statuses[code],
      headers: {
        "Cache-Control": "no-store",
        ...(code === "RATE_LIMITED" ? { "Retry-After": "60" } : {}),
      },
    },
  );
}
