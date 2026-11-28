"use client";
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
  type ProjectColumn,
  type ProjectTask,
} from "@/shared/project-tracker/model";

function TaskCard({
  task,
  board,
  disabled,
  today,
  onOpen,
}: {
  task: ProjectTask;
  board: BoardData;
  disabled: boolean;
  today: string;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `task:${task.id}`,
    disabled,
  });
  const items = board.checklist.filter((item) => item.taskId === task.id);
  const done = board.columns.find((column) => column.id === task.columnId)?.isDone;
  return (
    <article
      ref={setNodeRef}
      className={`project-card ${isDragging ? "is-dragging" : ""}`}
      style={{
        transform: transform ? `translate3d(${transform.x}px,${transform.y}px,0)` : undefined,
        transition,
      }}
    >
      <div className="project-card-top">
        <span className="eyebrow">{done ? "Done" : "Task"}</span>
        <button
          type="button"
          className="icon-button project-drag"
          aria-label={`Move ${task.title}`}
          disabled={disabled}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={16} />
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
        {items.length > 0 && (
          <span>
            {items.filter((item) => item.isDone).length}/{items.length} checklist
          </span>
        )}
      </div>
    </article>
  );
}
function BoardColumn({
  column,
  tasks,
  board,
  disabled,
  today,
  onOpen,
  onAdd,
  onEdit,
}: {
  column: ProjectColumn;
  tasks: ProjectTask[];
  board: BoardData;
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
              board={board}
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
        {[...board.columns].sort(byPosition).map((column) => (
          <BoardColumn
            key={column.id}
            column={column}
            tasks={tasks.filter((task) => task.columnId === column.id).sort(byPosition)}
            board={board}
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
