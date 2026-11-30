import "server-only";
import { createCrudService } from "@/server/core/crud-service";
import * as schemas from "./schemas";
import * as repository from "./repository";

export const categoriesService = createCrudService({
  repository: repository.categoriesRepository,
  createSchema: schemas.categoriesCreate,
  patchSchema: schemas.categoriesPatch,
  querySchema: schemas.categoriesQuery,
});
