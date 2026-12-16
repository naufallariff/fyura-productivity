"use client";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import {
  localClock,
  localDate,
  localInstant,
  type ActivityCategory,
  type TimeBlock,
} from "@/shared/daily-tracker/model";
import type { CalendarSelection } from "./time-calendar";

export type BlockInput = Omit<TimeBlock, "id">;
export function BlockEditor({
  selection,
  timezone,
  categories,
  busy,
  onSave,
  onDelete,
  onCancel,
  onAddCategory,
}: {
  selection: CalendarSelection;
  timezone: string;
  categories: ActivityCategory[];
  busy: boolean;
  onSave: (input: BlockInput) => Promise<void>;
  onDelete: () => Promise<void>;
  onCancel: () => void;
  onAddCategory: (onCreated: (id: string) => void) => void;
}) {
  const [activity, setActivity] = useState(selection.block?.activity ?? "");
  const [categoryId, setCategoryId] = useState(
    selection.block?.categoryId ?? categories.find((category) => !category.archivedAt)?.id ?? "",
  );
  const [startDate, setStartDate] = useState(localDate(new Date(selection.startedAt), timezone));
  const [endDate, setEndDate] = useState(localDate(new Date(selection.endedAt), timezone));
  const [startClock, setStartClock] = useState(localClock(selection.startedAt, timezone));
  const [endClock, setEndClock] = useState(localClock(selection.endedAt, timezone));
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const lock = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    setError("");
    lock.current = true;
    try {
      const resolve = (date: string, clock: string, original: string) =>
        date === localDate(new Date(original), timezone) && clock === localClock(original, timezone)
          ? original
          : localInstant(date, clock, timezone);
      const startedAt = resolve(startDate, startClock, selection.startedAt);
      const endedAt = resolve(endDate, endClock, selection.endedAt);
      if (!activity.trim() || !categoryId)
        throw new Error("Enter an activity and choose or add a category.");
      if (Date.parse(endedAt) <= Date.parse(startedAt))
        throw new Error("End must follow start. Change the end date to cross midnight.");
      if (Date.parse(startedAt) > Date.now())
        throw new Error(
          "Record an activity that has started already. Future-only time belongs in Weekly scheduler.",
        );
      await onSave({ activity: activity.trim(), categoryId, startedAt, endedAt });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save time block.");
    } finally {
      lock.current = false;
    }
  }
  return (
    <form className="daily-form" onSubmit={(event) => void submit(event)}>
      <p className="dialog-subtitle">
        Actual activity · {timezone}. End may be later than now for an ongoing activity.
      </p>
      <fieldset disabled={busy}>
        <Field htmlFor="block-activity" label="Activity">
          <Input
            id="block-activity"
            value={activity}
            maxLength={500}
            required
            autoFocus
            onChange={(event) => setActivity(event.target.value)}
          />
        </Field>
        <Field htmlFor="block-category" label="Category">
          <Select
            id="block-category"
            value={categoryId}
            maxVisibleOptions={10}
            onValueChange={(value) =>
              value === "__add" ? onAddCategory(setCategoryId) : setCategoryId(value)
            }
            options={[
              { value: "__add", label: "+ Add new category" },
              {
                value: "",
                label: categories.length ? "Choose a category" : "No categories yet — add new",
                disabled: true,
              },
              ...categories
                .filter((category) => !category.archivedAt || category.id === categoryId)
                .map((category) => ({
                  value: category.id,
                  label: category.name + (category.archivedAt ? " (archived)" : ""),
                })),
            ]}
          />
        </Field>
        <div className="daily-form-pair">
          <Field htmlFor="block-start-date" label="Start date (YYYY-MM-DD)">
            <Input
              id="block-start-date"
              type="text"
              inputMode="numeric"
              pattern="\d{4}-\d{2}-\d{2}"
              placeholder="YYYY-MM-DD"
              value={startDate}
              required
              onChange={(event) => setStartDate(event.target.value)}
            />
          </Field>
          <Field htmlFor="block-start" label="Start time (HH:MM)">
            <Input
              id="block-start"
              type="text"
              inputMode="numeric"
              pattern="\d{2}:\d{2}"
              placeholder="HH:MM"
              value={startClock}
              required
              onChange={(event) => setStartClock(event.target.value)}
            />
          </Field>
        </div>
        <div className="daily-form-pair">
          <Field htmlFor="block-end-date" label="End date (YYYY-MM-DD)">
            <Input
              id="block-end-date"
              type="text"
              inputMode="numeric"
              pattern="\d{4}-\d{2}-\d{2}"
              placeholder="YYYY-MM-DD"
              value={endDate}
              required
              onChange={(event) => setEndDate(event.target.value)}
            />
          </Field>
          <Field htmlFor="block-end" label="End time (HH:MM)">
            <Input
              id="block-end"
              type="text"
              inputMode="numeric"
              pattern="\d{2}:\d{2}"
              placeholder="HH:MM"
              value={endClock}
              required
              onChange={(event) => setEndClock(event.target.value)}
            />
          </Field>
        </div>
        <p className="daily-hint">
          Overlaps are allowed. Unique elapsed time counts each minute once. During a repeated
          daylight-saving hour, a changed wall time uses its first occurrence.
        </p>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        {confirmDelete && (
          <div className="daily-delete">
            <p>Delete this recorded activity?</p>
            <Button
              variant="danger"
              onClick={() => {
                if (lock.current) return;
                lock.current = true;
                void onDelete()
                  .catch((failure: Error) => setError(failure.message))
                  .finally(() => {
                    lock.current = false;
                  });
              }}
            >
              Delete time block
            </Button>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Keep it
            </Button>
          </div>
        )}
        <div className="dialog-actions">
          {selection.block && (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          )}
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">{busy ? "Saving…" : "Save time block"}</Button>
        </div>
      </fieldset>
    </form>
  );
}
