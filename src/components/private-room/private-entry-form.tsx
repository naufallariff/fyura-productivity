"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { PrivateEntryInput } from "@/client/private-room";
import {
  MAX_OCCURRENCE_COUNT,
  STATE_TAGS,
  type EntryKind,
  type PrivateEntry,
} from "@/shared/private-room/model";
import { clockMinute, minuteClock } from "@/shared/daily-tracker/model";

export const KIND_LABELS: Record<EntryKind, string> = {
  clean_day: "Clean Day",
  urge_resisted: "Resisted Urge",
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
  const [occurrenceCount, setOccurrenceCount] = useState(initial?.occurrenceCount ?? 1);
  const [localTime, setLocalTime] = useState(
    initial?.happenedMinute == null ? "20:00" : minuteClock(initial.happenedMinute),
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(initial?.stateTags ?? []);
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
        intensity: initial?.intensity ?? null,
        occurrenceCount:
          entryKind === "clean_day"
            ? 1
            : Math.max(1, Math.min(MAX_OCCURRENCE_COUNT, occurrenceCount)),
        happenedMinute: entryKind === "clean_day" || !localTime ? null : clockMinute(localTime),
        stateTags: selectedTags,
        cueTrigger: cueTrigger.trim() || null,
        strategy: strategy.trim() || null,
        notes: notes.trim() || null,
      });
      if (!initial) {
        setOccurrenceCount(1);
        setLocalTime("20:00");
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
    <form onSubmit={submit} className="priv-form">
      <div className="priv-form-head">
        <div>
          <h3>{initial ? "Edit entry" : "Log Today's Step"}</h3>
          <p className="priv-muted">Fast, light, zero friction.</p>
        </div>
        <input
          id={prefix + "-log-date"}
          type="text"
          inputMode="numeric"
          pattern="\d{4}-\d{2}-\d{2}"
          className="priv-date-pill priv-num"
          aria-label="Entry date (YYYY-MM-DD)"
          value={loggedOn}
          onChange={(e) => setLoggedOn(e.target.value)}
          required
        />
      </div>

      <div className="priv-mode-row" role="group" aria-label="Entry type">
        {(["clean_day", "urge_resisted", "lapse"] as EntryKind[]).map((kind) => (
          <button
            key={kind}
            type="button"
            className={`priv-mode-btn is-${kind} ${entryKind === kind ? "is-active" : ""}`}
            aria-pressed={entryKind === kind}
            onClick={() => setEntryKind(kind)}
          >
            {KIND_LABELS[kind]}
          </button>
        ))}
      </div>

      <div className="priv-field-group">
        <span className="priv-field-label">State / Emotion</span>
        <div className="priv-chip-row">
          {STATE_TAGS.map((tag) => {
            const active = selectedTags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                className={`priv-chip ${active ? "is-active" : ""}`}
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

      {entryKind !== "clean_day" && (
        <div className="priv-context-row">
          <div className="priv-field-group">
            <label htmlFor={prefix + "-time"} className="priv-field-label">
              Time (HH:MM)
            </label>
            <input
              id={prefix + "-time"}
              type="text"
              inputMode="numeric"
              pattern="\d{2}:\d{2}"
              placeholder="20:00"
              className="priv-input priv-num"
              value={localTime}
              onChange={(e) => setLocalTime(e.target.value)}
            />
          </div>
          <div className="priv-field-group">
            <span className="priv-field-label">Count</span>
            <div className="priv-stepper">
              <button
                type="button"
                aria-label="Decrease count"
                onClick={() => setOccurrenceCount((c) => Math.max(1, c - 1))}
              >
                −
              </button>
              <strong className="priv-num">{occurrenceCount}</strong>
              <button
                type="button"
                aria-label="Increase count"
                onClick={() => setOccurrenceCount((c) => Math.min(20, c + 1))}
              >
                +
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="priv-field-group">
        <div className="priv-label-bar">
          <label htmlFor={prefix + "-cue"} className="priv-field-label">
            Trigger
          </label>
          <div className="priv-quick-chips">
            <button type="button" onClick={() => setCueTrigger("Quiet night")}>
              Quiet night
            </button>
            <button type="button" onClick={() => setCueTrigger("Screen boredom")}>
              Screen boredom
            </button>
          </div>
        </div>
        <input
          id={prefix + "-cue"}
          type="text"
          className="priv-input"
          placeholder="Type or pick a trigger…"
          value={cueTrigger}
          onChange={(e) => setCueTrigger(e.target.value)}
          maxLength={300}
        />
      </div>

      <div className="priv-field-group">
        <div className="priv-label-bar">
          <label htmlFor={prefix + "-strategy"} className="priv-field-label">
            Helper / Action
          </label>
          <div className="priv-quick-chips">
            <button type="button" onClick={() => setStrategy("Phone away")}>
              Phone away
            </button>
            <button type="button" onClick={() => setStrategy("Wash face")}>
              Wash face
            </button>
          </div>
        </div>
        <input
          id={prefix + "-strategy"}
          type="text"
          className="priv-input"
          placeholder="What helped you respond…"
          value={strategy}
          onChange={(e) => setStrategy(e.target.value)}
          maxLength={500}
        />
      </div>

      <div className="priv-field-group">
        <label htmlFor={prefix + "-notes"} className="priv-field-label">
          Short Note
        </label>
        <input
          id={prefix + "-notes"}
          type="text"
          className="priv-input"
          placeholder="One short sentence…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={10000}
        />
      </div>

      <div className="priv-form-actions">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        )}
        <button type="submit" className="priv-submit-btn" disabled={saving || disabled}>
          {saving ? "Saving..." : initial ? "Save Changes" : "Save Entry"}
        </button>
      </div>

      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </form>
  );
}
