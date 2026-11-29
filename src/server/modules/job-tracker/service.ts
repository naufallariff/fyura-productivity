import "server-only";
import { createCrudService } from "@/server/core/crud-service";
import * as schemas from "./schemas";
import * as repository from "./repository";
import { insertApplicationEvent } from "./repository";

export const applicationsService = createCrudService({
  repository: repository.applicationsRepository,
  createSchema: schemas.applicationsCreate,
  patchSchema: schemas.applicationsPatch,
  querySchema: schemas.applicationsQuery,
  afterCreate: async (tx, userId, row) => {
    await insertApplicationEvent(tx, {
      userId,
      applicationId: row.id,
      kind: "NOTE",
      occurredAt: new Date(),
      notes: "Application record created",
    });
  },
  afterUpdate: async (tx, userId, before, after) => {
    if (before.status !== after.status)
      await insertApplicationEvent(tx, {
        userId,
        applicationId: after.id,
        kind: "STATUS_CHANGED",
        occurredAt: new Date(),
        fromStatus: before.status,
        toStatus: after.status,
      });
  },
});

export const eventsService = createCrudService({
  repository: repository.eventsRepository,
  createSchema: schemas.eventsCreate,
  patchSchema: schemas.eventsPatch,
  querySchema: schemas.eventsQuery,
});

export const statusesService = createCrudService({
  repository: repository.statusesRepository,
  createSchema: schemas.statusCreate,
  patchSchema: schemas.statusPatch,
  querySchema: schemas.statusQuery,
  afterUpdate: async (tx, userId, before, after) => {
    if (before.name !== after.name)
      await repository.renameCurrentStatus(tx, userId, before.name, after.name);
  },
});
