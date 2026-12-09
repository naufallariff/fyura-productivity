import "server-only";
import { z } from "zod";
import { withUser } from "@/server/db/tx";
import { parse, uuid } from "@/server/core/validation";
import { DomainError, requireRecord } from "@/server/core/errors";
import {
  projectsRepository,
  columnsRepository,
  tasksRepository,
  lockBoardTasks,
  lockBoardColumns,
} from "./repository";
import { initializeProjectSchema } from "./schemas";
import { byPosition } from "@/shared/project-tracker/model";

export const moveCardSchema = z
  .object({ taskId: uuid, columnId: uuid, beforeId: uuid.nullable() })
  .strict();
export const moveColumnSchema = z.object({ columnId: uuid, beforeId: uuid.nullable() }).strict();

export async function initializeProject(userId: string, input: unknown) {
  const { template, ...value } = parse(initializeProjectSchema, input);
  return withUser(userId, async (tx) => {
    const project = requireRecord(await projectsRepository.create(tx, userId, value));
    if (template === "standard") {
      const titles = ["Backlog", "In progress", "Review", "Done"];
      await Promise.all(
        titles.map((title, position) =>
          columnsRepository.create(tx, userId, {
            projectId: project.id,
            title,
            position,
            isDone: position === 3,
          }),
        ),
      );
    }
    return project;
  });
}

// Serialize ordering operations on the board. Each request persists its entire order or rolls back.
export async function moveCard(userId: string, projectId: unknown, input: unknown) {
  const project = parse(uuid, projectId);
  const value = parse(moveCardSchema, input);
  return withUser(userId, async (tx) => {
    const [projectRow, taskRow, columnRow, boardTasks] = await Promise.all([
      projectsRepository.find(tx, userId, project, true),
      tasksRepository.find(tx, userId, value.taskId, true),
      columnsRepository.find(tx, userId, value.columnId, true),
      lockBoardTasks(tx, userId, project, value.columnId),
    ]);
    requireRecord(projectRow);
    const task = requireRecord(taskRow);
    const column = requireRecord(columnRow);
    if (task.projectId !== project || column.projectId !== project || task.archivedAt)
      throw new DomainError("NOT_FOUND", "Active task or column not found in this project");
    const siblings = boardTasks
      .filter((row) => row.id !== task.id && !row.archivedAt)
      .sort(byPosition);
    const index =
      value.beforeId === null
        ? siblings.length
        : siblings.findIndex((row) => row.id === value.beforeId);
    if (index < 0)
      throw new DomainError("CONFLICT", "The destination changed. Refresh and try again.");
    siblings.splice(index, 0, task);
    await Promise.all(
      siblings.flatMap((row, position) =>
        row.columnId === column.id && row.position === position
          ? []
          : [tasksRepository.update(tx, userId, row.id, { columnId: column.id, position })],
      ),
    );
    return { id: task.id, columnId: column.id };
  });
}
export async function moveColumn(userId: string, projectId: unknown, input: unknown) {
  const project = parse(uuid, projectId);
  const value = parse(moveColumnSchema, input);
  return withUser(userId, async (tx) => {
    const [projectRow, boardColumns] = await Promise.all([
      projectsRepository.find(tx, userId, project, true),
      lockBoardColumns(tx, userId, project),
    ]);
    requireRecord(projectRow);
    const columns = boardColumns.sort(byPosition);
    const column = requireRecord(columns.find((row) => row.id === value.columnId));
    const siblings = columns.filter((row) => row.id !== column.id);
    const index =
      value.beforeId === null
        ? siblings.length
        : siblings.findIndex((row) => row.id === value.beforeId);
    if (index < 0)
      throw new DomainError("CONFLICT", "The destination changed. Refresh and try again.");
    siblings.splice(index, 0, column);
    await Promise.all(
      siblings.flatMap((row, position) =>
        row.position === position
          ? []
          : [columnsRepository.update(tx, userId, row.id, { position })],
      ),
    );
    return { id: column.id };
  });
}
