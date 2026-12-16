"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw } from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { Button, IconButton } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { BentoOverview } from "./bento-overview";
import { getTimeSummary } from "@/client/daily-tracker";
import {
  createDashboardWidget,
  deleteDashboardWidget,
  getDashboardBootstrap,
  updateDashboardWidget,
  type DashboardBootstrapPayload,
} from "@/client/dashboard";
import { useDashboardSources } from "@/client/dashboard-sources";
import { localDate, type TimeSummary } from "@/shared/daily-tracker/model";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  WIDGET_CATALOG,
  clampDays,
  defaultWidgetsToAdd,
  snapMovedWidget,
  snapResizedWidget,
  sortWidgets,
  starterWidgetKey,
  widgetDateRange,
  widgetsOverlap,
  type DashboardWidget,
  type DashboardWidgetInput,
  type ResizeEdge,
  type WidgetKey,
} from "@/shared/dashboard/model";
import { buildWidgetReport } from "@/shared/dashboard/report-data";
import { WidgetCard } from "./widget-card";
import { WidgetDrawer } from "./widget-drawer";
import "@/styles/modules/dashboard.css";

type Placement = Pick<DashboardWidget, "gridX" | "gridY" | "width" | "height">;
type Drag = {
  widget: DashboardWidget;
  mode: "move" | "resize";
  edge?: ResizeEdge;
  pointer: number;
  startX: number;
  startY: number;
  colStep: number;
  rowStep: number;
};
const BOOTSTRAP = ["dashboard", "bootstrap"] as const;
const EMPTY: DashboardWidget[] = [];
const STARTER: DashboardWidget[] = DEFAULT_DASHBOARD_LAYOUT.map((spec) => ({
  ...spec,
  id: "preview-" + starterWidgetKey(spec),
  config: spec.config ?? {},
}));

function samePlacement(a: Placement, b: Placement) {
  return a.gridX === b.gridX && a.gridY === b.gridY && a.width === b.width && a.height === b.height;
}

function pointerPlacement(drag: Drag, event: PointerEvent) {
  const cols = Math.round((event.clientX - drag.startX) / drag.colStep);
  const rows = Math.round((event.clientY - drag.startY) / drag.rowStep);
  const meta = WIDGET_CATALOG[drag.widget.widgetKey];
  return drag.mode === "move"
    ? snapMovedWidget(drag.widget, cols, rows)
    : snapResizedWidget(drag.widget, cols, rows, meta.minWidth, meta.minHeight, drag.edge);
}

export function DashboardView({
  timezone,
  userId,
  initialData,
}: {
  timezone: string;
  userId: string;
  initialData?: DashboardBootstrapPayload;
}) {
  const queryClient = useQueryClient();
  const dashboard = useQuery({
    queryKey: BOOTSTRAP,
    queryFn: ({ signal }) => getDashboardBootstrap(signal),
    initialData,
  });
  const data = dashboard.data;
  const widgets = data?.widgets ?? EMPTY;
  const isStarter = widgets.length === 0;
  const visible = isStarter ? STARTER : widgets;
  const today = data?.overview.today ?? localDate(new Date(), timezone);
  const [mode, setMode] = useState<"overview" | "custom">("overview");
  const [drawer, setDrawer] = useState<{ widget?: DashboardWidget } | null>(null);
  const [preview, setPreview] = useState<{ key: WidgetKey; days?: number }>();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [canvasError, setCanvasError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string>();
  const [drag, setDrag] = useState<Drag | null>(null);
  const [dragPreview, setDragPreview] = useState<Placement>();
  const grid = useRef<HTMLDivElement>(null);
  const mutationLock = useRef(false);

  const keys = [
    ...new Set([
      ...visible.map((widget) => widget.widgetKey),
      ...(drawer
        ? [preview?.key ?? drawer.widget?.widgetKey ?? ("finance-cashflow" as const)]
        : []),
    ]),
  ];
  const { source, messages } = useDashboardSources(
    {
      timezone,
      today,
      overview: data?.overview ?? null,
      categories: data?.categories ?? [],
      jobStatuses: data?.jobStatuses ?? [],
    },
    userId,
    keys,
  );

  const missingDays = [
    ...new Set([
      ...visible
        .filter((widget) => WIDGET_CATALOG[widget.widgetKey].supportsDays)
        .map((widget) => clampDays(widget.config.days)),
      ...(drawer && preview?.days ? [preview.days] : []),
    ]),
  ]
    .filter((days) => !data?.summaries[days])
    .sort((a, b) => a - b);
  const extraSummaries = useQueries({
    queries: missingDays.map((days) => {
      const range = widgetDateRange(today, days, timezone);
      return {
        queryKey: ["dashboard", "time-summary", today, timezone, days],
        queryFn: ({ signal }) => getTimeSummary({ from: range.from, until: range.until }, signal),
        enabled: !!data,
      };
    }),
  });
  const summaries: Record<number, TimeSummary> = { ...data?.summaries };
  missingDays.forEach((days, index) => {
    const result = extraSummaries[index]?.data;
    if (result) summaries[days] = result;
  });
  const summaryLoading = dashboard.isLoading || extraSummaries.some((query) => query.isLoading);

  const updateWidgets = useCallback(
    (update: (widgets: DashboardWidget[]) => DashboardWidget[]) => {
      queryClient.setQueryData<DashboardBootstrapPayload>(BOOTSTRAP, (data) =>
        data ? { ...data, widgets: sortWidgets(update(data.widgets)) } : data,
      );
    },
    [queryClient],
  );

  const storeWidget = useCallback(
    (widget: DashboardWidget) => {
      updateWidgets((items) => [...items.filter((item) => item.id !== widget.id), widget]);
    },
    [updateWidgets],
  );

  const place = useCallback(
    async (widget: DashboardWidget, next: Placement) => {
      if (samePlacement(widget, next) || mutationLock.current) return;
      if (widgets.some((other) => other.id !== widget.id && widgetsOverlap(other, next))) {
        setCanvasError("That space is occupied. Move to a free area or use the position controls.");
        return;
      }
      mutationLock.current = true;
      setBusy(true);
      setCanvasError("");
      storeWidget({ ...widget, ...next });
      try {
        storeWidget(await updateDashboardWidget(widget.id, next));
      } catch (cause) {
        storeWidget(widget);
        setCanvasError(cause instanceof Error ? cause.message : "Could not save position.");
      } finally {
        mutationLock.current = false;
        setBusy(false);
      }
    },
    [storeWidget, widgets],
  );

  useEffect(() => {
    if (!drag) return;
    let frame = 0;
    function onMove(event: PointerEvent) {
      if (event.pointerId !== drag!.pointer) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setDragPreview(pointerPlacement(drag!, event)));
    }
    function clear() {
      cancelAnimationFrame(frame);
      setDrag(null);
      setDragPreview(undefined);
    }
    function onUp(event: PointerEvent) {
      if (event.pointerId !== drag!.pointer) return;
      const next = pointerPlacement(drag!, event);
      clear();
      void place(drag!.widget, next);
    }
    function onCancel(event: PointerEvent) {
      if (event.pointerId === drag!.pointer) clear();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") clear();
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", clear);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", clear);
      window.removeEventListener("keydown", onKey);
    };
  }, [drag, place]);

  function startDrag(
    widget: DashboardWidget,
    mode: Drag["mode"],
    event: ReactPointerEvent<HTMLElement>,
    edge?: ResizeEdge,
  ) {
    const element = grid.current;
    if (
      !element ||
      isStarter ||
      busy ||
      mutationLock.current ||
      drag ||
      event.button !== 0 ||
      !matchMedia("(min-width: 1100px) and (pointer: fine)").matches
    )
      return;
    const style = getComputedStyle(element);
    const row = Number.parseFloat(style.gridAutoRows) || 156;
    event.preventDefault();
    setDrag({
      widget,
      mode,
      edge,
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      colStep:
        (element.getBoundingClientRect().width + (Number.parseFloat(style.columnGap) || 0)) / 12,
      rowStep: row + (Number.parseFloat(style.rowGap) || 0),
    });
    setCanvasError("");
  }

  function openDrawer(widget?: DashboardWidget) {
    setActionError("");
    setPreview(undefined);
    setDrawer({ widget });
  }

  const previewReport = useCallback((key: WidgetKey, days: number | undefined) => {
    setPreview({ key, days });
  }, []);

  async function save(input: DashboardWidgetInput) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    setBusy(true);
    setActionError("");
    try {
      const saved = drawer?.widget
        ? await updateDashboardWidget(drawer.widget.id, input)
        : await createDashboardWidget(input);
      storeWidget(saved);
      setDrawer(null);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not save widget.");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  const missingStarter = defaultWidgetsToAdd(widgets);
  async function addStarter() {
    if (mutationLock.current || !missingStarter.length) return;
    mutationLock.current = true;
    setBusy(true);
    setCanvasError("");
    try {
      for (const widget of missingStarter) storeWidget(await createDashboardWidget(widget));
    } catch (cause) {
      setCanvasError(
        cause instanceof Error ? cause.message : "Could not finish adding starter widgets.",
      );
      void queryClient.invalidateQueries({ queryKey: BOOTSTRAP });
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    setBusy(true);
    setCanvasError("");
    try {
      await deleteDashboardWidget(id);
      updateWidgets((items) => items.filter((widget) => widget.id !== id));
      setConfirmDelete(undefined);
    } catch (cause) {
      setCanvasError(cause instanceof Error ? cause.message : "Could not remove widget.");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  const error = canvasError || (dashboard.isError ? "Could not load dashboard." : "");
  return (
    <div className="dashboard-workspace">
      <div className="dashboard-canvas-toolbar">
        <div>
          <PageHeading
            eyebrow="Workspace"
            title="Dashboard"
            description={
              isStarter
                ? "Default reports preview. Save to edit or arrange."
                : "Compact visual overview."
            }
          />
        </div>
        <div className="dashboard-hero-actions">
          <div className="bento-v2-segmented" role="tablist" aria-label="Dashboard mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "overview"}
              onClick={() => setMode("overview")}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "custom"}
              onClick={() => setMode("custom")}
            >
              Custom grid
            </button>
          </div>
          <IconButton
            label="Refresh dashboard"
            onClick={() => {
              setCanvasError("");
              void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
              if (keys.some((key) => key === "finance-cashflow" || key === "portfolio"))
                void queryClient.invalidateQueries({ queryKey: ["finance", "bootstrap"] });
              if (keys.includes("notes"))
                void queryClient.invalidateQueries({ queryKey: ["notes", "bootstrap"] });
              if (keys.includes("daily-routine"))
                void queryClient.invalidateQueries({ queryKey: ["weekly-scheduler", "bootstrap"] });
            }}
            disabled={!data || busy}
          >
            <RefreshCw size={17} />
          </IconButton>
          {mode === "custom" && !!missingStarter.length && (
            <Button variant="secondary" disabled={!data || busy} onClick={() => void addStarter()}>
              {isStarter
                ? "Use default dashboard"
                : `Add default reports (${missingStarter.length})`}
            </Button>
          )}
          <Button variant="primary" onClick={() => openDrawer()} disabled={!data || busy}>
            <Plus size={16} aria-hidden="true" /> Add widget
          </Button>
        </div>
      </div>
      {error && (
        <p className="dashboard-banner" role="alert">
          {error}
        </p>
      )}
      {!data ? (
        <Panel className="dashboard-empty">
          <p role="status">
            {dashboard.isLoading ? "Loading your canvas…" : "Dashboard unavailable."}
          </p>
        </Panel>
      ) : mode === "overview" ? (
        <BentoOverview
          overview={data.overview}
          time={summaries[7]}
          categories={data.categories}
          source={source}
        />
      ) : (
        <section
          className="dashboard-grid"
          aria-label="Dashboard canvas"
          ref={grid}
          data-arranging={!!drag}
        >
          {drag &&
            dragPreview &&
            widgets.some(
              (widget) => widget.id !== drag.widget.id && widgetsOverlap(widget, dragPreview),
            ) && (
              <div
                className="widget-drop-blocked"
                aria-hidden="true"
                style={{
                  gridColumn: `${dragPreview.gridX + 1} / span ${dragPreview.width}`,
                  gridRow: `${dragPreview.gridY + 1} / span ${dragPreview.height}`,
                }}
              />
            )}
          {visible.map((widget) => {
            const moving = drag?.widget.id === widget.id && dragPreview;
            const blocked =
              !!moving &&
              widgets.some((item) => item.id !== widget.id && widgetsOverlap(item, moving));
            const shown = moving && !blocked ? { ...widget, ...moving } : widget;
            const days = clampDays(widget.config.days);
            const report = buildWidgetReport(
              widget.widgetKey,
              widget.config,
              source,
              summaries[days],
            );
            return (
              <WidgetCard
                key={widget.id}
                widget={shown}
                report={report}
                reportMessage={
                  messages[widget.widgetKey] ??
                  (summaryLoading ? "Loading report…" : "Report unavailable.")
                }
                editable={!isStarter}
                interacting={!!moving}
                blocked={blocked}
                busy={busy}
                confirmingDelete={confirmDelete === widget.id}
                onStartMove={(event) => startDrag(widget, "move", event)}
                onStartResize={(edge, event) => startDrag(widget, "resize", event, edge)}
                onEdit={() => openDrawer(widget)}
                onRequestDelete={() => setConfirmDelete(widget.id)}
                onConfirmDelete={() => void remove(widget.id)}
                onCancelDelete={() => setConfirmDelete(undefined)}
              />
            );
          })}
        </section>
      )}
      {drawer && (
        <WidgetDrawer
          key={drawer.widget?.id ?? "create"}
          open
          initial={drawer.widget}
          source={source}
          existingWidgets={widgets}
          messages={messages}
          summaries={summaries}
          summaryLoading={summaryLoading}
          busy={busy}
          error={actionError}
          onPreview={previewReport}
          onSubmit={save}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
