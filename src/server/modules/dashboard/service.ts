import "server-only";
import { isWidgetChartAllowed, isWidgetMetricAllowed } from "@/shared/dashboard/model";
import { createCrudService } from "@/server/core/crud-service";
import * as schemas from "./schemas";
import * as repository from "./repository";
import { assertValid } from "@/server/core/validation";

export const widgetsService = createCrudService({
  repository: repository.widgetsRepository,
  createSchema: schemas.widgetsCreate,
  patchSchema: schemas.widgetsPatch,
  querySchema: schemas.widgetsQuery,
  validate: (row) => {
    assertValid(row.gridX + row.width <= 12, "Widget exceeds grid width");
    if (row.config?.metric)
      assertValid(
        isWidgetMetricAllowed(row.widgetKey, row.config.metric),
        "Measure does not fit this report",
      );
    if (row.config?.chart)
      assertValid(
        isWidgetChartAllowed(row.widgetKey, row.config.chart, row.config.metric),
        "Chart type does not fit this report",
      );
  },
});
