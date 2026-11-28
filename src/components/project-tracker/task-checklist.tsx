"use client";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { writeProjectResource } from "@/client/project-tracker";
import type { ProjectTask, ChecklistItem } from "@/shared/project-tracker/model";
import type { Mutate } from "./use-project-workspace";
export function TaskChecklist({
  task,
  items,
  busy,
  mutate,
}: {
  task: ProjectTask;
  items: ChecklistItem[];
  busy: boolean;
  mutate: Mutate;
}) {
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function run(operation: () => Promise<unknown>) {
    if (lock.current) return;
    lock.current = true;
    try {
      await mutate(operation);
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to change checklist.");
    } finally {
      lock.current = false;
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    await run(async () => {
      await writeProjectResource(
        "task-checklist-items",
        editing ? "PATCH" : "POST",
        editing
          ? { title: title.trim() }
          : {
              projectId: task.projectId,
              taskId: task.id,
              title: title.trim(),
              position: Math.max(-1, ...items.map((item) => item.position)) + 1,
            },
        editing ?? undefined,
      );
      setTitle("");
      setEditing(null);
    });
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
              onChange={() =>
                void run(() =>
                  writeProjectResource(
                    "task-checklist-items",
                    "PATCH",
                    { isDone: !item.isDone },
                    item.id,
                  ),
                )
              }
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
            onClick={() =>
              void run(() =>
                writeProjectResource("task-checklist-items", "DELETE", undefined, item.id),
              )
            }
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
