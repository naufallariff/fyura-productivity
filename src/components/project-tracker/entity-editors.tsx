"use client";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import type { Project, ProjectColumn } from "@/shared/project-tracker/model";

export function ProjectEditor({
  project,
  busy,
  onSave,
  onCancel,
}: {
  project?: Project;
  busy: boolean;
  onSave: (input: {
    title: string;
    description: string | null;
    color: string;
    template: "standard" | "empty";
  }) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(project?.title ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState(project?.color ?? "#6842F5");
  const [template, setTemplate] = useState<"standard" | "empty">("standard");
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    try {
      await onSave({ title: title.trim(), description: description || null, color, template });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save project.");
    } finally {
      lock.current = false;
    }
  }
  return (
    <form className="project-form" onSubmit={submit}>
      <Field label="Project name" htmlFor="project-title">
        <Input
          id="project-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={120}
          autoFocus
          disabled={busy}
        />
      </Field>
      <Field label="Description" htmlFor="project-description">
        <textarea
          className="field-input"
          id="project-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={20000}
          rows={4}
          disabled={busy}
        />
      </Field>
      <Field label="Color" htmlFor="project-color">
        <Input
          id="project-color"
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          disabled={busy}
        />
      </Field>
      {!project && (
        <Field
          label="Starting board"
          htmlFor="project-template"
          hint="You can rename, reorder and add columns later. Only Done starts as a completed column."
        >
          <Select
            id="project-template"
            value={template}
            onValueChange={(value) => setTemplate(value as "standard" | "empty")}
            options={[
              { value: "standard", label: "Backlog → In progress → Review → Done" },
              { value: "empty", label: "Empty board" },
            ]}
            disabled={busy}
          />
        </Field>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <footer className="project-actions">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || !title.trim()}>
          {busy ? "Saving…" : "Save project"}
        </Button>
      </footer>
    </form>
  );
}
export function ColumnEditor({
  column,
  busy,
  onSave,
  onCancel,
  onDelete,
  onReorder,
  canMoveLeft,
  canMoveRight,
}: {
  column?: ProjectColumn;
  busy: boolean;
  onSave: (input: { title: string; isDone: boolean }) => Promise<void>;
  onCancel: () => void;
  onDelete: () => Promise<void>;
  onReorder: (direction: -1 | 1) => Promise<void>;
  canMoveLeft: boolean;
  canMoveRight: boolean;
}) {
  const [title, setTitle] = useState(column?.title ?? "");
  const [isDone, setIsDone] = useState(column?.isDone ?? false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const lock = useRef(false);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to update column.");
    } finally {
      lock.current = false;
    }
  }
  return (
    <form
      className="project-form"
      onSubmit={(event) => {
        event.preventDefault();
        void run(() => onSave({ title: title.trim(), isDone }));
      }}
    >
      <Field label="Column name" htmlFor="column-title">
        <Input
          id="column-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={80}
          required
          autoFocus
          disabled={busy}
        />
      </Field>
      <Switch
        label="Tasks in this column are complete"
        hint="This changes project progress and due-date metrics for every task in this column."
        checked={isDone}
        onChange={(event) => setIsDone(event.target.checked)}
        disabled={busy}
      />
      {column && (
        <div className="project-actions">
          <Button
            variant="secondary"
            disabled={busy || !canMoveLeft}
            onClick={() => void run(() => onReorder(-1))}
          >
            Move left
          </Button>
          <Button
            variant="secondary"
            disabled={busy || !canMoveRight}
            onClick={() => void run(() => onReorder(1))}
          >
            Move right
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <footer className="project-actions">
        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || !title.trim()}>
          Save column
        </Button>
      </footer>
      {column && (
        <div className="project-danger">
          <p>
            Deleting this column permanently deletes its tasks, including archived tasks, checklists
            and label assignments.
          </p>
          {confirm ? (
            <div className="project-actions">
              <Button variant="danger" disabled={busy} onClick={() => void run(onDelete)}>
                Delete column and tasks
              </Button>
              <Button variant="ghost" disabled={busy} onClick={() => setConfirm(false)}>
                Keep column
              </Button>
            </div>
          ) : (
            <Button variant="ghost" disabled={busy} onClick={() => setConfirm(true)}>
              Delete column…
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
