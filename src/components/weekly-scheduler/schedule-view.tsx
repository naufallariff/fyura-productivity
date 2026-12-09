"use client";
import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { requestJson } from "@/client/http";
import { getWeeklyBootstrap, type WeeklyBootstrapPayload } from "@/client/weekly-scheduler";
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
  type ScheduleEntry,
} from "@/shared/weekly-scheduler/model";
import { EntryEditor } from "./entry-editor";

const EMPTY_ENTRIES: ScheduleEntry[] = [];

export function ScheduleView({
  timezone,
  referenceEntries,
  initialData,
}: {
  timezone: string;
  referenceEntries?: ScheduleEntry[];
  initialData?: WeeklyBootstrapPayload;
}) {
  const preview = referenceEntries !== undefined;
  const queryClient = useQueryClient();
  const [previewEntries, setPreviewEntries] = useState<ScheduleEntry[]>(referenceEntries ?? []);
  const weeklyQuery = useQuery({
    queryKey: ["weekly-scheduler", "bootstrap"],
    queryFn: ({ signal }) => getWeeklyBootstrap(signal),
    initialData,
    enabled: !preview,
  });

  const entries = useMemo(
    () => (preview ? previewEntries : (weeklyQuery.data?.entries ?? EMPTY_ENTRIES)),
    [preview, previewEntries, weeklyQuery.data?.entries],
  );
  const categories = preview ? [] : (weeklyQuery.data?.categories ?? []);
  const overlaps = useMemo(() => overlappingEntryIds(entries), [entries]);
  const loading = !preview && weeklyQuery.isLoading && !weeklyQuery.data;
  const loadError =
    !preview && weeklyQuery.isError
      ? weeklyQuery.error instanceof Error
        ? weeklyQuery.error.message
        : "Unable to load your week."
      : "";
  const [day, setDay] = useState(0);
  const [focusedDay, setFocusedDay] = useState(1);
  const [dayOpen, setDayOpen] = useState(false);
  const [origin, setOrigin] = useState<DialogOrigin>();
  const [editor, setEditor] = useState<{ entry?: ScheduleEntry; weekday: number } | null>(null);
  const [deleting, setDeleting] = useState<ScheduleEntry | null>(null);
  const [busy] = useState(false);
  const mutationLock = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");
  async function save(input: ReturnType<typeof scheduleInput>) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    const id = editor?.entry?.id;
    const tempId = id ?? crypto.randomUUID();
    const optimistic: ScheduleEntry = { ...input, id: tempId };
    if (preview) {
      setPreviewEntries((before) =>
        id ? before.map((item) => (item.id === id ? optimistic : item)) : [...before, optimistic],
      );
      setEditor(null);
      setMessage("Preview updated. No database changes.");
      mutationLock.current = false;
      return;
    }
    const previousSnapshot = queryClient.getQueryData<WeeklyBootstrapPayload>([
      "weekly-scheduler",
      "bootstrap",
    ]);
    queryClient.setQueryData<WeeklyBootstrapPayload>(["weekly-scheduler", "bootstrap"], (current) =>
      current
        ? {
            ...current,
            entries: id
              ? current.entries.map((item) => (item.id === id ? optimistic : item))
              : [...current.entries, optimistic],
          }
        : current,
    );
    setEditor(null);
    setMessage("Schedule entry saved.");
    try {
      const saved = await requestJson<ScheduleEntry>(`/api/v1/weekly-schedule${id ? `/${id}` : ""}`, {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(input),
      });
      queryClient.setQueryData<WeeklyBootstrapPayload>(["weekly-scheduler", "bootstrap"], (current) =>
        current
          ? {
              ...current,
              entries: current.entries.map((item) => (item.id === tempId ? saved : item)),
            }
          : current,
      );
      void queryClient.invalidateQueries({ queryKey: ["daily-tracker"] });
    } catch (error) {
      if (previousSnapshot) {
        queryClient.setQueryData(["weekly-scheduler", "bootstrap"], previousSnapshot);
      }
      setMessage(error instanceof Error ? error.message : "Unable to save schedule entry.");
      throw error;
    } finally {
      mutationLock.current = false;
    }
  }
  async function remove() {
    if (!deleting || mutationLock.current) return;
    mutationLock.current = true;
    setDeleteError("");
    const targetId = deleting.id;
    if (preview) {
      setPreviewEntries((before) => before.filter((item) => item.id !== targetId));
      setDeleting(null);
      setMessage("Preview updated. No database changes.");
      mutationLock.current = false;
      return;
    }
    const previousSnapshot = queryClient.getQueryData<WeeklyBootstrapPayload>([
      "weekly-scheduler",
      "bootstrap",
    ]);
    queryClient.setQueryData<WeeklyBootstrapPayload>(["weekly-scheduler", "bootstrap"], (current) =>
      current
        ? { ...current, entries: current.entries.filter((item) => item.id !== targetId) }
        : current,
    );
    setDeleting(null);
    setMessage("Schedule entry removed.");
    try {
      await requestJson(`/api/v1/weekly-schedule/${targetId}`, { method: "DELETE" });
      void queryClient.invalidateQueries({ queryKey: ["daily-tracker"] });
    } catch (error) {
      if (previousSnapshot) {
        queryClient.setQueryData(["weekly-scheduler", "bootstrap"], previousSnapshot);
      }
      setDeleteError(error instanceof Error ? error.message : "Unable to remove entry.");
    } finally {
      mutationLock.current = false;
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
          <span className="eyebrow">WEEKLY RHYTHM</span>
          <h2>
            Shape the week
            <br />
            before it shapes you.
          </h2>
          <p>Seven open notes for a steady baseline you can adjust anytime.</p>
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
              void queryClient.invalidateQueries({ queryKey: ["weekly-scheduler", "bootstrap"] });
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
