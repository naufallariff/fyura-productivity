import { z } from "zod";
import { uuid, title, instant, listQuery, nonemptyPatch } from "@/server/core/validation";

export const timeBlocksCreate = z
  .object({ categoryId: uuid, activity: title(500), startedAt: instant, endedAt: instant })
  .strict();
export const timeBlocksPatch = nonemptyPatch(timeBlocksCreate);
export const timeBlocksQuery = listQuery
  .extend({ categoryId: uuid.optional(), from: instant.optional(), until: instant.optional() })
  .strict()
  .refine((q) => !q.from || !q.until || q.until > q.from, "Invalid range");
