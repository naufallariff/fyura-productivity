import { requestJson } from "./http";
import type {
  BoardData,
  ChecklistItem,
  Project,
  ProjectColumn,
  ProjectLabel,
  ProjectTask,
} from "@/shared/project-tracker/model";
type ProjectResource =
  "projects" | "project-columns" | "project-tasks" | "task-checklist-items" | "project-labels";
export async function listProjectResource<T>(
  resource: ProjectResource,
  signal: AbortSignal,
  filters: Record<string, string> = {},
): Promise<T[]> {
  const items: T[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ ...filters, limit: "100" });
    if (cursor) query.set("cursor", cursor);
    const page: { items: T[]; nextCursor: string | null } = await requestJson(
      `/api/v1/${resource}?${query}`,
      { signal },
    );
    items.push(...page.items);
    cursor = page.nextCursor;
    if (cursor && seen.has(cursor))
      throw new Error("The board could not be loaded. Please refresh.");
    if (cursor) seen.add(cursor);
  } while (cursor);
  return items;
}
export interface ProjectsBootstrapPayload {
  projects: Project[];
  selectedId: string;
  board: BoardData;
}

export const listProjects = (signal: AbortSignal) =>
  listProjectResource<Project>("projects", signal);
export function getProjectsBootstrap(signal?: AbortSignal): Promise<ProjectsBootstrapPayload> {
  return requestJson<ProjectsBootstrapPayload>("/api/v1/projects/bootstrap", { signal });
}
export function getProjectBoard(projectId: string, signal?: AbortSignal): Promise<BoardData> {
  return requestJson<BoardData>(`/api/v1/projects/${projectId}/board`, { signal });
}
export async function loadBoard(projectId: string, signal: AbortSignal): Promise<BoardData> {
  const filters = { projectId };
  const [columns, tasks, checklist, labels] = await Promise.all([
    listProjectResource<ProjectColumn>("project-columns", signal, filters),
    listProjectResource<ProjectTask>("project-tasks", signal, filters),
    listProjectResource<ChecklistItem>("task-checklist-items", signal, filters),
    listProjectResource<ProjectLabel>("project-labels", signal, filters),
  ]);
  return { columns, tasks, checklist, labels };
}
export function writeProjectResource<T>(
  resource: ProjectResource,
  method: "POST" | "PATCH" | "DELETE",
  input?: unknown,
  id?: string,
) {
  return requestJson<T>(`/api/v1/${resource}${id ? `/${id}` : ""}`, {
    method,
    ...(input === undefined ? {} : { body: JSON.stringify(input) }),
  });
}
