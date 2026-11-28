import "server-only";
import { createCrudService } from "@/server/core/crud-service";
import * as schemas from "./schemas";
import * as repository from "./repository";
import { assertValid } from "@/server/core/validation";

export const widgetsService = createCrudService({
  repository: repository.widgetsRepository,
  createSchema: schemas.widgetsCreate,
  patchSchema: schemas.widgetsPatch,
  querySchema: schemas.widgetsQuery,
  validate: (row) => assertValid(row.gridX + row.width <= 12, "Widget exceeds grid width"),
});
