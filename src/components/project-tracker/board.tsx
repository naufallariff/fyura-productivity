"use client";
import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  defaultDropAnimationSideEffects,
  useDraggable,
  useSensor,
  useSensors,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
  type DropAnimation,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  GripVertical,
  Inbox,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import {
  byPosition,
  cardDropTarget,
  type BoardData,
  type ChecklistItem,
  type ProjectColumn,
  type ProjectTask,
} from "@/shared/project-tracker/model";

export interface InboxCardItem {
  id: string;
  title: string;
  createdAt: string;
}

const EMPTY_CHECKLIST: ChecklistItem[] = [];

const DROP_ANIMATION: DropAnimation = {
  duration: 200,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: { opacity: "0.3" },
    },
  }),
};

function TaskCardBody({
  task,
  checklist,
  done,
  today,
  disabled,
  onOpen,
  activatorRef,
  attributes,
  onKeyDown,
}: {
  task: ProjectTask;
  checklist: ChecklistItem[];
  done: boolean;
  today: string;
  disabled?: boolean;
  onOpen?: () => void;
  activatorRef?: (node: HTMLElement | null) => void;
  attributes?: ReturnType<typeof useSortable>["attributes"];
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
}) {
  const doneCount = checklist.reduce((sum, item) => sum + (item.isDone ? 1 : 0), 0);
  const allDone = checklist.length > 0 && doneCount === checklist.length;
  const isOverdue = Boolean(task.dueOn && !done && task.dueOn < today);
  const hasMeta = Boolean(task.dueOn || checklist.length > 0);
  return (
    <>
      <div className="project-card-top">
        <span className={`project-card-label-bar ${done ? "is-done" : ""}`} aria-hidden="true" />
        <button
          type="button"
          ref={activatorRef}
          className="icon-button project-drag"
          {...attributes}
          aria-label={`Move ${task.title}`}
          onKeyDown={onKeyDown}
          disabled={disabled}
        >
          <GripVertical size={14} aria-hidden="true" />
        </button>
      </div>
      <button type="button" className="project-card-open" disabled={disabled} onClick={onOpen}>
        <strong>{task.title}</strong>
      </button>
      {hasMeta && (
        <div className="project-card-meta">
          {checklist.length > 0 && (
            <span className={`project-meta-chip ${allDone ? "is-complete" : ""}`}>
              <CheckSquare size={12} aria-hidden="true" />
              {doneCount}/{checklist.length}
            </span>
          )}
          {task.dueOn && (
            <span className={`project-meta-chip ${isOverdue ? "is-overdue" : ""}`}>
              <Calendar size={12} aria-hidden="true" />
              {task.dueOn}
            </span>
          )}
        </div>
      )}
    </>
  );
}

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
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `task:${task.id}`,
    disabled,
  });
  return (
    <article
      ref={setNodeRef}
      className={`project-card ${isDragging ? "is-dragging" : ""}`}
      style={{
        transform: CSS.Translate.toString(transform),
        transition: isDragging ? undefined : transition,
      }}
      {...listeners}
    >
      <TaskCardBody
        task={task}
        checklist={checklist}
        done={done}
        today={today}
        disabled={disabled}
        onOpen={onOpen}
        activatorRef={setActivatorNodeRef}
        attributes={attributes}
        onKeyDown={(event) => listeners?.onKeyDown?.(event)}
      />
    </article>
  );
}
function BoardColumn({
  column,
  columnIndex,
  tasks,
  checklistByTask,
  disabled,
  today,
  onOpen,
  onAdd,
  onEdit,
}: {
  column: ProjectColumn;
  columnIndex: number;
  tasks: ProjectTask[];
  checklistByTask: Map<string, ChecklistItem[]>;
  disabled: boolean;
  today: string;
  onOpen: (task: ProjectTask) => void;
  onAdd: () => void;
  onEdit: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `column:${column.id}`, disabled });
  const dotTone = column.isDone ? "done" : String(columnIndex % 4);
  return (
    <section
      ref={setNodeRef}
      className={`project-column panel ${isOver ? "is-over" : ""}`}
      data-tone="neutral"
      aria-label={`${column.title} column`}
    >
      <header>
        <div className="project-column-title">
          <i className={`project-column-dot project-column-dot--${dotTone}`} aria-hidden="true" />
          <h3>{column.title}</h3>
        </div>
        <div className="project-column-actions">
          <span className="project-column-count" aria-label={`${tasks.length} tasks`}>
            {tasks.length}
          </span>
          <IconButton label={`Edit ${column.title} column`} onClick={onEdit} disabled={disabled}>
            <MoreHorizontal size={16} />
          </IconButton>
        </div>
      </header>
      <SortableContext
        items={tasks.map((task) => `task:${task.id}`)}
        strategy={verticalListSortingStrategy}
      >
        {tasks.length > 0 && (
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
          </div>
        )}
      </SortableContext>
      <Button variant="ghost" className="project-add-card" onClick={onAdd} disabled={disabled}>
        <Plus size={15} />
        Add a card
      </Button>
    </section>
  );
}
function InboxCard({
  item,
  disabled,
  firstColumnId,
  onMoveToColumn,
  onRemove,
}: {
  item: InboxCardItem;
  disabled: boolean;
  firstColumnId?: string;
  onMoveToColumn?: (inboxId: string, columnId: string) => void;
  onRemove: (inboxId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `inbox:${item.id}`,
    disabled,
  });
  return (
    <article
      ref={setNodeRef}
      className={`project-inbox-card ${isDragging ? "is-dragging" : ""}`}
      style={{ transform: CSS.Translate.toString(transform) }}
      {...listeners}
      {...attributes}
    >
      <div className="project-inbox-card-bar" aria-hidden="true" />
      <p className="project-inbox-card-title">{item.title}</p>
      <div className="project-inbox-card-actions">
        {firstColumnId && onMoveToColumn && (
          <button
            type="button"
            className="project-inbox-action"
            disabled={disabled}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onMoveToColumn(item.id, firstColumnId)}
            title="Move to board"
          >
            <ArrowRight size={12} aria-hidden="true" />
            To board
          </button>
        )}
        <button
          type="button"
          className="project-inbox-action is-remove"
          disabled={disabled}
          aria-label={`Remove ${item.title} from inbox`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onRemove(item.id)}
        >
          <Trash2 size={12} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export function ProjectWorkspaceStage({
  board,
  tasks,
  disabled,
  today,
  showInbox,
  inboxItems,
  onAddInbox,
  onRemoveInbox,
  onHideInbox,
  onMoveInboxToColumn,
  onOpen,
  onAdd,
  onAddColumn,
  onEditColumn,
  onMove,
  children,
}: {
  board: BoardData;
  tasks: ProjectTask[];
  disabled: boolean;
  today: string;
  showInbox: boolean;
  inboxItems: InboxCardItem[];
  onAddInbox: (title: string) => void;
  onRemoveInbox: (id: string) => void;
  onHideInbox: () => void;
  onMoveInboxToColumn: (inboxId: string, columnId: string) => void;
  onOpen: (task: ProjectTask) => void;
  onAdd: (columnId: string) => void;
  onAddColumn?: () => void;
  onEditColumn: (column: ProjectColumn) => void;
  onMove: (taskId: string, columnId: string, beforeId: string | null) => void;
  children?: React.ReactNode;
}) {
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [activeInboxId, setActiveInboxId] = useState<string | null>(null);
  const [inboxDraft, setInboxDraft] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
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

  const activeTask = useMemo(
    () => (activeTaskId ? (tasks.find((task) => task.id === activeTaskId) ?? null) : null),
    [activeTaskId, tasks],
  );
  const activeInbox = useMemo(
    () => (activeInboxId ? (inboxItems.find((item) => item.id === activeInboxId) ?? null) : null),
    [activeInboxId, inboxItems],
  );
  const activeDone = useMemo(
    () =>
      activeTask
        ? Boolean(sortedColumns.find((col) => col.id === activeTask.columnId)?.isDone)
        : false,
    [activeTask, sortedColumns],
  );

  function started(event: DragStartEvent) {
    const id = String(event.active.id);
    if (id.startsWith("task:")) {
      setActiveTaskId(id.slice(5));
      setActiveInboxId(null);
    } else if (id.startsWith("inbox:")) {
      setActiveInboxId(id.slice(6));
      setActiveTaskId(null);
    }
  }
  function dropped(event: DragEndEvent) {
    setActiveTaskId(null);
    setActiveInboxId(null);
    if (!event.over || event.over.id === event.active.id) return;
    const activeId = String(event.active.id);
    const target = String(event.over.id);

    if (activeId.startsWith("inbox:")) {
      const inboxId = activeId.slice(6);
      const targetColumnId = target.startsWith("column:")
        ? target.slice(7)
        : target.startsWith("task:")
          ? board.tasks.find((t) => t.id === target.slice(5))?.columnId
          : undefined;
      if (targetColumnId) onMoveInboxToColumn(inboxId, targetColumnId);
      return;
    }

    const taskId = activeId.replace("task:", "");
    const destination = target.startsWith("task:")
      ? cardDropTarget(board.tasks, taskId, target.slice(5))
      : target.startsWith("column:")
        ? { columnId: target.slice(7), beforeId: null }
        : null;
    if (destination) onMove(taskId, destination.columnId, destination.beforeId);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={started}
      onDragCancel={() => {
        setActiveTaskId(null);
        setActiveInboxId(null);
      }}
      onDragEnd={dropped}
    >
      <div className="project-stage" data-inbox={showInbox}>
        {showInbox && (
          <aside className="project-inbox-pane" aria-label="Quick capture inbox">
            <div>
              <div className="project-inbox-head">
                <div className="project-inbox-title">
                  <span className="project-inbox-icon" aria-hidden="true">
                    <Inbox size={15} />
                  </span>
                  <div>
                    <h2>Inbox</h2>
                    <p>Quick capture · drag to board</p>
                  </div>
                </div>
                <span className="project-inbox-count">{inboxItems.length}</span>
              </div>
              <form
                className="project-inbox-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const trimmed = inboxDraft.trim();
                  if (!trimmed || disabled) return;
                  onAddInbox(trimmed);
                  setInboxDraft("");
                }}
              >
                <input
                  type="text"
                  value={inboxDraft}
                  disabled={disabled}
                  onChange={(e) => setInboxDraft(e.target.value)}
                  placeholder="Add a card to Inbox..."
                  aria-label="Add a card to Inbox"
                />
                <button type="submit" disabled={disabled || !inboxDraft.trim()}>
                  Add
                </button>
              </form>
              <div className="project-inbox-list">
                {inboxItems.map((item) => (
                  <InboxCard
                    key={item.id}
                    item={item}
                    disabled={disabled}
                    firstColumnId={sortedColumns[0]?.id}
                    onMoveToColumn={onMoveInboxToColumn}
                    onRemove={onRemoveInbox}
                  />
                ))}
                {inboxItems.length === 0 && (
                  <p className="project-inbox-empty">Capture quick ideas, then drag into a list.</p>
                )}
              </div>
            </div>
            <div className="project-inbox-foot">
              <span>Drag card into any column</span>
              <button type="button" onClick={onHideInbox}>
                Hide
              </button>
            </div>
          </aside>
        )}
        <div className="project-stage-main">
          {children ? (
            children
          ) : (
            <div
              className="project-board"
              role="region"
              aria-label="Project board. Scroll horizontally for more columns."
              tabIndex={0}
            >
              {sortedColumns.map((column, columnIndex) => (
                <BoardColumn
                  key={column.id}
                  column={column}
                  columnIndex={columnIndex}
                  tasks={tasksByColumn.get(column.id) ?? []}
                  checklistByTask={checklistByTask}
                  disabled={disabled}
                  today={today}
                  onOpen={onOpen}
                  onAdd={() => onAdd(column.id)}
                  onEdit={() => onEditColumn(column)}
                />
              ))}
              {onAddColumn && (
                <button
                  type="button"
                  className="project-add-list"
                  disabled={disabled}
                  onClick={onAddColumn}
                >
                  <Plus size={16} aria-hidden="true" />
                  Add another list
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {activeTask ? (
          <article className="project-card project-card--overlay">
            <TaskCardBody
              task={activeTask}
              checklist={checklistByTask.get(activeTask.id) ?? EMPTY_CHECKLIST}
              done={activeDone}
              today={today}
            />
          </article>
        ) : activeInbox ? (
          <article className="project-inbox-card project-card--overlay">
            <div className="project-inbox-card-bar" aria-hidden="true" />
            <p className="project-inbox-card-title">{activeInbox.title}</p>
          </article>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
