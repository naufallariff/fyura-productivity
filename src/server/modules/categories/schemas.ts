import { z } from "zod";
import {
  title,
  instant,
  color,
  position,
  listQuery,
  nonemptyPatch,
} from "@/server/core/validation";

export const categoriesCreate = z
  .object({
    name: title(80),
    color: color.optional(),
    position: position.optional(),
    isFocus: z.boolean().optional(),
    archivedAt: instant.nullable().optional(),
  })
  .strict();
export const categoriesPatch = nonemptyPatch(categoriesCreate);
export const categoriesQuery = listQuery.extend({}).strict();
