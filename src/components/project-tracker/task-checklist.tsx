"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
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

  return (
    <section className="project-detail-section">
      <h3>
        Checklist{" "}
        <span>
          {items.filter((item) => item.isDone).length}/{items.length}
        </span>
      </h3>
      {items.map((item) => (
        <div className="project-check-row" key={item.id}>
          <label>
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
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setEditing(item.id);
              setTitle(item.title);
            }}
          >
            Edit
          </Button>
          <Button
            variant="ghost"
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
            Remove
          </Button>
        </div>
      ))}
      <form onSubmit={submit} className="project-inline-form">
        <Field label={editing ? "Edit checklist item" : "New checklist item"} htmlFor="check-title">
          <Input
            id="check-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength={200}
            disabled={busy}
          />
        </Field>
        <Button type="submit" disabled={busy || !title.trim()}>
          {editing ? "Save item" : "Add item"}
        </Button>
        {editing && (
          <Button
            variant="ghost"
            onClick={() => {
              setEditing(null);
              setTitle("");
            }}
          >
            Cancel edit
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
