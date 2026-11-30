import "server-only";
import { createCrudService } from "@/server/core/crud-service";
import * as schemas from "./schemas";
import * as repository from "./repository";

export const projectsService = createCrudService({
  repository: repository.projectsRepository,
  createSchema: schemas.projectsCreate,
  patchSchema: schemas.projectsPatch,
  querySchema: schemas.projectsQuery,
});

export const columnsService = createCrudService({
  repository: repository.columnsRepository,
  createSchema: schemas.columnsCreate,
  patchSchema: schemas.columnsPatch,
  querySchema: schemas.columnsQuery,
});

export const tasksService = createCrudService({
  repository: repository.tasksRepository,
  createSchema: schemas.tasksCreate,
  patchSchema: schemas.tasksPatch,
  querySchema: schemas.tasksQuery,
});

export const taskChecklistService = createCrudService({
  repository: repository.taskChecklistRepository,
  createSchema: schemas.taskChecklistCreate,
  patchSchema: schemas.taskChecklistPatch,
  querySchema: schemas.taskChecklistQuery,
});

export const labelsService = createCrudService({
  repository: repository.labelsRepository,
  createSchema: schemas.labelsCreate,
  patchSchema: schemas.labelsPatch,
  querySchema: schemas.labelsQuery,
});
