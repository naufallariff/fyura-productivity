import { WIDGET_CHARTS, WIDGET_KEYS, WIDGET_METRICS } from "@/shared/dashboard/model";
import { z } from "zod";
import { position, listQuery, nonemptyPatch } from "@/server/core/validation";

export const widgetsCreate = z
  .object({
    widgetKey: z.enum(WIDGET_KEYS),
    gridX: z.number().int().min(0).max(11),
    gridY: position,
    width: z.number().int().min(1).max(12),
    height: z.number().int().min(1).max(100),
    config: z
      .object({
        days: z.number().int().min(1).max(366).optional(),
        months: z.number().int().min(1).max(12).optional(),
        chart: z.enum(WIDGET_CHARTS).optional(),
        metric: z.enum(WIDGET_METRICS).optional(),
        title: z.string().trim().min(1).max(80).optional(),
        rowLimit: z.number().int().min(3).max(12).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export const widgetsPatch = nonemptyPatch(widgetsCreate);
export const widgetsQuery = listQuery.extend({}).strict();
