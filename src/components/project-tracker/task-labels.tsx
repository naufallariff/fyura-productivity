"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { requestJson } from "@/client/http";
import { writeProjectResource } from "@/client/project-tracker";
import type { ProjectTask, ProjectLabel } from "@/shared/project-tracker/model";
import type { EnqueueOptimistic } from "./use-project-workspace";

export function TaskLabels({
  task,
  labels,
  busy,
  enqueueOptimistic,
}: {
  task: ProjectTask;
  labels: ProjectLabel[];
  busy: boolean;
  enqueueOptimistic: EnqueueOptimistic;
}) {
  const [assigned, setAssigned] = useState<string[] | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6842F5");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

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

  function toggle(labelId: string) {
    if (!assigned) return;
    const selected = assigned.includes(labelId);
    const prev = assigned;
    setAssigned(selected ? prev.filter((id) => id !== labelId) : [...prev, labelId]);
    setError("");
    void requestJson(`/api/v1/project-tasks/${task.id}/labels/${labelId}`, {
      method: selected ? "DELETE" : "PUT",
    }).catch((failure: Error) => {
      setAssigned(prev);
      setError(failure.message || "Unable to change label.");
    });
  }

  function create(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setError("");
    if (editing) {
      const targetId = editing;
      const targetColor = color;
      setName("");
      setEditing(null);
      void enqueueOptimistic(
        (current) => ({
          ...current,
          labels: current.labels.map((label) =>
            label.id === targetId ? { ...label, name: trimmed, color: targetColor } : label,
          ),
        }),
        () =>
          writeProjectResource<ProjectLabel>(
            "project-labels",
            "PATCH",
            { name: trimmed, color: targetColor },
            targetId,
          ),
      ).catch((failure: Error) => setError(failure.message));
      return;
    }

    const tempId = crypto.randomUUID();
    const targetColor = color;
    setName("");
    void enqueueOptimistic(
      (current) => ({
        ...current,
        labels: [
          ...current.labels,
          { id: tempId, projectId: task.projectId, name: trimmed, color: targetColor },
        ],
      }),
      () =>
        writeProjectResource<ProjectLabel>("project-labels", "POST", {
          projectId: task.projectId,
          name: trimmed,
          color: targetColor,
        }),
      (saved, current) => ({
        ...current,
        labels: current.labels.map((label) => (label.id === tempId ? saved : label)),
      }),
    ).catch((failure: Error) => setError(failure.message));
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
                onChange={() => toggle(label.id)}
              />
              <span className="project-color-dot" style={{ background: label.color }} />
              {label.name}
            </label>
            <div className="project-row-icons">
              <IconButton
                label={`Edit ${label.name}`}
                disabled={busy}
                onClick={() => {
                  setEditing(label.id);
                  setName(label.name);
                  setColor(label.color);
                  setConfirmDelete(null);
                }}
              >
                <Pencil size={14} />
              </IconButton>
              {confirmDelete === label.id ? (
                <div className="project-label-confirm">
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => {
                      const targetId = label.id;
                      setAssigned((current) => current?.filter((id) => id !== targetId) ?? null);
                      setConfirmDelete(null);
                      if (editing === targetId) {
                        setEditing(null);
                        setName("");
                      }
                      void enqueueOptimistic(
                        (current) => ({
                          ...current,
                          labels: current.labels.filter((row) => row.id !== targetId),
                        }),
                        () => writeProjectResource("project-labels", "DELETE", undefined, targetId),
                      ).catch((failure: Error) => setError(failure.message));
                    }}
                  >
                    Remove
                  </Button>
                  <Button variant="ghost" disabled={busy} onClick={() => setConfirmDelete(null)}>
                    Keep
                  </Button>
                </div>
              ) : (
                <IconButton
                  label={`Delete ${label.name}`}
                  disabled={busy}
                  onClick={() => setConfirmDelete(label.id)}
                >
                  <Trash2 size={14} />
                </IconButton>
              )}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={create} className="project-inline-form">
        <Input
          id="label-name"
          aria-label={editing ? "Edit board label" : "New board label"}
          placeholder={editing ? "Edit label..." : "New label..."}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={40}
          required
          disabled={busy}
        />
        <Input
          id="label-color"
          aria-label="Label color"
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          disabled={busy}
        />
        <Button type="submit" disabled={busy || !name.trim()}>
          {editing ? "Save" : "Add"}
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
