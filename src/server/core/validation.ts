import { z } from "zod";
import { DomainError } from "./errors";

export const uuid = z.uuid();
export const title = (length = 200) => z.string().trim().min(1).max(length);
export const text = (length = 20000) => z.string().max(length).nullable().optional();
export const instant = z.iso.datetime({ offset: true }).transform((value) => new Date(value));
export const dateOnly = z.iso.date();
export const color = z.string().regex(/^#[\da-fA-F]{6}$/);
export const position = z.number().int().nonnegative().max(2147483647);
export const httpsUrl = z
  .url()
  .max(2000)
  .refine((value) => new URL(value).protocol === "https:", "HTTPS required");
export const listQuery = z
  .object({ limit: z.coerce.number().int().min(1).max(100).default(50), cursor: uuid.optional() })
  .strict();

export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new DomainError("VALIDATION_FAILED", "Invalid input");
  return result.data;
}

export function assertValid(condition: boolean, message: string): void {
  if (!condition) throw new DomainError("VALIDATION_FAILED", message);
}

export function nonemptyPatch<T extends z.ZodRawShape>(schema: z.ZodObject<T>) {
  return schema
    .partial()
    .strict()
    .refine(
      (value) => Object.values(value).some((item) => item !== undefined),
      "At least one field is required",
    );
}
