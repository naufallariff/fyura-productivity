import { expect, it } from "vitest";
import {
  boardMetrics,
  byPosition,
  cardDropTarget,
  type BoardData,
  type ProjectTask,
} from "@/shared/project-tracker/model";
const task = (
  id: string,
  columnId: string,
  dueOn: string | null,
  archivedAt: string | null = null,
): ProjectTask => ({
  id,
  projectId: "p",
  title: id,
  columnId,
  dueOn,
  archivedAt,
  description: null,
  position: 0,
});
it("excludes archived and completed work from due metrics, with inclusive account-local date bounds", () => {
  const board: BoardData = {
    columns: [
      { id: "active", projectId: "p", title: "Review", position: 0, isDone: false },
      { id: "done", projectId: "p", title: "Renamed finish", position: 1, isDone: true },
    ],
    tasks: [
      task("late", "active", "2026-11-27"),
      task("today", "active", "2026-11-28"),
      task("end", "active", "2026-12-04"),
      task("beyond", "active", "2026-12-05"),
      task("done", "done", "2026-11-20"),
      task("archive", "active", "2026-11-20", "2026-11-25"),
    ],
    checklist: [
      { id: "c1", projectId: "p", taskId: "today", title: "checked", position: 0, isDone: true },
      { id: "c2", projectId: "p", taskId: "archive", title: "archived", position: 0, isDone: true },
    ],
    labels: [],
  };
  expect(boardMetrics(board, "2026-11-28", "2026-12-04")).toMatchObject({
    total: 5,
    done: 1,
    dueSoon: 2,
    overdue: 1,
    checklistDone: 1,
    checklistTotal: 1,
  });
  expect(boardMetrics(board, "2026-11-28", "2026-12-04").upcoming.map((row) => row.id)).toEqual([
    "late",
    "today",
    "end",
    "beyond",
  ]);
});
it("keeps ties deterministic and supports empty boards without a made-up completion score", () => {
  expect(
    [
      { id: "b", position: 1 },
      { id: "a", position: 1 },
    ]
      .sort(byPosition)
      .map((row) => row.id),
  ).toEqual(["a", "b"]);
  expect(
    boardMetrics({ columns: [], tasks: [], checklist: [], labels: [] }, "2026-11-28", "2026-12-04"),
  ).toMatchObject({ total: 0, done: 0, overdue: 0, checklistTotal: 0 });
});

it("moves down past the hovered sibling and moves upward before it", () => {
  const tasks = [
    task("a", "active", null),
    task("b", "active", null),
    task("c", "active", null),
  ].map((row, position) => ({ ...row, position }));
  expect(cardDropTarget(tasks, "a", "b")).toEqual({ columnId: "active", beforeId: "c" });
  expect(cardDropTarget(tasks, "a", "c")).toEqual({ columnId: "active", beforeId: null });
  expect(cardDropTarget(tasks, "c", "a")).toEqual({ columnId: "active", beforeId: "a" });
  expect(cardDropTarget([...tasks, task("other", "next", null)], "a", "other")).toEqual({
    columnId: "next",
    beforeId: "other",
  });
});
