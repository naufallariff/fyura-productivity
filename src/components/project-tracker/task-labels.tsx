"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { requestJson } from "@/client/http";
import { writeProjectResource } from "@/client/project-tracker";
import type { ProjectTask, ProjectLabel } from "@/shared/project-tracker/model";
import type { Mutate } from "./use-project-workspace";
export function TaskLabels({
  task,
  labels,
  busy,
  mutate,
}: {
  task: ProjectTask;
  labels: ProjectLabel[];
  busy: boolean;
  mutate: Mutate;
}) {
  const [assigned, setAssigned] = useState<string[] | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6842F5");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    requestJson<{ id: string }[]>(`/api/v1/project-tasks/${task.id}/labels`, {
      signal: controller.signal,
    })
      .then((rows) => {
        if (!controller.signal.aborted) setAssigned(rows.map((row) => row.id));
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [task.id]);
  async function toggle(labelId: string) {
    if (lock.current || !assigned) return;
    lock.current = true;
    const selected = assigned.includes(labelId);
    try {
      await mutate(() =>
        requestJson(`/api/v1/project-tasks/${task.id}/labels/${labelId}`, {
          method: selected ? "DELETE" : "PUT",
        }),
      );
      setAssigned((current) =>
        selected ? current!.filter((id) => id !== labelId) : [...current!, labelId],
      );
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to change label.");
    } finally {
      lock.current = false;
    }
  }
  async function create(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    try {
      await mutate(() =>
        writeProjectResource(
          "project-labels",
          editing ? "PATCH" : "POST",
          editing
            ? { name: name.trim(), color }
            : { projectId: task.projectId, name: name.trim(), color },
          editing ?? undefined,
        ),
      );
      setName("");
      setEditing(null);
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to add label.");
    } finally {
      lock.current = false;
    }
  }
  return (
    <section className="project-detail-section">
      <h3>Labels</h3>
      <div className="project-labels">
        {labels.map((label) => (
          <div key={label.id} className="project-label-group">
            <label className="project-label">
              <input
                type="checkbox"
                checked={assigned?.includes(label.id) ?? false}
                disabled={busy || assigned === null}
                onChange={() => void toggle(label.id)}
              />
              <span className="project-color-dot" style={{ background: label.color }} />
              {label.name}
            </label>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setEditing(label.id);
                setName(label.name);
                setColor(label.color);
                setConfirmDelete(null);
              }}
            >
              Edit {label.name}
            </Button>
            {confirmDelete === label.id ? (
              <>
                <span>Remove this label from every task in this board?</span>
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={async () => {
                    if (lock.current) return;
                    lock.current = true;
                    try {
                      await mutate(() =>
                        writeProjectResource("project-labels", "DELETE", undefined, label.id),
                      );
                      setAssigned((current) => current?.filter((id) => id !== label.id) ?? null);
                      setConfirmDelete(null);
                      if (editing === label.id) {
                        setEditing(null);
                        setName("");
                      }
                    } catch (failure) {
                      setError(
                        failure instanceof Error ? failure.message : "Unable to remove label.",
                      );
                    } finally {
                      lock.current = false;
                    }
                  }}
                >
                  Remove label
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => setConfirmDelete(null)}>
                  Keep label
                </Button>
              </>
            ) : (
              <Button variant="ghost" disabled={busy} onClick={() => setConfirmDelete(label.id)}>
                Delete {label.name}…
              </Button>
            )}
          </div>
        ))}
      </div>
      <form onSubmit={create} className="project-inline-form">
        <Field label={editing ? "Edit board label" : "New board label"} htmlFor="label-name">
          <Input
            id="label-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            required
            disabled={busy}
          />
        </Field>
        <Field label="Color" htmlFor="label-color">
          <Input
            id="label-color"
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            disabled={busy}
          />
        </Field>
        <Button type="submit" disabled={busy || !name.trim()}>
          {editing ? "Save label" : "Add label"}
        </Button>
        {editing && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setEditing(null);
              setName("");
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
