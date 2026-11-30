import { z } from "zod";
import { nonemptyPatch, title } from "@/server/core/validation";
import { appearanceFields } from "@/shared/appearance/schema";

export const profilePatch = nonemptyPatch(
  z
    .object({
      name: title(160).nullable(),
      locale: z.enum(["en", "id"]),
      timezone: z
        .string()
        .max(64)
        .refine((value) => {
          try {
            new Intl.DateTimeFormat("en", { timeZone: value });
            return true;
          } catch {
            return false;
          }
        }, "Invalid timezone"),
    })
    .strict(),
);
export const preferencesPatch = nonemptyPatch(appearanceFields);
