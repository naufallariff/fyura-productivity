"use client";
import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { requestJson } from "@/client/http";
import { getWeeklyBootstrap, type WeeklyBootstrapPayload } from "@/client/weekly-scheduler";
import { PageHeading } from "@/components/foundation/page-heading";
import { Button } from "@/components/ui/button";
import { Dialog, type DialogOrigin } from "@/components/ui/dialog";
import { PocketNote } from "./pocket-note";
import { DayAgenda } from "./day-agenda";
import { Panel } from "@/components/ui/panel";
import { useDailyBrowserState } from "@/client/use-daily-browser-state";
import { shiftDate } from "@/shared/daily-tracker/model";
import {
  WEEKDAYS,
  overlappingEntryIds,
  type scheduleInput,
  type ScheduleEntry,
} from "@/shared/weekly-scheduler/model";
import { EntryEditor } from "./entry-editor";

const EMPTY_ENTRIES: ScheduleEntry[] = [];

export function ScheduleView({
  userId,
  timezone,
  referenceEntries,
  initialData,
}: {
  userId?: string;
  timezone: string;
  referenceEntries?: ScheduleEntry[];
  initialData?: WeeklyBootstrapPayload;
}) {
  const preview = referenceEntries !== undefined;
  const browser = useDailyBrowserState(userId ?? "weekly-preview", timezone);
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
  const weekDateForDay = (weekdayNum: number) =>
    browser.state ? shiftDate(browser.state.week, weekdayNum - 1) : "";
  const checkedIdsForDay = (weekdayNum: number) => {
    const dayDate = weekDateForDay(weekdayNum);
    if (!dayDate || !browser.state) return new Set<string>();
    const set = new Set<string>();
    for (const entry of entries) {
      if (entry.weekday === weekdayNum && browser.state.checks[`${dayDate}:${entry.id}`]) {
        set.add(entry.id);
      }
    }
    return set;
  };
  const weeklyCheckedTotal = browser.state
    ? entries.filter((entry) => {
        const dayDate = weekDateForDay(entry.weekday);
        return dayDate ? Boolean(browser.state?.checks[`${dayDate}:${entry.id}`]) : false;
      }).length
    : 0;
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
  const [busy, setBusy] = useState(false);
  const mutationLock = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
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
    queryClient.setQueryData<WeeklyBootstrapPayload>(
      ["weekly-scheduler", "bootstrap"],
      (current) =>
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
    setBusy(true);
    setMessage("Saving schedule entry…");
    try {
      const saved = await requestJson<ScheduleEntry>(
        `/api/v1/weekly-schedule${id ? `/${id}` : ""}`,
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify(input),
        },
      );
      queryClient.setQueryData<WeeklyBootstrapPayload>(
        ["weekly-scheduler", "bootstrap"],
        (current) =>
          current
            ? {
                ...current,
                entries: current.entries.map((item) => (item.id === tempId ? saved : item)),
              }
            : current,
      );
      void queryClient.invalidateQueries({ queryKey: ["daily-tracker"] });
      setMessage("Schedule updated.");
    } catch (error) {
      if (previousSnapshot) {
        queryClient.setQueryData(["weekly-scheduler", "bootstrap"], previousSnapshot);
      }
      setMessage(error instanceof Error ? error.message : "Unable to save schedule entry.");
      throw error;
    } finally {
      setBusy(false);
      mutationLock.current = false;
    }
  }
  async function remove() {
    if (!deleting || mutationLock.current) return;
    mutationLock.current = true;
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
    queryClient.setQueryData<WeeklyBootstrapPayload>(
      ["weekly-scheduler", "bootstrap"],
      (current) =>
        current
          ? { ...current, entries: current.entries.filter((item) => item.id !== targetId) }
          : current,
    );
    setDeleting(null);
    setBusy(true);
    setMessage("Removing schedule entry…");
    try {
      await requestJson(`/api/v1/weekly-schedule/${targetId}`, { method: "DELETE" });
      void queryClient.invalidateQueries({ queryKey: ["daily-tracker"] });
      setMessage("Schedule updated.");
    } catch (error) {
      if (previousSnapshot) {
        queryClient.setQueryData(["weekly-scheduler", "bootstrap"], previousSnapshot);
      }
      setMessage(error instanceof Error ? error.message : "Unable to remove entry.");
    } finally {
      setBusy(false);
      mutationLock.current = false;
    }
  }
  return (
    <section
      className="weekly-workspace"
      aria-label={preview ? "Weekly schedule reference preview" : "Weekly scheduler"}
    >
      <PageHeading
        eyebrow={preview ? "Reference preview" : "Productivity"}
        title="Weekly scheduler"
        description={`${entries.length} entries · ${new Set(entries.map((item) => item.weekday)).size}/7 days active`}
      />
      {preview && (
        <p className="field-hint">
          Reference preview · edits are temporary and never change your account.
        </p>
      )}
      <div className="weekly-action-bar">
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
        <Button disabled={loading || !!loadError} onClick={() => setEditor({ weekday: day || 1 })}>
          <Plus size={17} aria-hidden="true" />
          Add entry
        </Button>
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
          <div className="desk-jemuran-board">
            <div className="jemuran-row">
              <div className="jemuran-rail" aria-hidden="true">
                <div className="jemuran-eyelet" />
                <div className="jemuran-twine" />
                <div className="jemuran-eyelet" />
              </div>
              <div className="jemuran-grid">
                {WEEKDAYS.slice(0, 4).map((label, index) => {
                  const weekdayNum = index + 1;
                  const dayDate = weekDateForDay(weekdayNum);
                  return (
                    <PocketNote
                      key={label}
                      weekday={weekdayNum}
                      entries={entries}
                      categories={categories}
                      overlaps={overlaps}
                      checkedIds={checkedIdsForDay(weekdayNum)}
                      dimmed={day !== 0 && day !== weekdayNum}
                      onQuickAdd={(weekday) => setEditor({ weekday })}
                      onToggleEntry={
                        !preview && dayDate
                          ? (entryId) => browser.toggle(dayDate, entryId)
                          : undefined
                      }
                      onOpen={(weekday, bounds) => {
                        setFocusedDay(weekday);
                        setOrigin(bounds);
                        setDayOpen(true);
                      }}
                    />
                  );
                })}
              </div>
            </div>
            <div className="jemuran-row">
              <div className="jemuran-rail" aria-hidden="true">
                <div className="jemuran-eyelet" />
                <div className="jemuran-twine" />
                <div className="jemuran-eyelet" />
              </div>
              <div className="jemuran-grid">
                {WEEKDAYS.slice(4).map((label, offset) => {
                  const index = offset + 4;
                  const weekdayNum = index + 1;
                  const dayDate = weekDateForDay(weekdayNum);
                  return (
                    <PocketNote
                      key={label}
                      weekday={weekdayNum}
                      entries={entries}
                      categories={categories}
                      overlaps={overlaps}
                      checkedIds={checkedIdsForDay(weekdayNum)}
                      dimmed={day !== 0 && day !== weekdayNum}
                      onQuickAdd={(weekday) => setEditor({ weekday })}
                      onToggleEntry={
                        !preview && dayDate
                          ? (entryId) => browser.toggle(dayDate, entryId)
                          : undefined
                      }
                      onOpen={(weekday, bounds) => {
                        setFocusedDay(weekday);
                        setOrigin(bounds);
                        setDayOpen(true);
                      }}
                    />
                  );
                })}
                <article
                  className="weekly-note hanging-note-wrapper weekly-rhythm-wrapper"
                  aria-label="Weekly rhythm summary"
                >
                  <div className="clothespin-clip" aria-hidden="true">
                    <span className="clothespin-top-prong" />
                    <span className="clothespin-spring" />
                    <span className="clothespin-jaw" />
                  </div>
                  <div className="desk-note-card weekly-rhythm-card">
                    <span className="desk-tape" aria-hidden="true" />
                    <div className="weekly-rhythm-head">
                      <strong>Weekly Rhythm</strong>
                      <span className="weekly-rhythm-badge">WEEKLY</span>
                    </div>
                    <dl className="weekly-rhythm-stats">
                      <div>
                        <dt>Active blocks</dt>
                        <dd>{entries.length}</dd>
                      </div>
                      <div>
                        <dt>Active days</dt>
                        <dd>{new Set(entries.map((item) => item.weekday)).size}/7</dd>
                      </div>
                      <div>
                        <dt>Checked this week</dt>
                        <dd>
                          {weeklyCheckedTotal}/{entries.length}
                        </dd>
                      </div>
                      <div>
                        <dt>Overlap alerts</dt>
                        <dd>{overlaps.size}</dd>
                      </div>
                    </dl>
                    <div className="weekly-note-footer-bar">
                      <span className="weekly-rhythm-hint">Recurring plan</span>
                      <button
                        type="button"
                        className="weekly-note-add"
                        onClick={() => setEditor({ weekday: day || 1 })}
                      >
                        <Plus size={12} aria-hidden="true" />
                        Add
                      </button>
                    </div>
                  </div>
                </article>
              </div>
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
