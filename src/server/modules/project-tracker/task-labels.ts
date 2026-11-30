import "server-only";
import { withUser } from "@/server/db/tx";
import { DomainError, requireRecord } from "@/server/core/errors";
import { parse, uuid } from "@/server/core/validation";
import {
  tasksRepository,
  labelsRepository,
  findTaskLabels,
  insertTaskLabel,
  deleteTaskLabel,
} from "./repository";

export async function listTaskLabels(userId: string, taskId: unknown) {
  const task = parse(uuid, taskId);
  return withUser(userId, async (tx) => {
    requireRecord(await tasksRepository.find(tx, userId, task));
    return findTaskLabels(tx, userId, task);
  });
}
export async function assignTaskLabel(userId: string, taskId: unknown, labelId: unknown) {
  const task = parse(uuid, taskId);
  const label = parse(uuid, labelId);
  return withUser(userId, async (tx) => {
    const row = requireRecord(await tasksRepository.find(tx, userId, task, true));
    const tag = requireRecord(await labelsRepository.find(tx, userId, label));
    if (row.projectId !== tag.projectId)
      throw new DomainError("NOT_FOUND", "Label not found in this project");
    await insertTaskLabel(tx, {
      userId,
      projectId: row.projectId,
      taskId: row.id,
      labelId: tag.id,
    });
    return { taskId: task, labelId: label };
  });
}
export async function removeTaskLabel(userId: string, taskId: unknown, labelId: unknown) {
  const task = parse(uuid, taskId);
  const label = parse(uuid, labelId);
  return withUser(userId, async (tx) => {
    requireRecord(await deleteTaskLabel(tx, userId, task, label));
    return { taskId: task, labelId: label };
  });
}
