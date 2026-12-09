export type ErrorCode =
  | "VALIDATION_FAILED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "INTERNAL";

export class DomainError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export function requireRecord<T>(record: T | undefined): T {
  if (!record) throw new DomainError("NOT_FOUND", "Record not found");
  return record;
}

export function mapDatabaseError(error: unknown): never {
  if (error instanceof DomainError) throw error;
  const outer = error as { code?: string; cause?: { code?: string } } | null;
  const code = outer?.cause?.code ?? outer?.code;
  if (code === "23505") throw new DomainError("CONFLICT", "A matching record already exists");
  if (code === "23503")
    throw new DomainError(
      "CONFLICT",
      "A related record is missing, belongs to another owner, or is still in use",
    );
  if (code === "23514" || code === "23502" || code === "22P02")
    throw new DomainError("VALIDATION_FAILED", "Record violates a data constraint");
  if (code === "40001" || code === "40P01")
    throw new DomainError("CONFLICT", "Concurrent change; retry the request");
  throw error;
}
