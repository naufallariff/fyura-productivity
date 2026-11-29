import "server-only";
import { categoriesService } from "@/server/modules/categories/service";
import { timeBlocksService } from "@/server/modules/daily-tracker/service";
import { scheduleItemsService } from "@/server/modules/weekly-scheduler/service";
import {
  projectsService,
  columnsService,
  tasksService,
  taskChecklistService,
  labelsService,
} from "@/server/modules/project-tracker/service";
import {
  applicationsService,
  eventsService,
  statusesService,
} from "@/server/modules/job-tracker/service";
import { widgetsService } from "@/server/modules/dashboard/service";
import { DomainError } from "@/server/core/errors";

interface Resource {
  list(userId: string, input: unknown): Promise<unknown>;
  get(userId: string, id: unknown): Promise<unknown>;
  create(userId: string, input: unknown): Promise<unknown>;
  update(userId: string, id: unknown, input: unknown): Promise<unknown>;
  remove(userId: string, id: unknown): Promise<unknown>;
}
const resources: Record<string, Resource> = {
  categories: categoriesService,
  "time-blocks": timeBlocksService,
  "weekly-schedule": scheduleItemsService,
  projects: projectsService,
  "project-columns": columnsService,
  "project-tasks": tasksService,
  "task-checklist-items": taskChecklistService,
  "project-labels": labelsService,
  "job-applications": applicationsService,
  "job-events": eventsService,
  "job-statuses": statusesService,
  "dashboard-widgets": widgetsService,
};
export function resource(name: string): Resource {
  if (!Object.hasOwn(resources, name))
    throw new DomainError("NOT_FOUND", "Resource is not available");
  return resources[name]!;
}
