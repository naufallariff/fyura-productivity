import { z } from "zod";
import { position, listQuery, nonemptyPatch } from "@/server/core/validation";

export const widgetsCreate = z
  .object({
    widgetKey: z.enum(["tracked-time", "time-allocation", "project-progress", "job-pipeline"]),
    gridX: z.number().int().min(0).max(11),
    gridY: position,
    width: z.number().int().min(1).max(12),
    height: z.number().int().min(1).max(100),
    config: z
      .object({ days: z.number().int().min(1).max(366).optional() })
      .strict()
      .optional(),
  })
  .strict();
export const widgetsPatch = nonemptyPatch(widgetsCreate);
export const widgetsQuery = listQuery.extend({}).strict();
