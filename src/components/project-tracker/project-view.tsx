"use client";
import { useEffect, useState } from "react";
import { Columns3, Plus, Star, Settings2, RotateCw, List, LayoutGrid } from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { ModuleAmbientBar } from "@/components/foundation/module-ambient-bar";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { requestJson } from "@/client/http";
import { writeProjectResource } from "@/client/project-tracker";
import { localDate, shiftDate } from "@/shared/daily-tracker/model";
import {
  boardMetrics,
  byPosition,
  type Project,
  type ProjectColumn,
  type ProjectTask,
} from "@/shared/project-tracker/model";
import { useProjectWorkspace, type ProjectsBootstrapPayload } from "./use-project-workspace";
import { ProjectBoard } from "./board";
import { ProjectEditor, ColumnEditor } from "./entity-editors";
import { TaskEditor, type TaskInput } from "./task-editor";
import "./project.css";

type Editor =
  | { type: "project"; project?: Project }
  | { type: "column"; column?: ProjectColumn }
  | { type: "task"; columnId: string; task?: ProjectTask };
export function ProjectView({
  timezone,
  initialData,
}: {
  timezone: string;
  initialData?: ProjectsBootstrapPayload;
}) {
  const workspace = useProjectWorkspace(initialData);
  const {
    projects,
    selectedId,
    select,
    board,
    mutate,
    enqueueOptimistic,
    busy,
    syncing,
    loading,
    error,
    refresh,
  } = workspace;
  const [editor, setEditor] = useState<Editor | null>(null);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"board" | "list">("board");
  const [archived, setArchived] = useState(false);
  const [filter, setFilter] = useState("all");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [today, setToday] = useState(() => localDate(new Date(), timezone));
  useEffect(() => {
    const update = () => setToday(localDate(new Date(), timezone));
    const timer = setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [timezone]);
  const project = projects.find((row) => row.id === selectedId);
  const metrics = boardMetrics(board, today, shiftDate(today, 6));
  const disabled = busy || loading || Boolean(error) || Boolean(project?.archivedAt);
  const columns = [...board.columns].sort(byPosition);
  const visibleTasks = board.tasks
    .filter((task) => Boolean(task.archivedAt) === archived)
    .filter(
      (task) =>
        !search ||
        `${task.title} ${task.description ?? ""}`.toLowerCase().includes(search.toLowerCase()),
    )
    .filter(
      (task) =>
        filter === "all" ||
        (filter === "overdue"
          ? task.dueOn &&
            task.dueOn < today &&
            !columns.find((column) => column.id === task.columnId)?.isDone
          : task.columnId === filter),
    );
  async function action(operation: () => Promise<unknown>) {
    await mutate(operation);
    setActionError("");
    setMessage("Saved. Your board is refreshing.");
  }
  function report(operation: () => Promise<void>) {
    void operation().catch((failure: Error) => setActionError(failure.message));
  }
  function close() {
    if (!busy) setEditor(null);
  }
  async function move(taskId: string, columnId: string, beforeId: string | null) {
    setActionError("");
    await enqueueOptimistic(
      (current) => {
        const moving = current.tasks.find((task) => task.id === taskId);
        if (!moving) return current;
        const siblings = current.tasks
          .filter((task) => task.columnId === columnId && !task.archivedAt && task.id !== taskId)
          .sort(byPosition);
        const insertAt = beforeId
          ? Math.max(
              0,
              siblings.findIndex((task) => task.id === beforeId),
            )
          : siblings.length;
        const reordered = [
          ...siblings.slice(0, insertAt),
          { ...moving, columnId },
          ...siblings.slice(insertAt),
        ].map((task, index) => ({ ...task, position: index }));
        const updatedById = new Map(reordered.map((task) => [task.id, task]));
        return {
          ...current,
          tasks: current.tasks.map((task) => updatedById.get(task.id) ?? task),
        };
      },
      () =>
        requestJson(`/api/v1/projects/${selectedId}/move-card`, {
          method: "POST",
          body: JSON.stringify({ taskId, columnId, beforeId }),
        }),
    );
  }
  function saveTask(input: TaskInput) {
    if (editor?.type !== "task") return;
    const task = editor.task;
    const moved = task && input.columnId !== task.columnId;
    const position =
      Math.max(
        -1,
        ...board.tasks.filter((row) => row.columnId === input.columnId).map((row) => row.position),
      ) + 1;
    const tempId = task?.id ?? crypto.randomUUID();
    setEditor(null);
    setActionError("");
    setMessage("Saved.");
    void enqueueOptimistic(
      (current) => {
        if (task) {
          return {
            ...current,
            tasks: current.tasks.map((row) =>
              row.id === task.id
                ? { ...row, ...input, ...(moved ? { position } : {}) }
                : row,
            ),
          };
        }
        return {
          ...current,
          tasks: [
            ...current.tasks,
            {
              id: tempId,
              projectId: selectedId,
              columnId: input.columnId,
              title: input.title,
              description: input.description,
              position,
              dueOn: input.dueOn,
              archivedAt: null,
            },
          ],
        };
      },
      () =>
        writeProjectResource<ProjectTask>(
          "project-tasks",
          task ? "PATCH" : "POST",
          task
            ? { ...input, ...(moved ? { position } : {}) }
            : { ...input, projectId: selectedId, position },
          task?.id,
        ),
      (saved, current) => ({
        ...current,
        tasks: current.tasks.map((row) => (row.id === tempId ? saved : row)),
      }),
    ).catch((failure: Error) => setActionError(failure.message));
  }
  const showMetrics = project && !loading && !error;
  return (
    <div className="project-workspace">
      <PageHeading
        eyebrow="A little momentum"
        title="Project tracker"
        description="Keep work moving, one clear next step at a time."
      />
      <section className="project-intro panel" data-tone="ink">
        <HeroOrbits variant="project" />
        <div>
          <span className="eyebrow">CREATIVE MOMENTUM</span>
          <h2>
            Big ideas.
            <br />
            One clear step at a time.
          </h2>
          <p>Turn ambition into visible progress, column by column.</p>
        </div>
        <span
          className="project-intro-mark"
          aria-hidden="true"
          style={project ? { boxShadow: `inset 0 -8px 0 ${project.color}` } : undefined}
        >
          <Columns3 size={42} />
        </span>
      </section>
      <ModuleAmbientBar caption="One clear step at a time." />

      <div className="project-hero-actions">
        <Button onClick={() => setEditor({ type: "project" })} disabled={busy}>
          <Plus size={17} aria-hidden="true" />
          New project
        </Button>
      </div>
      <div className="project-toolbar">
        <div className="project-board-picker">
          <Field label="Project board" htmlFor="board-picker">
            <Select
              id="board-picker"
              value={selectedId}
              options={
                projects.length
                  ? projects.map((row) => ({
                      value: row.id,
                      label: `${row.title}${row.starred ? " · Starred" : ""}${row.archivedAt ? " · Archived" : ""}`,
                    }))
                  : [{ value: "", label: loading ? "Loading projects…" : "No projects yet" }]
              }
              disabled={busy || !projects.length}
              onValueChange={(id) => {
                select(id);
                setFilter("all");
                setArchived(false);
                setConfirmDelete(false);
                setEditor(null);
                setMessage("");
              }}
            />
          </Field>
          {project && (
            <>
              <IconButton
                label={project.starred ? "Unstar project" : "Star project"}
                disabled={busy || loading}
                onClick={() =>
                  report(() =>
                    action(() =>
                      writeProjectResource(
                        "projects",
                        "PATCH",
                        { starred: !project.starred },
                        project.id,
                      ),
                    ),
                  )
                }
              >
                <Star size={19} fill={project.starred ? "currentColor" : "none"} />
              </IconButton>
              <IconButton
                label="Project settings"
                disabled={busy || loading}
                onClick={() => setEditor({ type: "project", project })}
              >
                <Settings2 size={19} />
              </IconButton>
            </>
          )}
          <IconButton label="Refresh projects" disabled={busy} onClick={refresh}>
            <RotateCw size={18} />
          </IconButton>
        </div>
        {project && (
          <div className="project-search">
            <Field label="Search tasks" htmlFor="project-search">
              <Input
                id="project-search"
                type="search"
                placeholder="Find a next step…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </Field>
          </div>
        )}
      </div>
      {(error || actionError) && (
        <div role="alert" className="project-error">
          <p>{error || actionError}</p>
          {error && (
            <Button variant="secondary" onClick={refresh}>
              Try again
            </Button>
          )}
        </div>
      )}
      {(loading || syncing || message) && (
        <p role="status" className="project-status">
          {loading && !error
            ? "Loading your workspace…"
            : syncing
              ? "Saving changes in background…"
              : message}
        </p>
      )}
      {!loading && !projects.length && !error && (
        <Panel className="project-empty">
          <Columns3 size={36} aria-hidden="true" />
          <h2>Make space for your next project.</h2>
          <p>
            Start with four familiar columns, or build a board from scratch. Nothing is created
            until you save.
          </p>
          <Button onClick={() => setEditor({ type: "project" })}>
            <Plus size={17} aria-hidden="true" />
            Create your first project
          </Button>
        </Panel>
      )}
      {project && (
        <>
          {project.archivedAt && (
            <Panel>
              <p>This project is archived. Restore it to change its tasks and columns.</p>
              <Button
                disabled={busy}
                onClick={() =>
                  report(() =>
                    action(() =>
                      writeProjectResource("projects", "PATCH", { archivedAt: null }, project.id),
                    ),
                  )
                }
              >
                Restore project
              </Button>
            </Panel>
          )}
          <section className="project-metrics" aria-label="Selected project metrics">
            {[
              ["Active tasks", metrics.total, "Unarchived tasks, including done"],
              ["Due next 7 days", metrics.dueSoon, `${today} – ${shiftDate(today, 6)}`],
              ["Overdue", metrics.overdue, "Incomplete tasks before today"],
              [
                "Project progress",
                `${metrics.done}/${metrics.total}`,
                "Tasks in completed columns",
              ],
            ].map(([label, value, hint], index) => (
              <Panel key={label} className={`project-metric project-metric--${index}`}>
                <span>{label}</span>
                <strong>{showMetrics ? value : "—"}</strong>
                <small>{hint}</small>
              </Panel>
            ))}
          </section>
          <div className="project-toolbar">
            <div className="project-actions">
              <Button
                variant={mode === "board" ? "primary" : "secondary"}
                aria-pressed={mode === "board"}
                onClick={() => setMode("board")}
              >
                <LayoutGrid size={16} aria-hidden="true" />
                Board
              </Button>
              <Button
                variant={mode === "list" ? "primary" : "secondary"}
                aria-pressed={mode === "list"}
                onClick={() => setMode("list")}
              >
                <List size={16} aria-hidden="true" />
                List
              </Button>
              <Button
                variant={archived ? "primary" : "secondary"}
                aria-pressed={archived}
                onClick={() => setArchived((value) => !value)}
              >
                Archived tasks
              </Button>
            </div>
            <div className="project-filter">
              <Field label="Show tasks" htmlFor="project-filter">
                <Select
                  id="project-filter"
                  value={filter}
                  onValueChange={setFilter}
                  options={[
                    { value: "all", label: "All columns" },
                    { value: "overdue", label: "Overdue" },
                    ...columns.map((column) => ({ value: column.id, label: column.title })),
                  ]}
                />
              </Field>
              <Button disabled={disabled} onClick={() => setEditor({ type: "column" })}>
                <Plus size={16} aria-hidden="true" />
                Add column
              </Button>
            </div>
          </div>
          {!loading && !error && columns.length === 0 && (
            <Panel className="project-empty">
              <h2>A blank board, full of possibility.</h2>
              <p>Add a column to give your first task a home.</p>
              <Button disabled={disabled} onClick={() => setEditor({ type: "column" })}>
                Add first column
              </Button>
            </Panel>
          )}
          {columns.length > 0 &&
            (mode === "board" && !archived ? (
              <ProjectBoard
                board={board}
                tasks={visibleTasks}
                disabled={disabled}
                today={today}
                onOpen={(task) => setEditor({ type: "task", task, columnId: task.columnId })}
                onAdd={(columnId) => setEditor({ type: "task", columnId })}
                onEditColumn={(column) => setEditor({ type: "column", column })}
                onMove={(taskId, columnId, beforeId) =>
                  report(() => move(taskId, columnId, beforeId))
                }
              />
            ) : (
              <Panel className="project-list">
                <h2>{archived ? "Archived tasks" : "All tasks"}</h2>
                {visibleTasks.length ? (
                  visibleTasks
                    .sort((a, b) => a.columnId.localeCompare(b.columnId) || byPosition(a, b))
                    .map((task) => (
                      <button
                        type="button"
                        className="project-list-row"
                        key={task.id}
                        disabled={busy || loading || Boolean(error) || Boolean(project.archivedAt)}
                        onClick={() => setEditor({ type: "task", task, columnId: task.columnId })}
                      >
                        <strong>{task.title}</strong>
                        <span>{columns.find((column) => column.id === task.columnId)?.title}</span>
                        <span>{task.dueOn ?? "No due date"}</span>
                      </button>
                    ))
                ) : (
                  <p>No tasks match this view.</p>
                )}
              </Panel>
            ))}
          {!loading && !error && (
            <Panel
              title="Coming up"
              subtitle="Due dates for incomplete tasks in this project."
              className="project-upcoming"
            >
              <div>
                {metrics.upcoming.slice(0, 6).map((task) => (
                  <button
                    type="button"
                    className="project-upcoming-task"
                    key={task.id}
                    disabled={disabled}
                    onClick={() => setEditor({ type: "task", task, columnId: task.columnId })}
                  >
                    <span className={task.dueOn! < today ? "project-overdue" : ""}>
                      {task.dueOn}
                      {task.dueOn! < today ? " · Overdue" : ""}
                    </span>
                    <strong>{task.title}</strong>
                  </button>
                ))}
                {!metrics.upcoming.length && <p>No upcoming due dates. A little breathing room.</p>}
              </div>
              <p className="field-hint">
                Checklist: {metrics.checklistDone}/{metrics.checklistTotal} items complete.
                Checklist checks do not move tasks to Done.
              </p>
            </Panel>
          )}
        </>
      )}
      <Dialog
        open={editor !== null}
        onClose={close}
        title={
          editor?.type === "project"
            ? editor.project
              ? "Project settings"
              : "New project"
            : editor?.type === "column"
              ? editor.column
                ? "Column settings"
                : "New column"
              : editor?.task
                ? "Task details"
                : "New task"
        }
        className="project-dialog"
      >
        {editor?.type === "project" && (
          <>
            <ProjectEditor
              key={editor.project?.id ?? "new-project"}
              project={editor.project}
              busy={busy}
              onCancel={close}
              onSave={async (input) => {
                const { template, ...fields } = input;
                if (editor.project)
                  await action(() =>
                    writeProjectResource("projects", "PATCH", fields, editor.project!.id),
                  );
                else {
                  let created: Project | undefined;
                  await action(async () => {
                    created = await requestJson<Project>("/api/v1/projects/initialize", {
                      method: "POST",
                      body: JSON.stringify({ ...fields, template }),
                    });
                  });
                  if (created) select(created.id);
                }
                setEditor(null);
              }}
            />
            {editor.project && (
              <div className="project-danger">
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() =>
                    report(async () => {
                      await action(() =>
                        writeProjectResource(
                          "projects",
                          "PATCH",
                          {
                            archivedAt: editor.project!.archivedAt
                              ? null
                              : new Date().toISOString(),
                          },
                          editor.project!.id,
                        ),
                      );
                      setEditor(null);
                    })
                  }
                >
                  {editor.project.archivedAt ? "Restore project" : "Archive project"}
                </Button>
                {confirmDelete ? (
                  <>
                    <p>
                      Delete this project and every column, task, checklist and label permanently?
                    </p>
                    <div className="project-actions">
                      <Button
                        variant="danger"
                        disabled={busy}
                        onClick={() =>
                          report(async () => {
                            await action(() =>
                              writeProjectResource(
                                "projects",
                                "DELETE",
                                undefined,
                                editor.project!.id,
                              ),
                            );
                            setEditor(null);
                            setConfirmDelete(false);
                          })
                        }
                      >
                        Delete project permanently
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setConfirmDelete(false)}
                        disabled={busy}
                      >
                        Keep project
                      </Button>
                    </div>
                  </>
                ) : (
                  <Button variant="ghost" onClick={() => setConfirmDelete(true)} disabled={busy}>
                    Delete project…
                  </Button>
                )}
              </div>
            )}
          </>
        )}
        {editor?.type === "column" && (
          <ColumnEditor
            key={editor.column?.id ?? "new-column"}
            column={editor.column}
            busy={busy}
            onCancel={close}
            canMoveLeft={columns.findIndex((column) => column.id === editor.column?.id) > 0}
            canMoveRight={
              columns.findIndex((column) => column.id === editor.column?.id) < columns.length - 1
            }
            onSave={async (input) => {
              await action(() =>
                writeProjectResource(
                  "project-columns",
                  editor.column ? "PATCH" : "POST",
                  editor.column
                    ? input
                    : {
                        ...input,
                        projectId: selectedId,
                        position: Math.max(-1, ...columns.map((column) => column.position)) + 1,
                      },
                  editor.column?.id,
                ),
              );
              setEditor(null);
            }}
            onDelete={async () => {
              await action(() =>
                writeProjectResource("project-columns", "DELETE", undefined, editor.column!.id),
              );
              setEditor(null);
            }}
            onReorder={async (direction) => {
              const index = columns.findIndex((column) => column.id === editor.column!.id);
              const beforeId =
                direction === -1 ? columns[index - 1]!.id : (columns[index + 2]?.id ?? null);
              await action(() =>
                requestJson(`/api/v1/projects/${selectedId}/move-column`, {
                  method: "POST",
                  body: JSON.stringify({ columnId: editor.column!.id, beforeId }),
                }),
              );
              setEditor(null);
            }}
          />
        )}
        {editor?.type === "task" && (
          <TaskEditor
            key={editor.task?.id ?? `new-${editor.columnId}`}
            task={editor.task}
            columnId={editor.columnId}
            board={board}
            busy={busy || loading}
            enqueueOptimistic={enqueueOptimistic}
            onSave={saveTask}
            onClose={close}
            onMove={(columnId, beforeId) => move(editor.task!.id, columnId, beforeId)}
          />
        )}
        {actionError && (
          <p className="field-error" role="alert">
            {actionError}
          </p>
        )}
      </Dialog>
    </div>
  );
}
