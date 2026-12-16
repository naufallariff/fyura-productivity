"use client";
import { useState, type FormEvent } from "react";
import { CheckSquare, Pencil, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { writeProjectResource } from "@/client/project-tracker";
import type { ProjectTask, ChecklistItem } from "@/shared/project-tracker/model";
import type { EnqueueOptimistic } from "./use-project-workspace";

export function TaskChecklist({
  task,
  items,
  busy,
  enqueueOptimistic,
}: {
  task: ProjectTask;
  items: ChecklistItem[];
  busy: boolean;
  enqueueOptimistic: EnqueueOptimistic;
}) {
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [hideChecked, setHideChecked] = useState(false);
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setError("");
    if (editing) {
      const targetId = editing;
      setTitle("");
      setEditing(null);
      void enqueueOptimistic(
        (current) => ({
          ...current,
          checklist: current.checklist.map((item) =>
            item.id === targetId ? { ...item, title: trimmed } : item,
          ),
        }),
        () =>
          writeProjectResource<ChecklistItem>(
            "task-checklist-items",
            "PATCH",
            { title: trimmed },
            targetId,
          ),
      ).catch((failure: Error) => setError(failure.message));
      return;
    }

    const position = Math.max(-1, ...items.map((item) => item.position)) + 1;
    const tempId = crypto.randomUUID();
    setTitle("");
    void enqueueOptimistic(
      (current) => ({
        ...current,
        checklist: [
          ...current.checklist,
          {
            id: tempId,
            projectId: task.projectId,
            taskId: task.id,
            title: trimmed,
            position,
            isDone: false,
          },
        ],
      }),
      () =>
        writeProjectResource<ChecklistItem>("task-checklist-items", "POST", {
          projectId: task.projectId,
          taskId: task.id,
          title: trimmed,
          position,
        }),
      (saved, current) => ({
        ...current,
        checklist: current.checklist.map((item) => (item.id === tempId ? saved : item)),
      }),
    ).catch((failure: Error) => setError(failure.message));
  }

  const doneCount = items.filter((item) => item.isDone).length;
  const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;
  const displayedItems = hideChecked ? items.filter((item) => !item.isDone) : items;

  return (
    <section className="project-detail-section">
      <div className="project-checklist-head">
        <h3>
          <CheckSquare size={15} aria-hidden="true" />
          Checklist{" "}
          <span>
            {doneCount}/{items.length}
          </span>
        </h3>
        {doneCount > 0 && (
          <Button
            variant="ghost"
            className="project-checklist-toggle"
            onClick={() => setHideChecked((v) => !v)}
          >
            {hideChecked ? `Show checked (${doneCount})` : "Hide checked"}
          </Button>
        )}
      </div>
      {items.length > 0 && (
        <div className="project-checklist-progress">
          <span>{pct}%</span>
          <div className="project-checklist-track" aria-hidden="true">
            <i className={pct === 100 ? "is-complete" : ""} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
      {displayedItems.map((item) => (
        <div className="project-check-row" key={item.id}>
          <label className={item.isDone ? "is-done" : ""}>
            <input
              type="checkbox"
              checked={item.isDone}
              disabled={busy}
              onChange={() => {
                setError("");
                const nextDone = !item.isDone;
                void enqueueOptimistic(
                  (current) => ({
                    ...current,
                    checklist: current.checklist.map((row) =>
                      row.id === item.id ? { ...row, isDone: nextDone } : row,
                    ),
                  }),
                  () =>
                    writeProjectResource<ChecklistItem>(
                      "task-checklist-items",
                      "PATCH",
                      { isDone: nextDone },
                      item.id,
                    ),
                ).catch((failure: Error) => setError(failure.message));
              }}
            />
            <span>{item.title}</span>
          </label>
          <div className="project-row-icons">
            <IconButton
              label={`Edit ${item.title}`}
              disabled={busy}
              onClick={() => {
                setEditing(item.id);
                setTitle(item.title);
              }}
            >
              <Pencil size={14} />
            </IconButton>
            <IconButton
              label={`Remove ${item.title}`}
              disabled={busy}
              onClick={() => {
                setError("");
                void enqueueOptimistic(
                  (current) => ({
                    ...current,
                    checklist: current.checklist.filter((row) => row.id !== item.id),
                  }),
                  () => writeProjectResource("task-checklist-items", "DELETE", undefined, item.id),
                ).catch((failure: Error) => setError(failure.message));
              }}
            >
              <Trash2 size={14} />
            </IconButton>
          </div>
        </div>
      ))}
      <form onSubmit={submit} className="project-inline-form">
        <Input
          id="check-title"
          aria-label={editing ? "Edit checklist item" : "New checklist item"}
          placeholder={editing ? "Edit checklist item..." : "Add an item..."}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={200}
          disabled={busy}
        />
        <Button type="submit" disabled={busy || !title.trim()}>
          {editing ? "Save" : "Add item"}
        </Button>
        {editing && (
          <Button
            variant="ghost"
            onClick={() => {
              setEditing(null);
              setTitle("");
            }}
          >
            Cancel
          </Button>
        )}
      </form>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </section>
  );
}
