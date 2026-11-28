"use client";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Switch } from "@/components/ui/field";
import type { ActivityCategory } from "@/shared/daily-tracker/model";

export type CategoryInput = Pick<
  ActivityCategory,
  "name" | "color" | "isFocus" | "position" | "archivedAt"
>;
export function CategoryEditor({
  category,
  position,
  onSave,
  onCancel,
}: {
  category?: ActivityCategory;
  position: number;
  onSave: (input: CategoryInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? "#6842f5");
  const [isFocus, setFocus] = useState(category?.isFocus ?? false);
  const [order, setOrder] = useState(category?.position ?? position);
  const [archived, setArchived] = useState(!!category?.archivedAt);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await onSave({
        name: name.trim(),
        color,
        isFocus,
        position: order,
        archivedAt: archived ? (category?.archivedAt ?? new Date().toISOString()) : null,
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save category.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form className="daily-form" onSubmit={(event) => void submit(event)}>
      <fieldset disabled={busy}>
        <Field htmlFor="category-name" label="Name">
          <Input
            id="category-name"
            value={name}
            maxLength={80}
            required
            autoFocus
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <div className="daily-form-pair">
          <Field htmlFor="category-color" label="Color">
            <Input
              id="category-color"
              type="color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
            />
          </Field>
          <Field htmlFor="category-position" label="Order">
            <Input
              id="category-position"
              type="number"
              min={0}
              max={2147483647}
              step={1}
              value={order}
              required
              onChange={(event) => setOrder(Number(event.target.value))}
            />
          </Field>
        </div>
        <Switch
          label="Focus category"
          hint="Recorded time in this category contributes to focus time."
          checked={isFocus}
          onChange={(event) => setFocus(event.target.checked)}
        />
        {category && (
          <Switch
            label="Archived"
            hint="Keep older records readable; hide this category from new time blocks."
            checked={archived}
            onChange={(event) => setArchived(event.target.checked)}
          />
        )}
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">{busy ? "Saving…" : "Save category"}</Button>
        </div>
      </fieldset>
    </form>
  );
}
