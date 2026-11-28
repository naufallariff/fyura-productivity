import { z } from "zod";
import {
  uuid,
  title,
  text,
  instant,
  dateOnly,
  color,
  position,
  listQuery,
  nonemptyPatch,
} from "@/server/core/validation";

export const projectsCreate = z
  .object({
    title: title(120),
    description: text(),
    color: color.optional(),
    starred: z.boolean().optional(),
    archivedAt: instant.nullable().optional(),
  })
  .strict();
export const projectsPatch = nonemptyPatch(projectsCreate);
// Existing POST /projects remains empty-board CRUD; the explicit initialization endpoint adds a template.
export const initializeProjectSchema = projectsCreate
  .extend({ template: z.enum(["standard", "empty"]) })
  .strict();
export const projectsQuery = listQuery.extend({}).strict();

export const columnsCreate = z
  .object({ projectId: uuid, title: title(80), position: position, isDone: z.boolean().optional() })
  .strict();
export const columnsPatch = nonemptyPatch(columnsCreate.omit({ projectId: true }));
export const columnsQuery = listQuery.extend({ projectId: uuid.optional() }).strict();

export const tasksCreate = z
  .object({
    projectId: uuid,
    columnId: uuid,
    title: title(),
    description: text(),
    position: position,
    dueOn: dateOnly.nullable().optional(),
    archivedAt: instant.nullable().optional(),
  })
  .strict();
export const tasksPatch = nonemptyPatch(tasksCreate.omit({ projectId: true }));
export const tasksQuery = listQuery
  .extend({ projectId: uuid.optional(), columnId: uuid.optional() })
  .strict();

export const taskChecklistCreate = z
  .object({
    projectId: uuid,
    taskId: uuid,
    title: title(),
    position: position,
    isDone: z.boolean().optional(),
  })
  .strict();
export const taskChecklistPatch = nonemptyPatch(
  taskChecklistCreate.omit({ projectId: true, taskId: true }),
);
export const taskChecklistQuery = listQuery
  .extend({ taskId: uuid.optional(), projectId: uuid.optional() })
  .strict();

export const labelsCreate = z.object({ projectId: uuid, name: title(40), color: color }).strict();
export const labelsPatch = nonemptyPatch(labelsCreate.omit({ projectId: true }));
export const labelsQuery = listQuery.extend({ projectId: uuid.optional() }).strict();
