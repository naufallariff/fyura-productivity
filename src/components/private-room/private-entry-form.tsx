"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import type { PrivateEntryInput } from "@/client/private-room";
import {
  MAX_OCCURRENCE_COUNT,
  STATE_TAGS,
  type EntryKind,
  type PrivateEntry,
} from "@/shared/private-room/model";

import { clockMinute, minuteClock } from "@/shared/daily-tracker/model";

export const KIND_LABELS: Record<EntryKind, string> = {
  clean_day: "Clean day",
  urge_resisted: "Resisted urge",
  lapse: "Slip",
};

export function PrivateEntryForm({
  today,
  initial,
  disabled,
  onSave,
  onCancel,
}: {
  today: string;
  initial?: PrivateEntry;
  disabled?: boolean;
  onSave: (input: PrivateEntryInput) => Promise<void>;
  onCancel?: () => void;
}) {
  const prefix = useId();
  const [entryKind, setEntryKind] = useState<EntryKind>(initial?.entryKind ?? "clean_day");
  const [loggedOn, setLoggedOn] = useState(initial?.loggedOn ?? today);
  const [occurrenceCount, setOccurrenceCount] = useState(String(initial?.occurrenceCount ?? 1));
  const [localTime, setLocalTime] = useState(
    initial?.happenedMinute == null ? "" : minuteClock(initial.happenedMinute),
  );
  const [intensity, setIntensity] = useState(initial?.intensity ?? null);
  const [selectedTags, setSelectedTags] = useState(initial?.stateTags ?? []);
  const [cueTrigger, setCueTrigger] = useState(initial?.cueTrigger ?? "");
  const [strategy, setStrategy] = useState(initial?.strategy ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || disabled) return;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      await onSave({
        loggedOn,
        entryKind,
        intensity: entryKind === "clean_day" ? null : intensity,
        occurrenceCount: entryKind === "clean_day" ? 1 : Number(occurrenceCount),
        happenedMinute: entryKind === "clean_day" || !localTime ? null : clockMinute(localTime),
        stateTags: selectedTags,
        cueTrigger: cueTrigger.trim() || null,
        strategy: strategy.trim() || null,
        notes: notes.trim() || null,
      });
      if (!initial) {
        setOccurrenceCount("1");
        setLocalTime("");
        setIntensity(null);
        setCueTrigger("");
        setStrategy("");
        setNotes("");
        setSelectedTags([]);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this entry.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="private-lock-form">
      <div className="private-kind-grid" role="group" aria-label="Entry type">
        {(["clean_day", "urge_resisted", "lapse"] as EntryKind[]).map((kind) => (
          <button
            key={kind}
            type="button"
            className={`private-kind-button ${entryKind === kind ? "is-active" : ""}`}
            aria-pressed={entryKind === kind}
            onClick={() => setEntryKind(kind)}
          >
            {KIND_LABELS[kind]}
          </button>
        ))}
      </div>

      <p className="field-hint">
        {entryKind === "clean_day"
          ? "Use for a day you stayed within your goal."
          : entryKind === "urge_resisted"
            ? "Use when you noticed an urge and chose not to act on it."
            : "Use when you acted on the behavior you are trying to reduce."}
      </p>

      <Field label="Date" htmlFor={prefix + "-log-date"}>
        <Input
          id={prefix + "-log-date"}
          type="date"
          value={loggedOn}
          onChange={(e) => setLoggedOn(e.target.value)}
          required
        />
      </Field>

      {entryKind !== "clean_day" && (
        <>
          <div className="private-count-fields">
            <Field label="How many times?" htmlFor={prefix + "-count"}>
              <Input
                id={prefix + "-count"}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_OCCURRENCE_COUNT}
                step={1}
                required
                value={occurrenceCount}
                onChange={(event) => setOccurrenceCount(event.target.value)}
              />
            </Field>
            <Field label="First time (optional)" htmlFor={prefix + "-time"}>
              <Input
                id={prefix + "-time"}
                type="time"
                value={localTime}
                onChange={(event) => setLocalTime(event.target.value)}
              />
            </Field>
          </div>
          <p className="field-hint">
            Group similar events. For separate times or triggers, make separate entries.
          </p>
          <Field
            label={
              intensity === null
                ? "Strongest urge in this entry (optional)"
                : `Strongest urge in this entry (${intensity}/10)`
            }
            htmlFor={prefix + "-intensity"}
          >
            <Input
              id={prefix + "-intensity"}
              type="range"
              min={1}
              max={10}
              value={intensity ?? 5}
              onChange={(e) => setIntensity(Number(e.target.value))}
            />
            {intensity === null ? (
              <button type="button" className="private-text-action" onClick={() => setIntensity(5)}>
                Record 5/10
              </button>
            ) : (
              <button
                type="button"
                className="private-text-action"
                onClick={() => setIntensity(null)}
              >
                Clear intensity
              </button>
            )}
          </Field>
        </>
      )}

      <div className="field">
        <label>How were you feeling?</label>
        <div className="private-tag-grid">
          {STATE_TAGS.map((tag) => {
            const active = selectedTags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                className={`private-tag ${active ? "is-active" : ""}`}
                aria-pressed={active}
                onClick={() =>
                  setSelectedTags((curr) =>
                    active ? curr.filter((x) => x !== tag.id) : [...curr, tag.id],
                  )
                }
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      </div>

      <Field label="What triggered it? (optional)" htmlFor={prefix + "-cue"}>
        <Input
          id={prefix + "-cue"}
          placeholder="Time of day, room, app, or thought…"
          value={cueTrigger}
          onChange={(e) => setCueTrigger(e.target.value)}
          maxLength={300}
        />
      </Field>

      <Field label="What helped you respond? (optional)" htmlFor={prefix + "-strategy"}>
        <Input
          id={prefix + "-strategy"}
          placeholder="Walked away, cold water, put phone down, deep breath…"
          value={strategy}
          onChange={(e) => setStrategy(e.target.value)}
          maxLength={500}
        />
      </Field>

      <Field label="Short note (optional)" htmlFor={prefix + "-notes"}>
        <textarea
          id={prefix + "-notes"}
          className="field-input"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={10000}
          placeholder="What happened right before, and what can help next time?"
        />
      </Field>

      {onCancel && (
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      )}
      <Button type="submit" disabled={saving || disabled}>
        {saving ? "Saving..." : initial ? "Save changes" : "Save entry"}
      </Button>
      {error && (
        <p role="alert" className="field-hint">
          {error}
        </p>
      )}
    </form>
  );
}
