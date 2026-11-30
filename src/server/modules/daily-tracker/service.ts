import "server-only";
import { createCrudService } from "@/server/core/crud-service";
import * as schemas from "./schemas";
import * as repository from "./repository";
import { validateTimeBlock } from "./rules";

export const timeBlocksService = createCrudService({
  repository: repository.timeBlocksRepository,
  createSchema: schemas.timeBlocksCreate,
  patchSchema: schemas.timeBlocksPatch,
  querySchema: schemas.timeBlocksQuery,
  validate: validateTimeBlock,
});
