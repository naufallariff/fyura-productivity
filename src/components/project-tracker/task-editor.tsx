"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { writeProjectResource } from "@/client/project-tracker";
import { byPosition, type BoardData, type ProjectTask } from "@/shared/project-tracker/model";
export type TaskInput = {
  title: string;
  description: string | null;
  columnId: string;
  dueOn: string | null;
};
import type { EnqueueOptimistic } from "./use-project-workspace";
import { TaskChecklist } from "./task-checklist";
import { TaskLabels } from "./task-labels";

export function TaskEditor({
  task,
  columnId,
  board,
  busy,
  enqueueOptimistic,
  onSave,
  onClose,
  onMove,
}: {
  task?: ProjectTask;
  columnId: string;
  board: BoardData;
  busy: boolean;
  enqueueOptimistic: EnqueueOptimistic;
  onSave: (input: TaskInput) => void | Promise<void>;
  onClose: () => void;
  onMove: (columnId: string, beforeId: string | null) => Promise<void>;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [dueOn, setDueOn] = useState(task?.dueOn ?? "");
  const [destination, setDestination] = useState(columnId);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const lock = useRef(false);
  async function run(operation: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setError("");
    try {
      await operation();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save task.");
    } finally {
      lock.current = false;
    }
  }
  const current = board.tasks.find((row) => row.id === task?.id) ?? task;
  const siblings = board.tasks
    .filter((row) => !row.archivedAt && row.columnId === current?.columnId)
    .sort(byPosition);
  const index = siblings.findIndex((row) => row.id === task?.id);
  return (
    <div className={`project-task-detail ${task ? "has-sidebar" : ""}`}>
      <div className="project-task-main">
        <form
          id="task-edit-form"
          className="project-form"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() =>
              Promise.resolve(
                onSave({
                  title: title.trim(),
                  description: description || null,
                  columnId: destination,
                  dueOn: dueOn || null,
                }),
              ),
            );
          }}
        >
          <Field label="Task name" htmlFor="task-title">
            <Input
              id="task-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={200}
              autoFocus
              disabled={busy}
            />
          </Field>
          <Field label="Description" htmlFor="task-description">
            <textarea
              className="field-input"
              id="task-description"
              value={description}
              placeholder="Add a more detailed description..."
              onChange={(event) => setDescription(event.target.value)}
              maxLength={20000}
              rows={5}
              disabled={busy}
            />
          </Field>
          {!task && (
            <div className="project-form-pair">
              <Field label="Column" htmlFor="task-column">
                <Select
                  id="task-column"
                  options={[...board.columns]
                    .sort(byPosition)
                    .map((column) => ({ value: column.id, label: column.title }))}
                  value={destination}
                  onValueChange={setDestination}
                  disabled={busy}
                />
              </Field>
              <Field label="Due date (YYYY-MM-DD)" htmlFor="task-due">
                <Input
                  id="task-due"
                  type="text"
                  inputMode="numeric"
                  pattern="\d{4}-\d{2}-\d{2}"
                  placeholder="YYYY-MM-DD"
                  value={dueOn}
                  onChange={(event) => setDueOn(event.target.value)}
                  disabled={busy}
                />
              </Field>
            </div>
          )}
          <footer className="project-actions">
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !title.trim()}>
              {busy ? "Saving…" : "Save task"}
            </Button>
          </footer>
        </form>
        {task && (
          <TaskChecklist
            task={task}
            items={board.checklist.filter((item) => item.taskId === task.id).sort(byPosition)}
            busy={busy}
            enqueueOptimistic={enqueueOptimistic}
          />
        )}
        {!task && <p className="field-hint">Save the task first to add a checklist and labels.</p>}
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
      </div>
      {task && (
        <aside className="project-task-side" aria-label="Card details and actions">
          <div className="project-task-side-group">
            <Field label="List" htmlFor="task-column">
              <Select
                id="task-column"
                options={[...board.columns]
                  .sort(byPosition)
                  .map((column) => ({ value: column.id, label: column.title }))}
                value={destination}
                onValueChange={setDestination}
                disabled={busy}
              />
            </Field>
            <Field label="Due date (YYYY-MM-DD)" htmlFor="task-due-side">
              <Input
                id="task-due-side"
                type="text"
                inputMode="numeric"
                pattern="\d{4}-\d{2}-\d{2}"
                placeholder="YYYY-MM-DD"
                value={dueOn}
                onChange={(event) => setDueOn(event.target.value)}
                disabled={busy}
              />
            </Field>
            {!current?.archivedAt && (
              <div className="project-actions" aria-label="Task order">
                <Button
                  variant="secondary"
                  disabled={busy || index <= 0}
                  onClick={() => void run(() => onMove(current!.columnId, siblings[index - 1]!.id))}
                >
                  Move up
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy || index < 0 || index >= siblings.length - 1}
                  onClick={() =>
                    void run(() => onMove(current!.columnId, siblings[index + 2]?.id ?? null))
                  }
                >
                  Move down
                </Button>
              </div>
            )}
          </div>
          <TaskLabels
            task={task}
            labels={board.labels}
            busy={busy}
            enqueueOptimistic={enqueueOptimistic}
          />
          <div className="project-danger">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                const nextArchivedAt = current?.archivedAt ? null : new Date().toISOString();
                onClose();
                void enqueueOptimistic(
                  (curr) => ({
                    ...curr,
                    tasks: curr.tasks.map((row) =>
                      row.id === task.id ? { ...row, archivedAt: nextArchivedAt } : row,
                    ),
                  }),
                  () =>
                    writeProjectResource(
                      "project-tasks",
                      "PATCH",
                      { archivedAt: nextArchivedAt },
                      task.id,
                    ),
                ).catch((failure: Error) => setError(failure.message));
              }}
            >
              {current?.archivedAt ? "Restore task" : "Archive task"}
            </Button>
            {confirm ? (
              <>
                <p>Delete this task, its checklist and label assignments permanently?</p>
                <div className="project-actions">
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => {
                      onClose();
                      void enqueueOptimistic(
                        (curr) => ({
                          ...curr,
                          tasks: curr.tasks.filter((row) => row.id !== task.id),
                          checklist: curr.checklist.filter((item) => item.taskId !== task.id),
                        }),
                        () => writeProjectResource("project-tasks", "DELETE", undefined, task.id),
                      ).catch((failure: Error) => setError(failure.message));
                    }}
                  >
                    Delete permanently
                  </Button>
                  <Button variant="ghost" disabled={busy} onClick={() => setConfirm(false)}>
                    Keep task
                  </Button>
                </div>
              </>
            ) : (
              <Button variant="ghost" disabled={busy} onClick={() => setConfirm(true)}>
                Delete task…
              </Button>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
