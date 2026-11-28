export interface Project {
  id: string;
  title: string;
  description: string | null;
  color: string;
  starred: boolean;
  archivedAt: string | null;
}
export interface ProjectColumn {
  id: string;
  projectId: string;
  title: string;
  position: number;
  isDone: boolean;
}
export interface ProjectTask {
  id: string;
  projectId: string;
  columnId: string;
  title: string;
  description: string | null;
  position: number;
  dueOn: string | null;
  archivedAt: string | null;
}
export interface ChecklistItem {
  id: string;
  projectId: string;
  taskId: string;
  title: string;
  position: number;
  isDone: boolean;
}
export interface ProjectLabel {
  id: string;
  projectId: string;
  name: string;
  color: string;
}
export interface BoardData {
  columns: ProjectColumn[];
  tasks: ProjectTask[];
  checklist: ChecklistItem[];
  labels: ProjectLabel[];
}
export const EMPTY_BOARD: BoardData = { columns: [], tasks: [], checklist: [], labels: [] };
export function byPosition(
  a: { position: number; id: string },
  b: { position: number; id: string },
) {
  return a.position - b.position || a.id.localeCompare(b.id);
}
export function boardMetrics(board: BoardData, today: string, weekEnd: string) {
  const doneColumns = new Set(
    board.columns.filter((column) => column.isDone).map((column) => column.id),
  );
  const tasks = board.tasks.filter((task) => !task.archivedAt);
  const unfinished = tasks.filter((task) => !doneColumns.has(task.columnId));
  const taskIds = new Set(tasks.map((task) => task.id));
  const checklist = board.checklist.filter((item) => taskIds.has(item.taskId));
  return {
    total: tasks.length,
    done: tasks.length - unfinished.length,
    dueSoon: unfinished.filter((task) => task.dueOn && task.dueOn >= today && task.dueOn <= weekEnd)
      .length,
    overdue: unfinished.filter((task) => task.dueOn && task.dueOn < today).length,
    checklistDone: checklist.filter((item) => item.isDone).length,
    checklistTotal: checklist.length,
    upcoming: unfinished
      .filter((task) => task.dueOn)
      .sort((a, b) => a.dueOn!.localeCompare(b.dueOn!) || byPosition(a, b)),
  };
}

export function cardDropTarget(tasks: ProjectTask[], movingId: string, targetId: string) {
  const moving = tasks.find((task) => task.id === movingId);
  const target = tasks.find((task) => task.id === targetId);
  if (!moving || !target || moving.id === target.id) return null;
  const siblings = tasks
    .filter((task) => task.columnId === target.columnId && !task.archivedAt)
    .sort(byPosition);
  const movingIndex = siblings.findIndex((task) => task.id === moving.id);
  const targetIndex = siblings.findIndex((task) => task.id === target.id);
  const movingDown = moving.columnId === target.columnId && movingIndex < targetIndex;
  return {
    columnId: target.columnId,
    beforeId: movingDown ? (siblings[targetIndex + 1]?.id ?? null) : target.id,
  };
}
