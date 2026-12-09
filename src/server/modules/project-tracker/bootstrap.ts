import "server-only";
import { and, eq } from "drizzle-orm";
import { withUser, type Tx } from "@/server/db/tx";
import {
  projectColumns,
  projectLabels,
  projects,
  projectTaskChecklistItems,
  projectTasks,
} from "@/server/db/schema";
import type { BoardData, Project } from "@/shared/project-tracker/model";
import { EMPTY_BOARD } from "@/shared/project-tracker/model";
import { serializeList } from "../serialize";

export interface ProjectsBootstrapData {
  projects: Project[];
  selectedId: string;
  board: BoardData;
}

async function readBoard(tx: Tx, userId: string, projectId: string): Promise<BoardData> {
  const [columns, tasks, checklist, labels] = await Promise.all([
    tx
      .select()
      .from(projectColumns)
      .where(and(eq(projectColumns.userId, userId), eq(projectColumns.projectId, projectId)))
      .orderBy(projectColumns.id),
    tx
      .select()
      .from(projectTasks)
      .where(and(eq(projectTasks.userId, userId), eq(projectTasks.projectId, projectId)))
      .orderBy(projectTasks.id),
    tx
      .select()
      .from(projectTaskChecklistItems)
      .where(
        and(
          eq(projectTaskChecklistItems.userId, userId),
          eq(projectTaskChecklistItems.projectId, projectId),
        ),
      )
      .orderBy(projectTaskChecklistItems.id),
    tx
      .select()
      .from(projectLabels)
      .where(and(eq(projectLabels.userId, userId), eq(projectLabels.projectId, projectId)))
      .orderBy(projectLabels.id),
  ]);
  return {
    columns: serializeList(columns),
    tasks: serializeList(tasks),
    checklist: serializeList(checklist),
    labels: serializeList(labels),
  };
}

export async function getProjectBoardBootstrap(userId: string, projectId: string): Promise<BoardData> {
  return withUser(userId, (tx) => readBoard(tx, userId, projectId));
}

export async function getProjectsBootstrap(userId: string): Promise<ProjectsBootstrapData> {
  return withUser(userId, async (tx) => {
    const rawProjects = await tx
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(projects.id);
    const sorted = serializeList(rawProjects).sort(
      (a, b) => Number(b.starred) - Number(a.starred) || a.title.localeCompare(b.title),
    );
    const selectedId = sorted.find((row) => !row.archivedAt)?.id ?? sorted[0]?.id ?? "";
    const board = selectedId ? await readBoard(tx, userId, selectedId) : EMPTY_BOARD;
    return { projects: sorted, selectedId, board };
  });
}
