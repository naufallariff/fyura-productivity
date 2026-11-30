import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  withUser: vi.fn(),
  projectFind: vi.fn(),
  projectCreate: vi.fn(),
  columnFind: vi.fn(),
  columnCreate: vi.fn(),
  columnUpdate: vi.fn(),
  taskFind: vi.fn(),
  taskUpdate: vi.fn(),
  lockTasks: vi.fn(),
  lockColumns: vi.fn(),
}));
vi.mock("@/server/db/tx", () => ({ withUser: mocks.withUser }));
vi.mock("@/server/modules/project-tracker/repository", () => ({
  projectsRepository: { find: mocks.projectFind, create: mocks.projectCreate },
  columnsRepository: {
    find: mocks.columnFind,
    create: mocks.columnCreate,
    update: mocks.columnUpdate,
  },
  tasksRepository: { find: mocks.taskFind, update: mocks.taskUpdate },
  lockBoardTasks: mocks.lockTasks,
  lockBoardColumns: mocks.lockColumns,
}));
import {
  initializeProject,
  moveCard,
  moveColumn,
} from "@/server/modules/project-tracker/board-operations";
const project = "11111111-1111-4111-8111-111111111111";
const column = "22222222-2222-4222-8222-222222222222";
const task = "33333333-3333-4333-8333-333333333333";
const sibling = "44444444-4444-4444-8444-444444444444";
const tx = {};
beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.withUser.mockImplementation((_owner, fn) => fn(tx));
  mocks.projectFind.mockResolvedValue({ id: project });
  mocks.projectCreate.mockResolvedValue({ id: project });
  mocks.columnFind.mockResolvedValue({ id: column, projectId: project });
  mocks.taskFind.mockResolvedValue({
    id: task,
    projectId: project,
    columnId: column,
    archivedAt: null,
    position: 2,
  });
  mocks.lockTasks.mockResolvedValue([{ id: sibling, position: 0, archivedAt: null }]);
});
it("creates only the explicitly chosen standard columns in the same owner transaction", async () => {
  await initializeProject("owner", { title: "New board", template: "standard" });
  expect(mocks.withUser).toHaveBeenCalledTimes(1);
  expect(mocks.columnCreate.mock.calls.map((call) => call[2])).toEqual(
    ["Backlog", "In progress", "Review", "Done"].map((title, position) => ({
      projectId: project,
      title,
      position,
      isDone: position === 3,
    })),
  );
  expect(mocks.columnCreate.mock.calls.every((call) => call[0] === tx && call[1] === "owner")).toBe(
    true,
  );
});
it("creates an empty board without hidden columns", async () => {
  await initializeProject("owner", { title: "Blank", template: "empty" });
  expect(mocks.columnCreate).not.toHaveBeenCalled();
});
it("propagates template failure through the transaction boundary instead of returning a partial board", async () => {
  mocks.columnCreate.mockRejectedValueOnce(new Error("write failed"));
  await expect(
    initializeProject("owner", { title: "Board", template: "standard" }),
  ).rejects.toThrow("write failed");
});
it("rejects untrusted fields before opening a transaction", async () => {
  await expect(
    initializeProject("owner", { title: "Board", template: "standard", userId: project }),
  ).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
  expect(mocks.withUser).not.toHaveBeenCalled();
});
it("moves before a sibling and rewrites destination positions in one transaction", async () => {
  await moveCard("owner", project, { taskId: task, columnId: column, beforeId: sibling });
  expect(mocks.projectFind).toHaveBeenCalledWith(tx, "owner", project, true);
  expect(mocks.taskUpdate.mock.calls.map((call) => [call[2], call[3]])).toEqual([
    [task, { columnId: column, position: 0 }],
    [sibling, { columnId: column, position: 1 }],
  ]);
});
it("rejects tasks from another board even when its UUID is valid", async () => {
  mocks.taskFind.mockResolvedValue({ id: task, projectId: sibling, archivedAt: null });
  await expect(
    moveCard("owner", project, { taskId: task, columnId: column, beforeId: null }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(mocks.taskUpdate).not.toHaveBeenCalled();
});
it("rejects foreign destination columns and stale destination tasks without writes", async () => {
  mocks.columnFind.mockResolvedValueOnce({ id: column, projectId: sibling });
  await expect(
    moveCard("owner", project, { taskId: task, columnId: column, beforeId: null }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(
    moveCard("owner", project, { taskId: task, columnId: column, beforeId: project }),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  expect(mocks.taskUpdate).not.toHaveBeenCalled();
});
it("excludes archived siblings and rejects moving an archived task", async () => {
  mocks.taskFind.mockResolvedValueOnce({ id: task, projectId: project, archivedAt: new Date() });
  await expect(
    moveCard("owner", project, { taskId: task, columnId: column, beforeId: null }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  mocks.lockTasks.mockResolvedValue([{ id: sibling, position: 0, archivedAt: new Date() }]);
  await moveCard("owner", project, { taskId: task, columnId: column, beforeId: null });
  expect(mocks.taskUpdate).toHaveBeenCalledTimes(1);
});
it("reorders columns without changing completion semantics", async () => {
  mocks.lockColumns.mockResolvedValue([
    { id: column, position: 1, isDone: true },
    { id: sibling, position: 0, isDone: false },
  ]);
  await moveColumn("owner", project, { columnId: column, beforeId: sibling });
  expect(mocks.columnUpdate.mock.calls.map((call) => [call[2], call[3]])).toEqual([
    [column, { position: 0 }],
    [sibling, { position: 1 }],
  ]);
});
