import "server-only";
import { createCrudService } from "@/server/core/crud-service";
import * as schemas from "./schemas";
import * as repository from "./repository";
import { validateScheduleItem } from "./rules";

export const scheduleItemsService = createCrudService({
  repository: repository.scheduleItemsRepository,
  createSchema: schemas.scheduleItemsCreate,
  patchSchema: schemas.scheduleItemsPatch,
  querySchema: schemas.scheduleItemsQuery,
  validate: validateScheduleItem,
});
