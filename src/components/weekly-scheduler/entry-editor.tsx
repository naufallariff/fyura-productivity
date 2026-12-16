"use client";
import { useState, type FormEvent, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import {
  clock,
  findOverlaps,
  scheduleInput,
  WEEKDAYS,
  type ScheduleCategory,
  type ScheduleDraft,
  type ScheduleEntry,
} from "@/shared/weekly-scheduler/model";

export function EntryEditor({
  entry,
  weekday,
  entries,
  categories,
  busy,
  onSave,
  onCancel,
  titleRef,
}: {
  entry?: ScheduleEntry;
  weekday: number;
  entries: ScheduleEntry[];
  categories: ScheduleCategory[];
  busy: boolean;
  onSave: (input: ReturnType<typeof scheduleInput>) => Promise<void>;
  onCancel: () => void;
  titleRef: RefObject<HTMLInputElement | null>;
}) {
  const [draft, setDraft] = useState<ScheduleDraft>({
    weekday: String(entry?.weekday ?? weekday),
    title: entry?.title ?? "",
    start: clock(entry?.startMinute ?? 540),
    end: clock((entry?.endMinute ?? 600) % 1440),
    nextDay: entry ? entry.endDayOffset === 1 || entry.endMinute === 1440 : false,
    categoryId: entry?.categoryId ?? "",
  });
  const [error, setError] = useState("");
  const update = <K extends keyof ScheduleDraft>(key: K, value: ScheduleDraft[K]) =>
    setDraft((before) => ({ ...before, [key]: value }));
  let overlaps: ScheduleEntry[] = [];
  try {
    overlaps = findOverlaps({ ...scheduleInput(draft), id: entry?.id ?? "new" }, entries);
  } catch {
    /* Incomplete drafts have no overlap preview. */
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await onSave(scheduleInput(draft));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save this entry.");
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)} className="weekly-form">
      <p className="dialog-subtitle">
        A recurring plan. Change the day or times to move this entry.
      </p>
      <fieldset disabled={busy}>
        <legend className="sr-only">Schedule entry</legend>
        <Field htmlFor="agenda-title" label="Activity">
          <Input
            id="agenda-title"
            ref={titleRef}
            value={draft.title}
            maxLength={200}
            required
            onChange={(e) => update("title", e.target.value)}
            autoFocus
          />
        </Field>
        <Field htmlFor="agenda-day" label="Weekday">
          <Select
            id="agenda-day"
            value={draft.weekday}
            onValueChange={(value) => update("weekday", value)}
            options={WEEKDAYS.map((label, i) => ({ label, value: String(i + 1) }))}
          />
        </Field>
        <div className="weekly-time-fields">
          <Field htmlFor="agenda-start" label="Starts (HH:MM)">
            <Input
              id="agenda-start"
              type="text"
              inputMode="numeric"
              pattern="\d{2}:\d{2}"
              placeholder="HH:MM"
              required
              value={draft.start}
              onChange={(e) => update("start", e.target.value)}
            />
          </Field>
          <Field htmlFor="agenda-end" label="Ends (HH:MM)">
            <Input
              id="agenda-end"
              type="text"
              inputMode="numeric"
              pattern="\d{2}:\d{2}"
              placeholder="HH:MM"
              required
              value={draft.end}
              onChange={(e) => update("end", e.target.value)}
            />
          </Field>
        </div>
        <Switch
          label="Ends the next day"
          hint="For activities that cross midnight; up to 24 hours."
          checked={draft.nextDay}
          onChange={(e) => update("nextDay", e.target.checked)}
        />
        <Field htmlFor="agenda-category" label="Category">
          <Select
            id="agenda-category"
            value={draft.categoryId}
            onValueChange={(value) => update("categoryId", value)}
            options={[
              { value: "", label: "No category" },
              ...categories
                .filter((category) => !category.archivedAt || category.id === draft.categoryId)
                .map((category) => ({
                  value: category.id,
                  label: category.name + (category.archivedAt ? " (archived)" : ""),
                })),
            ]}
          />
        </Field>
        {overlaps.length > 0 && (
          <p className="weekly-warning" role="status">
            Overlaps with {overlaps.map((item) => item.title).join(", ")}. You can still save.
          </p>
        )}
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">{busy ? "Saving…" : "Save entry"}</Button>
        </div>
      </fieldset>
    </form>
  );
}
