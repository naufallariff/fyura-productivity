"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { requestJson } from "@/client/http";
import { listScheduleResource } from "@/client/weekly-scheduler";
import { PageHeading } from "@/components/foundation/page-heading";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { Button } from "@/components/ui/button";
import { Dialog, type DialogOrigin } from "@/components/ui/dialog";
import { PocketNote } from "./pocket-note";
import { DayAgenda } from "./day-agenda";
import { Panel } from "@/components/ui/panel";
import {
  WEEKDAYS,
  overlappingEntryIds,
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
  const overlaps = useMemo(() => overlappingEntryIds(entries), [entries]);
  const [loading, setLoading] = useState(!preview);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [day, setDay] = useState(0);
  const [focusedDay, setFocusedDay] = useState(1);
  const [dayOpen, setDayOpen] = useState(false);
  const [origin, setOrigin] = useState<DialogOrigin>();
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
      <Panel tone="ink" className="weekly-intro">
        <HeroOrbits variant="weekly" />
        <div>
          <span className="eyebrow">RECURRING BASELINE</span>
          <h2>Seven pocket notes for your weekly rhythm.</h2>
          <p>
            Each day holds its own independent time ranges. Click any note to open the full day or
            fold cards you do not need right now.
          </p>
        </div>
        <div className="weekly-intro-stats" aria-label="Weekly summary">
          <span className="weekly-intro-pill">{entries.length} total entries</span>
          <span className="weekly-intro-pill">
            {new Set(entries.map((item) => item.weekday)).size}/7 days active
          </span>
        </div>
      </Panel>
      <div className="weekly-caption">
        <span>One week. Plenty of possibilities.</span>
        <span>Local time · {timezone}</span>
      </div>
      {preview && (
        <p className="field-hint">
          Reference preview · edits are temporary and never change your account.
        </p>
      )}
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
          <div className="weekly-clothesline" data-filtered={day !== 0}>
            {["first", "second", "third", "fourth"].map((row) => (
              <svg
                key={row}
                className={`weekly-cord weekly-cord--${row}`}
                viewBox="0 0 1200 90"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M-20 12 Q600 130 1220 12" />
              </svg>
            ))}
            <div className="weekly-days">
              {WEEKDAYS.map(
                (label, index) =>
                  (!day || day === index + 1) && (
                    <PocketNote
                      key={label}
                      weekday={index + 1}
                      entries={entries}
                      categories={categories}
                      overlaps={overlaps}
                      onOpen={(weekday, bounds) => {
                        setFocusedDay(weekday);
                        setOrigin(bounds);
                        setDayOpen(true);
                      }}
                    />
                  ),
              )}
            </div>
          </div>
        )
      )}
      <Dialog
        open={dayOpen}
        onClose={() => setDayOpen(false)}
        title={WEEKDAYS[focusedDay - 1]!}
        className="weekly-day-dialog"
        origin={origin}
      >
        <p className="dialog-subtitle">Your recurring day · {timezone}</p>
        <div
          className="weekly-full-day"
          tabIndex={0}
          role="region"
          aria-label={`${WEEKDAYS[focusedDay - 1]} full schedule`}
        >
          <DayAgenda
            weekday={focusedDay}
            entries={entries}
            categories={categories}
            overlaps={overlaps}
            onEdit={(entry) => setEditor({ entry, weekday: entry.weekday })}
            onRemove={(entry) => {
              setDeleteError("");
              setDeleting(entry);
            }}
          />
        </div>
        <div className="dialog-actions">
          <Button onClick={() => setEditor({ weekday: focusedDay })}>
            <Plus size={16} aria-hidden="true" />
            Add entry
          </Button>
        </div>
      </Dialog>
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
