"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import type { TimeSummary } from "@/shared/daily-tracker/model";
import { buildWidgetReport, type WidgetSourceData } from "@/shared/dashboard/report-data";
import {
  DAY_PRESETS,
  WIDGET_CATALOG,
  WIDGET_CHART_LABELS,
  WIDGET_KEYS,
  WIDGET_METRIC_OPTIONS,
  WIDGET_SIZE_PRESETS,
  clampDays,
  findNextSlot,
  isWidgetChartAllowed,
  widgetChart,
  widgetsOverlap,
  type DashboardWidget,
  type DashboardWidgetInput,
  type WidgetChart,
  type WidgetKey,
  type WidgetMetric,
} from "@/shared/dashboard/model";
import { WidgetCard } from "./widget-card";

interface Props {
  open: boolean;
  initial?: DashboardWidget;
  existingWidgets: readonly DashboardWidget[];
  source: WidgetSourceData;
  messages: Partial<Record<WidgetKey, string>>;
  summaries: Record<number, TimeSummary>;
  summaryLoading: boolean;
  busy: boolean;
  error: string;
  onPreview: (key: WidgetKey, days: number | undefined) => void;
  onSubmit: (input: DashboardWidgetInput) => Promise<void>;
  onClose: () => void;
}

export function WidgetDrawer({
  open,
  initial,
  existingWidgets,
  source,
  messages,
  summaries,
  summaryLoading,
  busy,
  error,
  onPreview,
  onSubmit,
  onClose,
}: Props) {
  const prefix = useId();
  const defaultKey = initial?.widgetKey ?? "finance-cashflow";
  const defaultMeta = WIDGET_CATALOG[defaultKey];
  const initialSlot = findNextSlot(
    existingWidgets,
    defaultMeta.defaultWidth,
    defaultMeta.defaultHeight,
  );
  const [key, setKey] = useState<WidgetKey>(defaultKey);
  const [chart, setChart] = useState<WidgetChart>(
    widgetChart(defaultKey, initial?.config.chart, initial?.config.metric),
  );
  const [metric, setMetric] = useState<WidgetMetric | undefined>(initial?.config.metric);
  const [title, setTitle] = useState(initial?.config.title ?? "");
  const [days, setDays] = useState(initial?.config.days ?? defaultMeta.defaultDays);
  const [months, setMonths] = useState(initial?.config.months ?? 6);
  const [rowLimit, setRowLimit] = useState(initial?.config.rowLimit ?? 5);
  const [placement, setPlacement] = useState({
    gridX: initial?.gridX ?? initialSlot.gridX,
    gridY: initial?.gridY ?? initialSlot.gridY,
    width: initial?.width ?? defaultMeta.defaultWidth,
    height: initial?.height ?? defaultMeta.defaultHeight,
  });
  const [localError, setLocalError] = useState("");
  const meta = WIDGET_CATALOG[key];
  const safeDays = clampDays(days, meta.defaultDays);
  const otherWidgets = existingWidgets.filter((widget) => widget.id !== initial?.id);
  const overlaps = otherWidgets.some((widget) => widgetsOverlap(widget, placement));
  const placementChanged =
    !initial ||
    placement.gridX !== initial.gridX ||
    placement.gridY !== initial.gridY ||
    placement.width !== initial.width ||
    placement.height !== initial.height;
  const config = {
    chart,
    ...(metric ? { metric } : {}),
    ...(title.trim() ? { title: title.trim() } : {}),
    rowLimit,
    ...(meta.supportsDays ? { days: safeDays } : {}),
    ...(meta.supportsMonths ? { months } : {}),
  };
  const report = open ? buildWidgetReport(key, config, source, summaries[safeDays]) : undefined;
  const previewWidget: DashboardWidget = { id: "preview", widgetKey: key, config, ...placement };

  useEffect(() => {
    if (open) onPreview(key, meta.supportsDays ? safeDays : undefined);
  }, [key, meta.supportsDays, onPreview, open, safeDays]);

  function chooseSource(value: string) {
    const next = WIDGET_KEYS.find((item) => item === value);
    if (!next) return;
    setKey(next);
    setChart(widgetChart(next, chart));
    setMetric(undefined);
    setLocalError("");
    if (!initial) {
      const nextMeta = WIDGET_CATALOG[next];
      setPlacement({
        ...findNextSlot(otherWidgets, nextMeta.defaultWidth, nextMeta.defaultHeight),
        width: nextMeta.defaultWidth,
        height: nextMeta.defaultHeight,
      });
    }
  }

  function chooseSize(width: number, height: number) {
    const proposed = { ...placement, gridX: Math.min(placement.gridX, 12 - width), width, height };
    setPlacement(
      !initial && otherWidgets.some((widget) => widgetsOverlap(widget, proposed))
        ? { ...proposed, ...findNextSlot(otherWidgets, width, height) }
        : proposed,
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (placement.gridX + placement.width > 12) {
      setLocalError("Column and width must fit inside the 12-column canvas.");
      return;
    }
    if (overlaps && placementChanged) {
      setLocalError(
        "This position overlaps another widget. Choose free space or edit the row and column.",
      );
      return;
    }
    setLocalError("");
    await onSubmit({ widgetKey: key, config, ...placement });
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      title={initial ? "Configure widget" : "Widget Builder"}
      className="dashboard-builder"
    >
      <form onSubmit={submit} className="builder-form">
        <div className="builder-controls">
          <Field label="Report source" htmlFor={prefix + "-source"}>
            <Select
              id={prefix + "-source"}
              value={key}
              options={WIDGET_KEYS.map((value) => ({ value, label: WIDGET_CATALOG[value].title }))}
              onValueChange={chooseSource}
              disabled={busy}
            />
          </Field>
          <div className="builder-definition">
            <small>{meta.source}</small>
            <p>{meta.purpose}</p>
            <p>
              <strong>Calculation</strong> {meta.calculation}
            </p>
          </div>
          <Field label="Widget title (optional)" htmlFor={prefix + "-title"}>
            <Input
              id={prefix + "-title"}
              value={title}
              placeholder={meta.title}
              maxLength={80}
              onChange={(event) => setTitle(event.target.value)}
              disabled={busy}
            />
          </Field>
          <div className="builder-field-grid">
            <Field label="Chart type" htmlFor={prefix + "-chart"}>
              <Select
                id={prefix + "-chart"}
                value={chart}
                options={meta.charts
                  .filter((value) => isWidgetChartAllowed(key, value, metric))
                  .map((value) => ({ value, label: WIDGET_CHART_LABELS[value] }))}
                onValueChange={(value) => {
                  const next = meta.charts.find((item) => item === value);
                  if (next) setChart(next);
                }}
                disabled={busy}
              />
            </Field>
            <Field label="Rows in preview" htmlFor={prefix + "-rows"}>
              <Input
                id={prefix + "-rows"}
                type="number"
                value={rowLimit}
                min={3}
                max={12}
                required
                onChange={(event) => setRowLimit(event.target.valueAsNumber || 3)}
                disabled={busy}
              />
            </Field>
          </div>
          {WIDGET_METRIC_OPTIONS[key] && chart !== "trend" && (
            <Field label="Measure" htmlFor={prefix + "-measure"}>
              <Select
                id={prefix + "-measure"}
                value={metric ?? WIDGET_METRIC_OPTIONS[key]![0]!.value}
                options={WIDGET_METRIC_OPTIONS[key]!}
                disabled={busy}
                onValueChange={(value) => {
                  const next = WIDGET_METRIC_OPTIONS[key]?.find(
                    (item) => item.value === value,
                  )?.value;
                  if (next) {
                    setMetric(next);
                    setChart(widgetChart(key, chart, next));
                  }
                }}
              />
            </Field>
          )}
          {meta.supportsDays && (
            <Field
              label="Last days"
              htmlFor={prefix + "-days"}
              hint="Calendar days in your saved time zone."
            >
              <Input
                id={prefix + "-days"}
                type="number"
                min={1}
                max={366}
                value={days}
                required
                onChange={(event) => setDays(event.target.valueAsNumber || 1)}
                disabled={busy}
              />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                {DAY_PRESETS.map((item) => (
                  <button
                    key={item.days}
                    type="button"
                    onClick={() => setDays(item.days)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 999,
                      border: "1px solid var(--rim)",
                      background: days === item.days ? "var(--lime)" : "var(--field-bg)",
                      color: days === item.days ? "var(--accent-ink)" : "var(--muted)",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </Field>
          )}
          {meta.supportsMonths && (
            <Field label="Latest recorded months" htmlFor={prefix + "-months"}>
              <Input
                id={prefix + "-months"}
                type="number"
                min={1}
                max={12}
                value={months}
                required
                onChange={(event) => setMonths(event.target.valueAsNumber || 1)}
                disabled={busy}
              />
            </Field>
          )}
          <p className="dashboard-drawer-label">Canvas placement</p>
          <div className="dashboard-preset-row" role="group" aria-label="Widget size presets">
            {WIDGET_SIZE_PRESETS.map((preset) => (
              <button
                className="dashboard-preset-chip"
                type="button"
                key={preset.id}
                disabled={busy}
                aria-pressed={
                  placement.width === preset.width && placement.height === preset.height
                }
                onClick={() => chooseSize(preset.width, preset.height)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="builder-field-grid">
            {(
              [
                { name: "gridX", label: "Column", min: 1, max: 12 },
                { name: "gridY", label: "Row", min: 1, max: 1000 },
                { name: "width", label: "Width (columns)", min: meta.minWidth, max: 12 },
                { name: "height", label: "Height (rows)", min: 1, max: 100 },
              ] as const
            ).map((field) => {
              const offset = field.name === "gridX" || field.name === "gridY" ? 1 : 0;
              return (
                <Field key={field.name} label={field.label} htmlFor={prefix + "-" + field.name}>
                  <Input
                    id={prefix + "-" + field.name}
                    type="number"
                    required
                    min={field.min}
                    max={field.max}
                    value={placement[field.name] + offset}
                    disabled={busy}
                    onChange={(event) =>
                      setPlacement((previous) => ({
                        ...previous,
                        [field.name]: (event.target.valueAsNumber || 1) - offset,
                      }))
                    }
                  />
                </Field>
              );
            })}
          </div>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setPlacement((previous) => ({
                ...previous,
                ...findNextSlot(otherWidgets, previous.width, previous.height),
              }));
              setLocalError("");
            }}
          >
            Find free space
          </Button>
          {(localError || error) && (
            <p className="field-error" role="alert">
              {localError || error}
            </p>
          )}
        </div>
        <div className="builder-preview">
          <p className="dashboard-drawer-label">Live preview</p>
          <p className="dashboard-widget-subtitle">
            {placement.width}/12 columns · {placement.height} rows · Column {placement.gridX + 1},
            row {placement.gridY + 1}
          </p>
          <div className="builder-footprint" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <span
                key={index}
                data-filled={index >= placement.gridX && index < placement.gridX + placement.width}
              />
            ))}
          </div>
          <WidgetCard
            widget={previewWidget}
            report={report}
            reportMessage={
              messages[key] ?? (summaryLoading ? "Loading report…" : "Report unavailable.")
            }
            previewOnly
          />
        </div>
        <footer className="builder-footer">
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : initial ? "Save changes" : "Add to canvas"}
          </Button>
        </footer>
      </form>
    </Dialog>
  );
}
