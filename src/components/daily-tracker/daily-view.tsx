"use client";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Tags,
  Clock3,
  ArrowUpRight,
} from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { requestJson } from "@/client/http";
import { listScheduleResource } from "@/client/weekly-scheduler";
import { getTimeSummary, listTimeBlocks } from "@/client/daily-tracker";
import {
  dayRange,
  durationLabel,
  EMPTY_SUMMARY,
  localDate,
  localClock,
  shiftDate,
  type ActivityCategory,
  type TimeBlock,
  type TimeSummary,
} from "@/shared/daily-tracker/model";
import type { ScheduleEntry } from "@/shared/weekly-scheduler/model";
import { TimeCalendar, type CalendarSelection } from "./time-calendar";
import { BlockEditor, type BlockInput } from "./block-editor";
import { CategoryEditor, type CategoryInput } from "./category-editor";
import { MiniCalendar } from "./mini-calendar";
import { LocalWidgets } from "./local-widgets";
import "./daily.css";

export function DailyView({
  userId,
  timezone,
  initialDate,
}: {
  userId: string;
  timezone: string;
  initialDate: string;
}) {
  const [date, setDate] = useState(initialDate);
  const [today, setToday] = useState(initialDate);
  const [categories, setCategories] = useState<ActivityCategory[]>([]);
  const [entries, setEntries] = useState<ScheduleEntry[]>([]);
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [summary, setSummary] = useState<TimeSummary>(EMPTY_SUMMARY);
  const [previous, setPrevious] = useState<TimeSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [metadataLoading, setMetadataLoading] = useState(true);
  const [error, setError] = useState("");
  const [metadataError, setMetadataError] = useState("");
  const [revision, setRevision] = useState(0);
  const [metadataRevision, setMetadataRevision] = useState(0);
  const [selection, setSelection] = useState<CalendarSelection | null>(null);
  const [categoryEditor, setCategoryEditor] = useState<{
    category?: ActivityCategory;
    onCreated?: (id: string) => void;
  } | null>(null);
  const [managerOpen, setManagerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listScheduleResource<ActivityCategory>("categories", controller.signal),
      listScheduleResource<ScheduleEntry>("weekly-schedule", controller.signal),
    ])
      .then(([categories, entries]) => {
        if (!controller.signal.aborted) {
          setCategories(
            categories.sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)),
          );
          setEntries(entries);
          setMetadataError("");
        }
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setMetadataError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setMetadataLoading(false);
      });
    return () => controller.abort();
  }, [metadataRevision]);
  useEffect(() => {
    const controller = new AbortController();
    const range = dayRange(date, timezone);
    Promise.all([
      listTimeBlocks(range, controller.signal),
      getTimeSummary(range, controller.signal),
      getTimeSummary(dayRange(shiftDate(date, -1), timezone), controller.signal),
    ])
      .then(([blocks, current, previous]) => {
        if (!controller.signal.aborted) {
          setBlocks(blocks);
          setSummary(current);
          setPrevious(previous);
          setError("");
        }
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [date, timezone, revision]);
  useEffect(() => {
    const refresh = () => {
      setToday(localDate(new Date(), timezone));
      setRevision((value) => value + 1);
    };
    const interval = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, [timezone]);
  function selectDate(next: string) {
    if (!next || next === date) return;
    setLoading(true);
    setDate(next);
  }
  function addBlock() {
    const range = dayRange(date, timezone);
    const start = Math.max(
      Date.parse(range.from),
      Math.min(Date.now() - 3600000, Date.parse(range.until) - 3600000),
    );
    setSelection({
      startedAt: new Date(Math.floor(start / 900000) * 900000).toISOString(),
      endedAt: new Date(Math.floor(start / 900000) * 900000 + 3600000).toISOString(),
    });
  }
  async function saveBlock(input: BlockInput) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const id = selection?.block?.id;
      await requestJson(`/api/v1/time-blocks${id ? `/${id}` : ""}`, {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(input),
      });
      setSelection(null);
      setLoading(true);
      setRevision((value) => value + 1);
      setMessage("Time block saved.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function deleteBlock() {
    if (lock.current || !selection?.block) return;
    lock.current = true;
    setBusy(true);
    try {
      await requestJson(`/api/v1/time-blocks/${selection.block.id}`, { method: "DELETE" });
      setSelection(null);
      setLoading(true);
      setRevision((value) => value + 1);
      setMessage("Time block deleted.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function saveCategory(input: CategoryInput) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const id = categoryEditor?.category?.id;
      const saved = await requestJson<ActivityCategory>(`/api/v1/categories${id ? `/${id}` : ""}`, {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(input),
      });
      setCategories((before) =>
        [...before.filter((item) => item.id !== saved.id), saved].sort(
          (a, b) => a.position - b.position || a.name.localeCompare(b.name),
        ),
      );
      categoryEditor?.onCreated?.(saved.id);
      setCategoryEditor(null);
      setRevision((value) => value + 1);
      setMessage("Category saved.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const unavailable = loading || metadataLoading || !!error || !!metadataError;
  const delta = summary.uniqueMinutes - previous.uniqueMinutes;
  const dateLabel = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
  return (
    <section className="daily-workspace" aria-label="Daily tracker">
      <PageHeading
        eyebrow="A LITTLE TIME, WELL SPENT"
        title="Daily tracker"
        description="Make room for your day. See where your time really goes."
        action={
          <Button onClick={addBlock} disabled={unavailable}>
            <Plus size={17} />
            Add time block
          </Button>
        }
      />
      <Panel tone="ink" className="daily-intro">
        <HeroOrbits variant="daily" />
        <div>
          <span className="eyebrow">DAILY TIME LOG</span>
          <h2>{dateLabel}</h2>
          <p>
            Time blocks record what actually happened. Overlapping intervals are never counted
            twice, while weekly agenda checkmarks and timers stay local to this browser.
          </p>
        </div>
        <span className="daily-intro-icon" aria-hidden="true">
          <Clock3 size={34} />
        </span>
      </Panel>
      <div className="daily-toolbar">
        <div className="daily-nav">
          <IconButton label="Previous day" onClick={() => selectDate(shiftDate(date, -1))}>
            <ChevronLeft size={18} />
          </IconButton>
          <Button variant="secondary" onClick={() => selectDate(today)}>
            Today
          </Button>
          <IconButton label="Next day" onClick={() => selectDate(shiftDate(date, 1))}>
            <ChevronRight size={18} />
          </IconButton>
          <label className="sr-only" htmlFor="daily-date">
            Selected date
          </label>
          <Input
            id="daily-date"
            type="date"
            value={date}
            onChange={(event) => selectDate(event.target.value)}
          />
        </div>
        <span className="daily-hint">{timezone}</span>
      </div>
      {(error || metadataError) && (
        <div role="alert" className="notice">
          {error || metadataError}
          <Button
            variant="secondary"
            onClick={() => {
              setLoading(true);
              setMetadataLoading(true);
              setRevision((value) => value + 1);
              setMetadataRevision((value) => value + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
      <div className="daily-metrics" aria-busy={loading}>
        {[
          {
            label: "Unique elapsed time",
            value: durationLabel(summary.uniqueMinutes),
            detail: `${delta >= 0 ? "+" : "−"}${durationLabel(Math.abs(delta))} vs previous day`,
            tone: "lime" as const,
          },
          {
            label: "Focus time",
            value: durationLabel(summary.focusMinutes),
            detail: "Unique time in focus categories",
            tone: "neutral" as const,
          },
          {
            label: "Recorded duration",
            value: durationLabel(summary.recordedMinutes),
            detail: "Summed blocks · overlaps included",
            tone: "neutral" as const,
          },
          {
            label: "Overlapping time",
            value: durationLabel(summary.overlapMinutes),
            detail: "Excluded from unique elapsed time",
            tone: "neutral" as const,
          },
        ].map((metric) => (
          <Panel key={metric.label} tone={metric.tone} className="daily-metric">
            <span>{metric.label}</span>
            <strong>{loading || error ? "—" : metric.value}</strong>
            <small>{loading || error ? "Waiting for recorded time" : metric.detail}</small>
          </Panel>
        ))}
      </div>
      <div className="daily-columns">
        <aside className="daily-left">
          <Panel>
            <MiniCalendar key={date.slice(0, 7)} date={date} today={today} onChange={selectDate} />
          </Panel>
          <Panel title="Time allocation" subtitle="Recorded duration by category" icon={Clock3}>
            {!loading && !error && summary.categories.length ? (
              <ul className="daily-allocation">
                {summary.categories.map((item) => {
                  const category = categories.find((category) => category.id === item.categoryId);
                  return (
                    <li key={item.categoryId}>
                      <span>
                        <i style={{ background: category?.color }} />
                        {category?.name ?? "Category"}
                      </span>
                      <strong>{durationLabel(item.minutes)}</strong>
                      <meter
                        min={0}
                        max={Math.max(1, summary.recordedMinutes)}
                        value={item.minutes}
                        aria-label={category?.name ?? "Category allocation"}
                      />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="daily-hint">
                {loading
                  ? "Loading time allocation…"
                  : "Your recorded activities will appear here."}
              </p>
            )}
            <p className="daily-hint">Category totals include overlapping blocks.</p>
            <Button
              variant="ghost"
              onClick={() => setManagerOpen(true)}
              disabled={metadataLoading || !!metadataError}
            >
              <Tags size={16} />
              Manage categories
            </Button>
          </Panel>
        </aside>
        <Panel
          title={dateLabel}
          subtitle="Your actual time · 15-minute grid"
          icon={CalendarDays}
          className="daily-calendar-panel"
        >
          {loading ? (
            <p role="status" className="daily-empty">
              Loading your day…
            </p>
          ) : error ? (
            <p className="daily-empty">Your day could not be loaded. Try again above.</p>
          ) : (
            <TimeCalendar
              key={date}
              date={date}
              timezone={timezone}
              categories={categories}
              blocks={blocks}
              disabled={unavailable}
              onSelect={(next) => setSelection((current) => current ?? next)}
            />
          )}
        </Panel>
        <LocalWidgets
          userId={userId}
          timezone={timezone}
          date={date}
          entries={metadataError ? [] : entries}
          loading={metadataLoading}
        />
      </div>
      <div className="daily-history-grid">
        <Panel title="Time-block history" subtitle="Actual records for the selected day">
          {loading ? (
            <p role="status">Loading history…</p>
          ) : error ? (
            <p className="daily-hint">History is unavailable.</p>
          ) : blocks.length ? (
            <ul className="daily-history">
              {blocks.map((block) => (
                <li key={block.id}>
                  <button
                    onClick={() =>
                      setSelection({ block, startedAt: block.startedAt, endedAt: block.endedAt })
                    }
                  >
                    <span>
                      <strong>{block.activity}</strong>
                      <small>
                        {categories.find((category) => category.id === block.categoryId)?.name} ·{" "}
                        {localDate(new Date(block.startedAt), timezone)} ·{" "}
                        {localClock(block.startedAt, timezone)} →{" "}
                        {localDate(new Date(block.endedAt), timezone) !== date
                          ? `${localDate(new Date(block.endedAt), timezone)} `
                          : ""}
                        {localClock(block.endedAt, timezone)}
                      </small>
                    </span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                    <span className="sr-only">Edit time block</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="daily-empty">
              <Clock3 size={28} />
              <h3>A fresh page for your time.</h3>
              <p>Drag a range on the calendar or add your first time block.</p>
            </div>
          )}
        </Panel>
        <Panel title="Notes history">
          <span className="soon-tag">Coming soon</span>
          <p className="daily-hint">A place for reflections, when it is ready.</p>
        </Panel>
      </div>
      <p className="sr-only" role="status">
        {message}
      </p>
      <Dialog
        open={!!selection}
        title={selection?.block ? "Edit time block" : "Record your time"}
        onClose={() => {
          if (!busy) setSelection(null);
        }}
      >
        {selection && (
          <BlockEditor
            selection={selection}
            timezone={timezone}
            categories={categories}
            busy={busy}
            onSave={saveBlock}
            onDelete={deleteBlock}
            onCancel={() => setSelection(null)}
            onAddCategory={(onCreated) => setCategoryEditor({ onCreated })}
          />
        )}
      </Dialog>
      <Dialog open={managerOpen} title="Your categories" onClose={() => setManagerOpen(false)}>
        <div className="daily-category-manager">
          <Button onClick={() => setCategoryEditor({})}>
            <Plus size={16} />
            Add new category
          </Button>
          <p className="daily-hint">
            Shared with Weekly scheduler. Edit a category to rename, recolor, change order or focus,
            and archive.
          </p>
          {categories.length ? (
            categories.map((category) => (
              <button
                key={category.id}
                className="daily-category-row"
                onClick={() => setCategoryEditor({ category })}
              >
                <i style={{ background: category.color }} />
                <span>
                  {category.name}
                  <small>
                    {category.isFocus ? "Focus · " : ""}
                    {category.archivedAt ? "Archived · " : ""}Order {category.position}
                  </small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            ))
          ) : (
            <p>No categories yet. Add your first one.</p>
          )}
        </div>
      </Dialog>
      <Dialog
        open={!!categoryEditor}
        title={categoryEditor?.category ? "Edit category" : "Add new category"}
        onClose={() => {
          if (!lock.current) setCategoryEditor(null);
        }}
      >
        {categoryEditor && (
          <CategoryEditor
            key={categoryEditor.category?.id ?? "new"}
            category={categoryEditor.category}
            position={Math.max(0, ...categories.map((category) => category.position + 1))}
            onSave={saveCategory}
            onCancel={() => setCategoryEditor(null)}
          />
        )}
      </Dialog>
    </section>
  );
}
