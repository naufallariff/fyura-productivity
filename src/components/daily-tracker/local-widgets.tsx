"use client";
import { useState } from "react";
import { Timer, ListChecks } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { useDailyBrowserState } from "@/client/use-daily-browser-state";
import { minuteClock, shiftDate, weekday } from "@/shared/daily-tracker/model";
import type { ScheduleEntry } from "@/shared/weekly-scheduler/model";

export function LocalWidgets({
  userId,
  timezone,
  date,
  entries,
  loading,
}: {
  userId: string;
  timezone: string;
  date: string;
  entries: ScheduleEntry[];
  loading: boolean;
}) {
  const browser = useDailyBrowserState(userId, timezone);
  const [minutes, setMinutes] = useState(25);
  const { state } = browser;
  const remaining = state?.timer
    ? Math.max(0, Math.ceil((state.timer.endsAt - browser.now) / 1000))
    : minutes * 60;
  const totalSeconds = state?.timer ? Math.max(1, state.timer.seconds) : Math.max(1, minutes * 60);
  const ringProgress = Math.max(0, Math.min(1, remaining / totalSeconds));
  const ringCircumference = 2 * Math.PI * 52;
  const editable = !!state && date >= state.week && date < shiftDate(state.week, 7);
  const agenda = entries
    .filter((entry) => entry.weekday === weekday(date))
    .sort((a, b) => a.startMinute - b.startMinute);
  const checkedCount = agenda.filter((entry) => state?.checks[`${date}:${entry.id}`]).length;
  return (
    <aside className="daily-right">
      <Panel title="A little focus" icon={Timer} tone="ink" className="daily-timer">
        <div className="daily-timer-ring-wrap">
          <svg className="daily-timer-ring" viewBox="0 0 120 120" aria-hidden="true">
            <circle className="daily-timer-track" cx="60" cy="60" r="52" />
            <circle
              className="daily-timer-fill"
              cx="60"
              cy="60"
              r="52"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringCircumference * (1 - ringProgress)}
            />
          </svg>
          <div className="daily-timer-center">
            <p className="daily-timer-number" role="timer" aria-label="Time remaining">
              {String(Math.floor(remaining / 60)).padStart(2, "0")}
              <span>:</span>
              {String(remaining % 60).padStart(2, "0")}
            </p>
            <small className="daily-timer-caption">
              {state?.timer ? "Running" : "Focus session"}
            </small>
          </div>
        </div>
        <div className="daily-presets">
          {[15, 25, 50].map((preset) => (
            <Button
              key={preset}
              variant="ghost"
              disabled={!!state?.timer}
              aria-pressed={minutes === preset}
              onClick={() => setMinutes(preset)}
            >
              {preset}m
            </Button>
          ))}
        </div>
        <Field htmlFor="timer-minutes" label="Minutes">
          <Input
            id="timer-minutes"
            type="number"
            min={1}
            max={1440}
            step={1}
            value={minutes}
            disabled={!!state?.timer}
            onChange={(event) => setMinutes(Number(event.target.value))}
          />
        </Field>
        <Button
          disabled={!state || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440}
          onClick={() => (state?.timer ? browser.stop() : browser.start(minutes * 60))}
        >
          {state?.timer ? "Cancel timer" : "Start focus timer"}
        </Button>
        <details>
          <summary>This week · timer history</summary>
          {state?.history.length ? (
            <ul className="daily-timer-history">
              {[...state.history].reverse().map((record) => (
                <li key={record.id}>
                  {new Intl.DateTimeFormat("en", {
                    timeZone: timezone,
                    weekday: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(record.endedAt))}{" "}
                  · {record.seconds / 60}m
                </li>
              ))}
            </ul>
          ) : (
            <p className="daily-hint">No finished timers this week.</p>
          )}
        </details>
      </Panel>
      <Panel title="The day's rhythm" subtitle="Your weekly plan" icon={ListChecks}>
        {loading ? (
          <p role="status">Loading agenda…</p>
        ) : agenda.length ? (
          <div className="daily-agenda">
            {agenda.map((entry) => (
              <label key={entry.id}>
                <input
                  type="checkbox"
                  disabled={!editable}
                  checked={!!state?.checks[`${date}:${entry.id}`]}
                  onChange={() => browser.toggle(date, entry.id)}
                />
                <span>
                  <strong>{entry.title}</strong>
                  <small>
                    {minuteClock(entry.startMinute)} - {minuteClock(entry.endMinute)}
                    {entry.endDayOffset ? " +1 day" : ""}
                  </small>
                </span>
              </label>
            ))}
          </div>
        ) : (
          <p className="daily-hint">No recurring entries for this weekday.</p>
        )}
        <div className="daily-rhythm-footer">
          <span className="daily-hint">Daily cadence</span>
          <strong>
            {checkedCount} / {agenda.length} done
          </strong>
        </div>
      </Panel>
      {browser.storageError && (
        <p className="field-error" role="status">
          {browser.storageError}
        </p>
      )}
    </aside>
  );
}
