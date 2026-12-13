import "server-only";
import { z } from "zod";
import { dateOnly, instant, nonemptyPatch } from "@/server/core/validation";
import { MAX_OCCURRENCE_COUNT, STATE_TAGS } from "@/shared/private-room/model";

const allowedTags = new Set<string>(STATE_TAGS.map((t) => t.id));
const pinFormat = z
  .string()
  .trim()
  .min(4, "PIN must be at least 4 characters")
  .max(12, "PIN must be at most 12 characters")
  .regex(/^[a-zA-Z0-9]+$/, "PIN must contain only letters or numbers");

export const unlockSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("setup"), pin: pinFormat }).strict(),
  z.object({ mode: z.literal("unlock"), pin: pinFormat }).strict(),
  z.object({ mode: z.literal("change"), currentPin: pinFormat, newPin: pinFormat }).strict(),
  z.object({ mode: z.literal("lock") }).strict(),
]);

export const settingsPatchSchema = nonemptyPatch(
  z.object({
    blurMode: z.boolean(),
    targetReleaseDays: z.number().int().min(30).max(365),
    targetFullDays: z.number().int().min(60).max(1095),
    startedOn: dateOnly,
  }),
);

export const entryCreateSchema = z
  .object({
    loggedOn: dateOnly,
    entryKind: z.enum(["clean_day", "urge_resisted", "lapse"]),
    intensity: z.number().int().min(1).max(10).nullable().optional(),
    occurrenceCount: z.number().int().min(1).max(MAX_OCCURRENCE_COUNT).optional(),
    happenedMinute: z.number().int().min(0).max(1439).nullable().optional(),
    stateTags: z
      .array(z.string().refine((tag) => allowedTags.has(tag), "Unsupported state tag"))
      .max(8)
      .optional(),
    cueTrigger: z.string().trim().max(300).nullable().optional(),
    strategy: z.string().trim().max(500).nullable().optional(),
    notes: z.string().trim().max(10000).nullable().optional(),
    occurredAt: instant.optional(),
  })
  .strict();

export const entryPatchSchema = nonemptyPatch(entryCreateSchema);
