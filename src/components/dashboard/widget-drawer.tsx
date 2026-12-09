"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import type { ActivityCategory, TimeSummary } from "@/shared/daily-tracker/model";
import type { JobStatus } from "@/shared/job-tracker/model";
import {
  DAY_PRESETS,
  WIDGET_CATALOG,
  WIDGET_KEYS,
  WIDGET_SIZE_PRESETS,
  clampDays,
  clampWidgetPlacement,
  findNextSlot,
  type DashboardWidget,
  type DashboardWidgetInput,
  type OverviewData,
  type WidgetKey,
} from "@/shared/dashboard/model";
import { WidgetCard } from "./widget-card";

interface WidgetDrawerProps {
  open: boolean;
  mode: "create" | "edit";
  initial?: DashboardWidget;
  existingWidgets: readonly DashboardWidget[];
  overview: OverviewData | null;
  categories: readonly ActivityCategory[];
  jobStatuses: readonly JobStatus[];
  summaries: Record<number, TimeSummary>;
  summaryLoading: boolean;
  busy: boolean;
  error: string;
  onRequestDays: (days: number) => void;
  onSubmit: (input: DashboardWidgetInput) => Promise<void>;
  onClose: () => void;
}

export function WidgetDrawer({
  open,
  mode,
  initial,
  existingWidgets,
  overview,
  categories,
  jobStatuses,
  summaries,
  summaryLoading,
  busy,
  error,
  onRequestDays,
  onSubmit,
  onClose,
}: WidgetDrawerProps) {
  const defaultKey: WidgetKey = initial?.widgetKey ?? "tracked-time";
  const defaultMeta = WIDGET_CATALOG[defaultKey];
  const initialSlot = findNextSlot(
    existingWidgets,
    defaultMeta.defaultWidth,
    defaultMeta.defaultHeight,
  );

  const [widgetKey, setWidgetKey] = useState<WidgetKey>(defaultKey);
  const [gridX, setGridX] = useState(initial?.gridX ?? initialSlot.gridX);
  const [gridY, setGridY] = useState(initial?.gridY ?? initialSlot.gridY);
  const [width, setWidth] = useState(initial?.width ?? defaultMeta.defaultWidth);
  const [height, setHeight] = useState(initial?.height ?? defaultMeta.defaultHeight);
  const [days, setDays] = useState(initial?.config.days ?? defaultMeta.defaultDays);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [localError, setLocalError] = useState("");

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    element.showModal();
    return () => element.close();
  }, [open]);

  if (!open) return null;

  const meta = WIDGET_CATALOG[widgetKey];
  const safeDays = clampDays(days, meta.defaultDays);

  function selectType(nextKey: WidgetKey) {
    setWidgetKey(nextKey);
    if (mode === "create") {
      const nextMeta = WIDGET_CATALOG[nextKey];
      const slot = findNextSlot(existingWidgets, nextMeta.defaultWidth, nextMeta.defaultHeight);
      setGridX(slot.gridX);
      setGridY(slot.gridY);
      setWidth(nextMeta.defaultWidth);
      setHeight(nextMeta.defaultHeight);
      setDays(nextMeta.defaultDays);
    }
  }

  function applySizePreset(presetWidth: number, presetHeight: number) {
    const adjustedX = gridX + presetWidth > 12 ? Math.max(0, 12 - presetWidth) : gridX;
    setGridX(adjustedX);
    setWidth(presetWidth);
    setHeight(presetHeight);
  }

  function chooseDays(nextDays: number) {
    const clamped = clampDays(nextDays, meta.defaultDays);
    setDays(clamped);
    onRequestDays(clamped);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLocalError("");
    if (width < 1 || width > 12 || gridX < 0 || gridX + width > 12) {
      setLocalError("Size and column must fit within the 12-column canvas.");
      return;
    }
    if (gridY < 0 || height < 1 || height > 100) {
      setLocalError("Row must be 0+ and height between 1 and 100.");
      return;
    }
    const placement = clampWidgetPlacement({ gridX, gridY, width, height });
    await onSubmit({
      widgetKey,
      ...placement,
      ...(meta.supportsDays ? { config: { days: safeDays } } : {}),
    });
  }

  const previewWidget: DashboardWidget = {
    id: initial?.id ?? "preview",
    widgetKey,
    gridX,
    gridY,
    width,
    height,
    config: meta.supportsDays ? { days: safeDays } : {},
  };

  const displayError = localError || error;

  return (
    <dialog
      ref={dialog}
      className="dashboard-drawer"
      aria-label={mode === "edit" ? "Configure widget" : "Widget builder"}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (busy || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        ) onClose();
      }}
    >
        <div className="dashboard-drawer-header">
          <div>
            <h2>{mode === "edit" ? "Configure widget" : "Widget builder"}</h2>
            <p className="dashboard-widget-subtitle">
              Choose a card, tune its data & size, and preview it live.
            </p>
          </div>
          <IconButton label="Close widget builder" onClick={onClose} disabled={busy}>
            <X size={18} />
          </IconButton>
        </div>

        <form className="dashboard-drawer-body" id="widget-builder-form" onSubmit={handleSubmit}>
          <div className="dashboard-drawer-section">
            <span className="dashboard-drawer-label">1. Live preview</span>
            <div className="dashboard-preview-box">
              <WidgetCard
                widget={previewWidget}
                overview={overview}
                categories={categories}
                jobStatuses={jobStatuses}
                timeSummary={meta.supportsDays ? summaries[safeDays] : undefined}
                summaryLoading={summaryLoading}
                previewOnly
              />
            </div>
          </div>

          <div className="dashboard-drawer-section">
            <span className="dashboard-drawer-label">2. Data source</span>
            <div className="dashboard-type-grid">
              {WIDGET_KEYS.map((key) => {
                const item = WIDGET_CATALOG[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className="dashboard-type-card"
                    aria-pressed={widgetKey === key}
                    disabled={busy || mode === "edit"}
                    onClick={() => selectType(key)}
                  >
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {meta.supportsDays && (
            <div className="dashboard-drawer-section">
              <span className="dashboard-drawer-label">3. Time window</span>
              <div className="dashboard-preset-row">
                {DAY_PRESETS.map((preset) => (
                  <button
                    key={preset.days}
                    type="button"
                    className="dashboard-preset-chip"
                    aria-pressed={safeDays === preset.days}
                    disabled={busy}
                    onClick={() => chooseDays(preset.days)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <Field label="Custom days (1–366)" htmlFor="drawer-days">
                <Input
                  id="drawer-days"
                  type="number"
                  min={1}
                  max={366}
                  value={days}
                  onChange={(e) => chooseDays(Number(e.target.value) || 1)}
                  disabled={busy}
                />
              </Field>
            </div>
          )}

          <div className="dashboard-drawer-section">
            <span className="dashboard-drawer-label">
              {meta.supportsDays ? "4. Bento size" : "3. Bento size"}
            </span>
            <div className="dashboard-preset-row">
              {WIDGET_SIZE_PRESETS.map((preset) => {
                const active = width === preset.width && height === preset.height;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className="dashboard-preset-chip"
                    aria-pressed={active}
                    disabled={busy}
                    title={preset.hint}
                    onClick={() => applySizePreset(preset.width, preset.height)}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div>
              <Button variant="ghost" onClick={() => setShowAdvanced((v) => !v)} disabled={busy}>
                {showAdvanced ? "Hide exact grid coordinates" : "Fine-tune grid coordinates"}
              </Button>
            </div>
            {showAdvanced && (
              <div className="dashboard-form-row">
                <Field label="Column (0–11)" htmlFor="drawer-grid-x">
                  <Input
                    id="drawer-grid-x"
                    type="number"
                    min={0}
                    max={11}
                    value={gridX}
                    onChange={(e) =>
                      setGridX(Math.max(0, Math.min(11, Number(e.target.value) || 0)))
                    }
                    disabled={busy}
                  />
                </Field>
                <Field label="Width (1–12)" htmlFor="drawer-width">
                  <Input
                    id="drawer-width"
                    type="number"
                    min={1}
                    max={12}
                    value={width}
                    onChange={(e) =>
                      setWidth(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
                    }
                    disabled={busy}
                  />
                </Field>
                <Field label="Row (0+)" htmlFor="drawer-grid-y">
                  <Input
                    id="drawer-grid-y"
                    type="number"
                    min={0}
                    value={gridY}
                    onChange={(e) => setGridY(Math.max(0, Number(e.target.value) || 0))}
                    disabled={busy}
                  />
                </Field>
                <Field label="Height (rows)" htmlFor="drawer-height">
                  <Input
                    id="drawer-height"
                    type="number"
                    min={1}
                    max={100}
                    value={height}
                    onChange={(e) =>
                      setHeight(Math.max(1, Math.min(100, Number(e.target.value) || 1)))
                    }
                    disabled={busy}
                  />
                </Field>
              </div>
            )}
          </div>

          {displayError && (
            <p className="field-error" role="alert">
              {displayError}
            </p>
          )}
        </form>

        <div className="dashboard-drawer-footer">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="widget-builder-form" variant="primary" disabled={busy}>
            {busy ? "Saving..." : mode === "create" ? "Add to canvas" : "Save changes"}
          </Button>
        </div>
    </dialog>
  );
}
