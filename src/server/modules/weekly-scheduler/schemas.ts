import { z } from "zod";
import { plainScheduleTitle } from "@/shared/weekly-scheduler/model";
import { uuid, title, listQuery, nonemptyPatch } from "@/server/core/validation";

export const scheduleItemsCreate = z
  .object({
    weekday: z.number().int().min(1).max(7),
    title: title().transform(plainScheduleTitle).pipe(title()),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(0).max(1440),
    endDayOffset: z.number().int().min(0).max(1).optional(),
    categoryId: uuid.nullable().optional(),
  })
  .strict();
export const scheduleItemsPatch = nonemptyPatch(scheduleItemsCreate);
export const scheduleItemsQuery = listQuery
  .extend({ weekday: z.coerce.number().int().min(1).max(7).optional() })
  .strict();
