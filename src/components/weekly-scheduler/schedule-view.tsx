"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarRange, Plus, Pencil, Trash2, TriangleAlert } from "lucide-react";
import { requestJson } from "@/client/http";
import { listScheduleResource } from "@/client/weekly-scheduler";
import { PageHeading } from "@/components/foundation/page-heading";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Panel } from "@/components/ui/panel";
import {
  clock,
  plainScheduleTitle,
  findOverlaps,
  WEEKDAYS,
  type scheduleInput,
  type ScheduleCategory,
  type ScheduleEntry,
} from "@/shared/weekly-scheduler/model";
import { EntryEditor } from "./entry-editor";

export function ScheduleView({
  timezone,
  referenceEntries,
}: {
  timezone: string;
  referenceEntries?: ScheduleEntry[];
}) {
  const preview = referenceEntries !== undefined;
  const [entries, setEntries] = useState<ScheduleEntry[]>(referenceEntries ?? []);
  const [categories, setCategories] = useState<ScheduleCategory[]>([]);
  const [loading, setLoading] = useState(!preview);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [day, setDay] = useState(0);
  const [editor, setEditor] = useState<{ entry?: ScheduleEntry; weekday: number } | null>(null);
  const [deleting, setDeleting] = useState<ScheduleEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const mutationLock = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");
  useEffect(() => {
    if (preview) return;
    const controller = new AbortController();
    Promise.all([
      listScheduleResource<ScheduleEntry>("weekly-schedule", controller.signal),
      listScheduleResource<ScheduleCategory>("categories", controller.signal),
    ])
      .then(([schedule, metadata]) => {
        if (!controller.signal.aborted) {
          setEntries(schedule);
          setCategories(metadata);
          setLoadError("");
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setLoadError(error instanceof Error ? error.message : "Unable to load your week.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [preview, retry]);
  async function save(input: ReturnType<typeof scheduleInput>) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    setBusy(true);
    try {
      const id = editor?.entry?.id;
      const saved = preview
        ? { ...input, id: id ?? crypto.randomUUID() }
        : await requestJson<ScheduleEntry>(`/api/v1/weekly-schedule${id ? `/${id}` : ""}`, {
            method: id ? "PATCH" : "POST",
            body: JSON.stringify(input),
          });
      setEntries((before) =>
        id ? before.map((item) => (item.id === id ? saved : item)) : [...before, saved],
      );
      setEditor(null);
      setMessage(preview ? "Preview updated. No database changes." : "Schedule entry saved.");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }
  async function remove() {
    if (!deleting || mutationLock.current) return;
    mutationLock.current = true;
    setBusy(true);
    setDeleteError("");
    try {
      if (!preview)
        await requestJson(`/api/v1/weekly-schedule/${deleting.id}`, { method: "DELETE" });
      setEntries((before) => before.filter((item) => item.id !== deleting.id));
      setDeleting(null);
      setMessage(preview ? "Preview updated. No database changes." : "Schedule entry removed.");
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Unable to remove entry.");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }
  return (
    <section
      className="weekly-workspace"
      aria-label={preview ? "Weekly schedule reference preview" : "Weekly scheduler"}
    >
      <PageHeading
        eyebrow={preview ? "REFERENCE PREVIEW" : "YOUR WEEK, YOUR RHYTHM"}
        title="Weekly scheduler"
        description="Make space for what matters. One week, a rhythm of your own."
        action={
          <Button
            disabled={loading || !!loadError}
            onClick={() => setEditor({ weekday: day || 1 })}
          >
            <Plus size={17} aria-hidden="true" />
            Add entry
          </Button>
        }
      />
      <div className="weekly-intro">
        <Panel tone="pink" className="weekly-rhythm">
          <CalendarRange size={28} aria-hidden="true" />
          <div>
            <h2>
              A little structure.
              <br />
              Room to live.
            </h2>
            <p>Your recurring week, with space for every kind of day.</p>
          </div>
        </Panel>
        <Panel className="weekly-context">
          <span className="eyebrow">RECURRING WEEK</span>
          <h2>
            {loading
              ? "Loading your rhythm…"
              : loadError
                ? "Your week is unavailable"
                : `${entries.length} planned entries`}
          </h2>
          <p>Local time · {timezone}</p>
          <p>
            {preview
              ? "Archived reference data. Edits here are temporary and never saved to your account."
              : "This plan repeats each week. Record what actually happened in Daily Tracker time blocks."}
          </p>
        </Panel>
      </div>
      <div className="weekly-toolbar" role="group" aria-label="Show weekdays">
        {["All days", ...WEEKDAYS].map((label, index) => (
          <button
            type="button"
            key={label}
            aria-pressed={day === index}
            onClick={() => setDay(index)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="weekly-status" role="status">
        {message || (loading ? "Loading schedule and categories…" : "")}
      </p>
      {loadError ? (
        <Panel>
          <p role="alert">{loadError}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setLoading(true);
              setLoadError("");
              setRetry((value) => value + 1);
            }}
          >
            Try again
          </Button>
        </Panel>
      ) : (
        !loading && (
          <div className="weekly-days">
            {WEEKDAYS.map((label, index) => {
              const weekday = index + 1;
              if (day && day !== weekday) return null;
              const daily = entries
                .filter((item) => item.weekday === weekday)
                .sort((a, b) => a.startMinute - b.startMinute || a.id.localeCompare(b.id));
              return (
                <Panel key={label} className="weekly-day">
                  <header className="weekly-day-heading">
                    <div>
                      <span className="eyebrow">{String(weekday).padStart(2, "0")}</span>
                      <h2>{label}</h2>
                    </div>
                    <IconButton
                      label={`Add entry on ${label}`}
                      onClick={() => setEditor({ weekday })}
                    >
                      <Plus size={18} />
                    </IconButton>
                  </header>
                  {daily.length === 0 ? (
                    <p className="weekly-empty">
                      A little breathing room.
                      <br />
                      Add your first entry for {label}.
                    </p>
                  ) : (
                    <ol className="weekly-entries">
                      {daily.map((item) => {
                        const overlap = findOverlaps(item, entries).length > 0;
                        const category = categories.find(
                          (category) => category.id === item.categoryId,
                        );
                        return (
                          <li key={item.id}>
                            <div className="weekly-entry-time">
                              {clock(item.startMinute)} — {clock(item.endMinute)}
                              {item.endDayOffset === 1 && <span> +1 day</span>}
                            </div>
                            <h3>{plainScheduleTitle(item.title)}</h3>
                            {category && (
                              <p className="weekly-category">
                                {category.name}
                                {category.archivedAt ? " · archived" : ""}
                              </p>
                            )}
                            {overlap && (
                              <p className="weekly-warning">
                                <TriangleAlert size={14} aria-hidden="true" /> Overlapping time
                              </p>
                            )}
                            <div className="weekly-entry-actions">
                              <IconButton
                                label={`Edit ${item.title} on ${label}`}
                                onClick={() => setEditor({ entry: item, weekday })}
                              >
                                <Pencil size={15} />
                              </IconButton>
                              <IconButton
                                label={`Remove ${item.title} on ${label}`}
                                onClick={() => {
                                  setDeleteError("");
                                  setDeleting(item);
                                }}
                              >
                                <Trash2 size={15} />
                              </IconButton>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  <Button
                    variant="ghost"
                    className="weekly-add"
                    onClick={() => setEditor({ weekday })}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Add entry
                  </Button>
                </Panel>
              );
            })}
          </div>
        )
      )}
      <Dialog
        open={!!editor}
        onClose={() => {
          if (!busy) setEditor(null);
        }}
        title={editor?.entry ? "Edit schedule entry" : "Add schedule entry"}
        initialFocusRef={titleRef}
      >
        {editor && (
          <EntryEditor
            entry={editor.entry}
            weekday={editor.weekday}
            entries={entries}
            categories={categories}
            busy={busy}
            titleRef={titleRef}
            onSave={save}
            onCancel={() => setEditor(null)}
          />
        )}
      </Dialog>
      <Dialog
        open={!!deleting}
        onClose={() => {
          if (!busy) setDeleting(null);
        }}
        title="Remove schedule entry?"
      >
        <p className="dialog-subtitle">
          Remove “{deleting?.title}” from your recurring week? Recorded time blocks stay separate.
        </p>
        {deleteError && (
          <p className="field-error" role="alert">
            {deleteError}
          </p>
        )}
        <div className="dialog-actions">
          <Button variant="secondary" disabled={busy} onClick={() => setDeleting(null)}>
            Keep entry
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => void remove()}>
            {busy ? "Removing…" : "Remove entry"}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
