"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { ReportBars } from "@/components/ui/report-bars";
import { Panel } from "@/components/ui/panel";
import { Field, Select } from "@/components/ui/field";
import { minuteClock } from "@/shared/daily-tracker/model";
import { summarizeTriggers, type PrivateEntry } from "@/shared/private-room/model";
import {
  HABIT_PERIODS,
  summarizeHabitTimeline,
  type HabitPeriod,
} from "@/shared/private-room/timeline";

const STATUS = {
  clean: "Clean day",
  resisted: "Resisted urge",
  slip: "Slip recorded",
  missing: "No log",
};
const SERIES = [
  { value: "both", label: "Resisted and slips" },
  { value: "resisted", label: "Resisted only" },
  { value: "lapse", label: "Slips only" },
] as const;
type Series = (typeof SERIES)[number]["value"];
type Summary = ReturnType<typeof summarizeHabitTimeline>;
type Day = Summary["days"][number];

const decimal = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
function rateLabel(rate: number | null) {
  if (rate === null) return "—";
  if (rate > 0 && rate < 0.01) return "<0.01";
  return decimal.format(rate);
}

function DayGrid({
  days,
  selected,
  onSelect,
  label,
  describe,
  children,
}: {
  days: readonly Day[];
  selected: string;
  onSelect: (date: string) => void;
  label: string;
  describe?: (day: Day) => string;
  children: (day: Day, index: number) => ReactNode;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = scroll.current;
    if (node) node.scrollLeft = node.scrollWidth;
  }, [days.length]);
  return (
    <div className="habit-chart-scroll" ref={scroll} role="region" tabIndex={0} aria-label={label}>
      <div
        className="habit-day-grid"
        style={{
          minWidth: days.length * 34,
          gridTemplateColumns: "repeat(" + days.length + ", minmax(0, 1fr))",
        }}
      >
        {days.map((day, index) => (
          <button
            type="button"
            key={day.date}
            className="habit-event-day"
            data-status={day.status}
            aria-pressed={selected === day.date}
            aria-label={
              describe
                ? describe(day)
                : day.date +
                  ": " +
                  STATUS[day.status] +
                  (day.status === "missing"
                    ? ""
                    : ", " + day.resisted + " resisted, " + day.slips + " slips")
            }
            onClick={() => onSelect(day.date)}
          >
            {children(day, index)}
            <small>
              {index === 0 || day.date.slice(8) === "01" ? day.date.slice(5) : day.date.slice(8)}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}

function EventBars({
  days,
  selected,
  onSelect,
  series,
}: {
  days: readonly Day[];
  selected: string;
  onSelect: (date: string) => void;
  series: Series;
}) {
  const max = Math.max(1, ...days.flatMap((day) => [day.slips, day.resisted]));
  return (
    <div className="habit-event-chart">
      <div aria-hidden="true" className="habit-event-axis">
        <span>+{max}</span>
        <span>0</span>
        <span>−{max}</span>
      </div>
      <DayGrid
        days={days}
        selected={selected}
        onSelect={onSelect}
        label="Daily counts of resisted urges and slips"
      >
        {(day) => (
          <span className="habit-event-pair" aria-hidden="true">
            <span className="habit-event-half">
              {series !== "lapse" && day.resisted > 0 && (
                <span
                  className="habit-event-bar habit-event-bar--positive"
                  style={{ height: (day.resisted / max) * 100 + "%" }}
                />
              )}
            </span>
            <span className="habit-event-half">
              {series !== "resisted" && day.slips > 0 && (
                <span
                  className="habit-event-bar habit-event-bar--negative"
                  style={{ height: (day.slips / max) * 100 + "%" }}
                />
              )}
            </span>
            {day.status === "missing" && <span className="habit-no-log">·</span>}
            {day.status === "clean" && <span className="habit-clean-marker">✓</span>}
          </span>
        )}
      </DayGrid>
    </div>
  );
}

function PeriodComparison({
  comparison,
  period,
}: {
  comparison: Summary["comparison"];
  period: number;
}) {
  const { current, previous, relativeChange } = comparison;
  const scale = Math.max(current.slipRate ?? 0, previous.slipRate ?? 0, 0.01);
  return (
    <Panel
      title="Period comparison"
      subtitle={"Last " + period + " days vs the preceding " + period}
    >
      <div className="habit-comparison" aria-label="Slips per logged day">
        <strong>
          {rateLabel(current.slipRate)} <small>slips / logged day</small>
        </strong>
        <span
          className="habit-comparison-change"
          data-direction={
            relativeChange === null
              ? "none"
              : relativeChange < 0
                ? "down"
                : relativeChange > 0
                  ? "up"
                  : "none"
          }
        >
          {relativeChange !== null
            ? (relativeChange > 0 ? "+" : "") + decimal.format(relativeChange) + "% vs prior"
            : current.loggedDays && previous.loggedDays
              ? previous.slipEvents + " → " + current.slipEvents + " recorded slips"
              : "Log days in both periods to compare."}
        </span>
        {[
          { label: "Current", stats: current },
          { label: "Prior", stats: previous },
        ].map(({ label, stats }) => (
          <div key={label} className="habit-compare-row">
            <span>
              {label} · {stats.loggedDays}/{period} days logged
            </span>
            <strong>{stats.loggedDays ? stats.slipEvents + " slips" : "No logs"}</strong>
            <div className="habit-compare-track" aria-hidden="true">
              <i style={{ width: ((stats.slipRate ?? 0) / scale) * 100 + "%" }} />
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function DailyDetail({ day }: { day: Day }) {
  return (
    <Panel title="Selected day" subtitle={day.date}>
      <dl className="habit-date-detail habit-report-facts" aria-live="polite">
        <div>
          <dt>Check-in</dt>
          <dd data-status={day.status}>{STATUS[day.status]}</dd>
        </div>
        <div>
          <dt>Resisted / slips</dt>
          <dd>{day.status === "missing" ? "—" : day.resisted + " / " + day.slips}</dd>
        </div>
        <div>
          <dt>Strongest urge</dt>
          <dd>{day.peakIntensity === null ? "—" : day.peakIntensity + "/10"}</dd>
        </div>
        <div>
          <dt>7-day rate without a slip</dt>
          <dd>
            {day.rollingRate === null
              ? "—"
              : day.rollingRate +
                "%" +
                (day.change === null
                  ? ""
                  : " (" + (day.change > 0 ? "+" : "") + day.change + " pp)")}
          </dd>
        </div>
      </dl>
      {day.timedEntries.length ? (
        <>
          <p className="field-hint">
            {day.shortestSlipClockGap === null
              ? "Record two slip times to see how close together they were."
              : "Shortest recorded clock gap between slip entries: " +
                day.shortestSlipClockGap +
                " min."}
          </p>
          <ul className="habit-timed-list" aria-label="Recorded local times">
            {day.timedEntries.map((entry, index) => (
              <li key={index}>
                <time>{minuteClock(entry.minute)}</time>
                <strong data-status={entry.kind === "lapse" ? "slip" : "resisted"}>
                  {entry.kind === "lapse" ? "Slip" : "Resisted"} × {entry.count}
                </strong>
                <span>{entry.intensity === null ? "" : entry.intensity + "/10"}</span>
              </li>
            ))}
          </ul>
          <small className="field-hint">A grouped entry shows its first recorded time.</small>
        </>
      ) : (
        <p className="field-hint">No event times were recorded for this day.</p>
      )}
    </Panel>
  );
}

function ContextReports({
  entries,
  from,
  until,
}: {
  entries: readonly PrivateEntry[];
  from: string;
  until: string;
}) {
  const context = useMemo(
    () =>
      summarizeTriggers(
        entries.filter((entry) => entry.loggedOn >= from && entry.loggedOn <= until),
      ),
    [entries, from, until],
  );
  return (
    <Panel
      className="habit-report-full"
      title="Context patterns"
      subtitle="Common feelings and cues across recorded events in this period"
    >
      <div className="habit-context-grid">
        <div>
          <h4>Feelings</h4>
          {context.topStates.length ? (
            <ReportBars
              label="Feelings by event count"
              format={String}
              rows={context.topStates.map((item) => ({
                label: item.tag.replaceAll("_", " "),
                value: item.count,
                color: "var(--habit-rate)",
              }))}
            />
          ) : (
            <p className="field-hint">No feelings attached to these events.</p>
          )}
        </div>
        <div>
          <h4>Cues</h4>
          {context.topCues.length ? (
            <ReportBars
              label="Cues by event count"
              format={String}
              rows={context.topCues.map((item) => ({
                label: item.cue,
                value: item.count,
                color: "var(--habit-rate)",
              }))}
            />
          ) : (
            <p className="field-hint">No cues attached to these events.</p>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function HabitTimeline({
  entries,
  today,
}: {
  entries: readonly PrivateEntry[];
  today: string;
}) {
  const [period, setPeriod] = useState<HabitPeriod>(14);
  const [series, setSeries] = useState<Series>("both");
  const [selectedDate, setSelectedDate] = useState<string>();
  const periodId = useId();
  const seriesId = useId();
  const report = useMemo(
    () => summarizeHabitTimeline(entries, today, period),
    [entries, today, period],
  );
  const current = report.days.at(-1)!;
  const selected = report.days.find((day) => day.date === selectedDate) ?? current;
  const totals = report.comparison.current;
  return (
    <section className="habit-report" aria-label="Habit reports">
      <header className="habit-report-toolbar">
        <div>
          <h2>Habit reports</h2>
          <p>
            {report.days[0]?.date} to {today}
          </p>
        </div>
        <div className="habit-report-filters" aria-label="Report filters">
          <SlidersHorizontal size={16} aria-hidden="true" />
          <Field label="Period" htmlFor={periodId}>
            <Select
              id={periodId}
              value={String(period)}
              options={HABIT_PERIODS.map((days) => ({
                value: String(days),
                label: days + " days",
              }))}
              onValueChange={(value) => {
                const next = HABIT_PERIODS.find((days) => String(days) === value);
                if (next) setPeriod(next);
              }}
            />
          </Field>
          <Field label="Show events" htmlFor={seriesId}>
            <Select
              id={seriesId}
              value={series}
              options={SERIES.map((item) => ({ ...item }))}
              onValueChange={(value) => {
                const next = SERIES.find((item) => item.value === value);
                if (next) setSeries(next.value);
              }}
            />
          </Field>
        </div>
      </header>
      <div className="habit-report-grid">
        <Panel
          className="habit-report-wide"
          title="Daily events"
          subtitle="Choose a date to inspect its check-in"
        >
          <dl className="habit-metrics">
            <div>
              <dt>Urges resisted</dt>
              <dd data-status="resisted">+{totals.resistedEvents}</dd>
            </div>
            <div>
              <dt>Slips</dt>
              <dd data-status="slip">
                {totals.slipEvents ? "−" : ""}
                {totals.slipEvents}
              </dd>
            </div>
            <div>
              <dt>Days logged</dt>
              <dd>
                {totals.loggedDays}/{period}
              </dd>
            </div>
          </dl>
          {report.logged ? (
            <EventBars
              days={report.days}
              selected={selected.date}
              onSelect={setSelectedDate}
              series={series}
            />
          ) : (
            <p className="field-hint">Add a check-in to start tracking your pattern.</p>
          )}
          <div className="habit-chart-legend">
            <span data-status="resisted">+ Resisted</span>
            <span data-status="slip">− Slip</span>
            <span data-status="clean">✓ Clean day</span>
            <span>· No log</span>
          </div>
        </Panel>
        <PeriodComparison comparison={report.comparison} period={period} />
        <Panel
          className="habit-report-wide"
          title="Days without a slip"
          subtitle="Percentage over the last 7 calendar days, among days with a check-in"
        >
          <dl className="habit-metrics">
            <div>
              <dt>Current 7-day rate</dt>
              <dd>{current.rollingRate === null ? "—" : current.rollingRate + "%"}</dd>
              <small>{current.recordedInWindow} of 7 days logged</small>
            </div>
            <div>
              <dt>Days without slip in period</dt>
              <dd>
                {report.daysWithoutSlip}/{report.logged || "—"}
              </dd>
            </div>
          </dl>
          {report.logged > 0 && (
            <DayGrid
              days={report.days}
              selected={selected.date}
              onSelect={setSelectedDate}
              label="Seven-day rate without a slip by date"
              describe={(day) =>
                day.date +
                ": " +
                (day.rollingRate === null
                  ? "No rate"
                  : day.rollingRate + " percent without a slip over seven days")
              }
            >
              {(day) => (
                <span
                  className="habit-rate-column"
                  title={
                    day.rollingRate === null ? "No logs in this window" : day.rollingRate + "%"
                  }
                >
                  {day.rollingRate !== null && (
                    <i style={{ height: day.rollingRate + "%" }}>
                      <b />
                    </i>
                  )}
                  <span className="sr-only">
                    {day.rollingRate === null ? "No rate" : day.rollingRate + "%"}
                  </span>
                </span>
              )}
            </DayGrid>
          )}
          <details className="habit-method">
            <summary>How to read the numbers</summary>
            <p>
              A day with any slip counts as one slip day. A clean or resisted check-in without a
              slip counts as a day without a slip. Days without a log stay out of the rate. The
              event chart shows counts on either side of zero. The comparison divides slip events by
              days logged in each period.
            </p>
          </details>
        </Panel>
        <DailyDetail day={selected} />
        <ContextReports entries={entries} from={report.days[0]!.date} until={today} />
      </div>
    </section>
  );
}
