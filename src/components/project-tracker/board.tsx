"use client";
import { useMemo } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { GripVertical, Plus, Settings2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import {
  byPosition,
  cardDropTarget,
  type BoardData,
  type ChecklistItem,
  type ProjectColumn,
  type ProjectTask,
} from "@/shared/project-tracker/model";

const EMPTY_CHECKLIST: ChecklistItem[] = [];

function TaskCard({
  task,
  checklist,
  done,
  disabled,
  today,
  onOpen,
}: {
  task: ProjectTask;
  checklist: ChecklistItem[];
  done: boolean;
  disabled: boolean;
  today: string;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: `task:${task.id}`,
    disabled,
  });
  const doneCount = checklist.reduce((sum, item) => sum + (item.isDone ? 1 : 0), 0);
  return (
    <article
      ref={setNodeRef}
      className={`project-card ${isDragging ? "is-dragging" : ""}`}
      style={{
        transform: transform ? `translate3d(${transform.x}px,${transform.y}px,0)` : undefined,
        transition,
      }}
      onPointerDown={(event) => listeners?.onPointerDown?.(event)}
    >
      <div className="project-card-top">
        <span className="eyebrow">{done ? "Done" : "Task"}</span>
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="icon-button project-drag"
          {...attributes}
          aria-label={`Move ${task.title}`}
          onKeyDown={(event) => listeners?.onKeyDown?.(event)}
          disabled={disabled}
        >
          <GripVertical size={16} aria-hidden="true" />
        </button>
      </div>
      <button type="button" className="project-card-open" disabled={disabled} onClick={onOpen}>
        <strong>{task.title}</strong>
        {task.description && <span>{task.description}</span>}
      </button>
      <div className="project-card-meta">
        {task.dueOn ? (
          <span className={!done && task.dueOn < today ? "project-overdue" : ""}>
            {task.dueOn}
            {!done && task.dueOn < today ? " · Overdue" : ""}
          </span>
        ) : (
          <span>No due date</span>
        )}
        {checklist.length > 0 && (
          <span>
            {doneCount}/{checklist.length} checklist
          </span>
        )}
      </div>
    </article>
  );
}
function BoardColumn({
  column,
  tasks,
  checklistByTask,
  disabled,
  today,
  onOpen,
  onAdd,
  onEdit,
}: {
  column: ProjectColumn;
  tasks: ProjectTask[];
  checklistByTask: Map<string, ChecklistItem[]>;
  disabled: boolean;
  today: string;
  onOpen: (task: ProjectTask) => void;
  onAdd: () => void;
  onEdit: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `column:${column.id}`, disabled });
  return (
    <section
      ref={setNodeRef}
      className={`project-column panel ${isOver ? "is-over" : ""}`}
      data-tone="neutral"
      aria-label={`${column.title} column`}
    >
      <header>
        <div>
          <h3>{column.title}</h3>
          <span>
            {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
            {column.isDone ? " · Complete" : ""}
          </span>
        </div>
        <IconButton label={`Edit ${column.title} column`} onClick={onEdit} disabled={disabled}>
          <Settings2 size={17} />
        </IconButton>
      </header>
      <SortableContext
        items={tasks.map((task) => `task:${task.id}`)}
        strategy={verticalListSortingStrategy}
      >
        <div className="project-column-cards">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              checklist={checklistByTask.get(task.id) ?? EMPTY_CHECKLIST}
              done={column.isDone}
              disabled={disabled}
              today={today}
              onOpen={() => onOpen(task)}
            />
          ))}
          {tasks.length === 0 && <p className="project-drop-hint">Room for the next step.</p>}
        </div>
      </SortableContext>
      <Button variant="ghost" onClick={onAdd} disabled={disabled}>
        <Plus size={16} />
        Add task
      </Button>
    </section>
  );
}
export function ProjectBoard({
  board,
  tasks,
  disabled,
  today,
  onOpen,
  onAdd,
  onEditColumn,
  onMove,
}: {
  board: BoardData;
  tasks: ProjectTask[];
  disabled: boolean;
  today: string;
  onOpen: (task: ProjectTask) => void;
  onAdd: (columnId: string) => void;
  onEditColumn: (column: ProjectColumn) => void;
  onMove: (taskId: string, columnId: string, beforeId: string | null) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const checklistByTask = useMemo(() => {
    const map = new Map<string, ChecklistItem[]>();
    for (const item of board.checklist) {
      const list = map.get(item.taskId);
      if (list) list.push(item);
      else map.set(item.taskId, [item]);
    }
    return map;
  }, [board.checklist]);

  const sortedColumns = useMemo(() => [...board.columns].sort(byPosition), [board.columns]);

  const tasksByColumn = useMemo(() => {
    const map = new Map<string, ProjectTask[]>();
    for (const task of tasks) {
      const list = map.get(task.columnId);
      if (list) list.push(task);
      else map.set(task.columnId, [task]);
    }
    for (const list of map.values()) list.sort(byPosition);
    return map;
  }, [tasks]);

  function dropped(event: DragEndEvent) {
    if (!event.over || event.over.id === event.active.id) return;
    const taskId = String(event.active.id).replace("task:", "");
    const target = String(event.over.id);
    const destination = target.startsWith("task:")
      ? cardDropTarget(board.tasks, taskId, target.slice(5))
      : target.startsWith("column:")
        ? { columnId: target.slice(7), beforeId: null }
        : null;
    if (destination) onMove(taskId, destination.columnId, destination.beforeId);
  }
  return (
    <DndContext sensors={sensors} onDragEnd={dropped}>
      <div
        className="project-board"
        role="region"
        aria-label="Project board. Scroll horizontally for more columns."
        tabIndex={0}
      >
        {sortedColumns.map((column) => (
          <BoardColumn
            key={column.id}
            column={column}
            tasks={tasksByColumn.get(column.id) ?? []}
            checklistByTask={checklistByTask}
            disabled={disabled}
            today={today}
            onOpen={onOpen}
            onAdd={() => onAdd(column.id)}
            onEdit={() => onEditColumn(column)}
          />
        ))}
      </div>
    </DndContext>
  );
}
