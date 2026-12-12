"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Plus, RefreshCw } from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { ModuleAmbientBar } from "@/components/foundation/module-ambient-bar";
import { Button, IconButton } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { getTimeSummary } from "@/client/daily-tracker";
import {
  createDashboardWidget,
  deleteDashboardWidget,
  getDashboardBootstrap,
  updateDashboardWidget,
  type DashboardBootstrapPayload,
} from "@/client/dashboard";
import { localDate, type TimeSummary } from "@/shared/daily-tracker/model";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  WIDGET_CATALOG,
  clampDays,
  formatMinutes,
  snapMovedWidget,
  snapResizedWidget,
  sortWidgets,
  summarizeOverviewTasks,
  widgetDateRange,
  type DashboardWidget,
  type DashboardWidgetInput,
  type ResizeEdge,
} from "@/shared/dashboard/model";
import { WorkspaceReports } from "./workspace-reports";
import { WidgetCard } from "./widget-card";
import { WidgetDrawer } from "./widget-drawer";
import "./dashboard.css";

type DrawerState = { type: "create" } | { type: "edit"; widget: DashboardWidget } | null;

interface CanvasInteraction {
  id: string;
  mode: "move" | "resize";
  edge?: ResizeEdge;
  startX: number;
  startY: number;
  origin: { gridX: number; gridY: number; width: number; height: number };
  preview: { gridX: number; gridY: number; width: number; height: number };
}

const EMPTY_WIDGETS: DashboardWidget[] = [];

export function DashboardView({
  timezone,
  initialData,
}: {
  timezone: string;
  initialData?: DashboardBootstrapPayload;
}) {
  const queryClient = useQueryClient();
  const dashboardQuery = useQuery({
    queryKey: ["dashboard", "bootstrap"],
    queryFn: ({ signal }) => getDashboardBootstrap(signal),
    initialData,
  });

  const data = dashboardQuery.data;
  const widgets = data?.widgets ?? EMPTY_WIDGETS;
  const overview = data?.overview ?? null;
  const categories = data?.categories ?? [];
  const jobStatuses = data?.jobStatuses ?? [];

  const [extraDays, setExtraDays] = useState<number[]>([]);
  const [mutationError, setMutationError] = useState("");
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [interaction, setInteraction] = useState<CanvasInteraction | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const widgetsRef = useRef(widgets);
  const mutationLock = useRef(false);

  useEffect(() => {
    widgetsRef.current = widgets;
  }, [widgets]);

  const reload = useCallback(() => {
    setMutationError("");
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }, [queryClient]);

  const loading = dashboardQuery.isLoading && !data;
  const error =
    mutationError ||
    (dashboardQuery.isError
      ? dashboardQuery.error instanceof Error
        ? dashboardQuery.error.message
        : "Could not load dashboard."
      : "");
  const today = overview?.today ?? localDate(new Date(), timezone);

  const missingDays = [
    ...new Set([
      7,
      ...extraDays,
      ...widgets
        .filter((w) => WIDGET_CATALOG[w.widgetKey].supportsDays)
        .map((w) => clampDays(w.config.days, WIDGET_CATALOG[w.widgetKey].defaultDays)),
    ]),
  ]
    .filter((days) => !data?.summaries[days])
    .sort((a, b) => a - b);

  const extraSummaryQueries = useQueries({
    queries: missingDays.map((days) => {
      const range = widgetDateRange(today, days, timezone);
      return {
        queryKey: ["dashboard", "time-summary", today, timezone, days],
        queryFn: ({ signal }) => getTimeSummary({ from: range.from, until: range.until }, signal),
        enabled: Boolean(data),
      };
    }),
  });

  const summaries: Record<number, TimeSummary> = { ...(data?.summaries ?? {}) };
  missingDays.forEach((days, index) => {
    const result = extraSummaryQueries[index]?.data;
    if (result) summaries[days] = result;
  });
  const summaryLoading = (loading || extraSummaryQueries.some((q) => q.isLoading)) && !error;

  const commitPlacement = useCallback(
    async (id: string, next: { gridX: number; gridY: number; width: number; height: number }) => {
      const previous = queryClient.getQueryData<DashboardBootstrapPayload>([
        "dashboard",
        "bootstrap",
      ]);
      queryClient.setQueryData<DashboardBootstrapPayload>(["dashboard", "bootstrap"], (current) =>
        current
          ? {
              ...current,
              widgets: sortWidgets(
                current.widgets.map((item) => (item.id === id ? { ...item, ...next } : item)),
              ),
            }
          : current,
      );
      setMutationError("");
      try {
        const updated = await updateDashboardWidget(id, next);
        queryClient.setQueryData<DashboardBootstrapPayload>(
          ["dashboard", "bootstrap"],
          (current) =>
            current
              ? {
                  ...current,
                  widgets: sortWidgets(
                    current.widgets.map((item) => (item.id === updated.id ? updated : item)),
                  ),
                }
              : current,
        );
      } catch (err) {
        if (previous) queryClient.setQueryData(["dashboard", "bootstrap"], previous);
        setMutationError(err instanceof Error ? err.message : "Could not save widget layout.");
      }
    },
    [queryClient],
  );

  const interactionId = interaction?.id;
  const interactionMode = interaction?.mode;
  const interactionEdge = interaction?.edge;
  const interactionStartX = interaction?.startX ?? 0;
  const interactionStartY = interaction?.startY ?? 0;
  const interactionOrigin = interaction?.origin;

  useEffect(() => {
    if (!interactionId || !interactionMode || !interactionOrigin) return;
    let frame = 0;
    let latestX = interactionStartX;
    let latestY = interactionStartY;

    function updatePreview() {
      frame = 0;
      const grid = gridRef.current;
      if (!grid || !interactionOrigin) return;
      const rect = grid.getBoundingClientRect();
      const colStep = (rect.width + 16) / 12;
      const rowStep = 172;
      const deltaCols = Math.round((latestX - interactionStartX) / colStep);
      const deltaRows = Math.round((latestY - interactionStartY) / rowStep);
      const widget = widgetsRef.current.find((w) => w.id === interactionId);
      const meta = widget ? WIDGET_CATALOG[widget.widgetKey] : undefined;
      const preview =
        interactionMode === "move"
          ? snapMovedWidget(interactionOrigin, deltaCols, deltaRows)
          : snapResizedWidget(
              interactionOrigin,
              deltaCols,
              deltaRows,
              meta?.minWidth ?? 3,
              meta?.minHeight ?? 1,
              interactionEdge ?? "se",
            );
      setInteraction((current) => {
        if (!current) return null;
        if (
          current.preview.gridX === preview.gridX &&
          current.preview.gridY === preview.gridY &&
          current.preview.width === preview.width &&
          current.preview.height === preview.height
        ) {
          return current;
        }
        return { ...current, preview };
      });
    }

    function onPointerMove(event: PointerEvent) {
      latestX = event.clientX;
      latestY = event.clientY;
      if (!frame) frame = requestAnimationFrame(updatePreview);
    }

    function onPointerUp() {
      if (frame) cancelAnimationFrame(frame);
      setInteraction((current) => {
        if (!current) return null;
        const changed =
          current.preview.gridX !== current.origin.gridX ||
          current.preview.gridY !== current.origin.gridY ||
          current.preview.width !== current.origin.width ||
          current.preview.height !== current.origin.height;
        if (changed) {
          void commitPlacement(current.id, current.preview);
        }
        return null;
      });
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp, { once: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [
    interactionId,
    interactionMode,
    interactionEdge,
    interactionStartX,
    interactionStartY,
    interactionOrigin,
    commitPlacement,
  ]);

  function startCanvasInteraction(
    widget: DashboardWidget,
    mode: "move" | "resize",
    event: ReactPointerEvent<HTMLElement>,
    edge?: ResizeEdge,
  ) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    const origin = {
      gridX: widget.gridX,
      gridY: widget.gridY,
      width: widget.width,
      height: widget.height,
    };
    setInteraction({
      id: widget.id,
      mode,
      edge,
      startX: event.clientX,
      startY: event.clientY,
      origin,
      preview: origin,
    });
  }

  function closeDrawer() {
    if (busy) return;
    setDrawer(null);
    setActionError("");
  }

  async function handleSaveWidget(input: DashboardWidgetInput) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    setBusy(true);
    setActionError("");
    try {
      if (drawer?.type === "edit") {
        const updated = await updateDashboardWidget(drawer.widget.id, {
          gridX: input.gridX,
          gridY: input.gridY,
          width: input.width,
          height: input.height,
          ...(input.config ? { config: input.config } : {}),
        });
        queryClient.setQueryData<DashboardBootstrapPayload>(
          ["dashboard", "bootstrap"],
          (current) =>
            current
              ? {
                  ...current,
                  widgets: sortWidgets(
                    current.widgets.map((item) => (item.id === updated.id ? updated : item)),
                  ),
                }
              : current,
        );
      } else {
        const created = await createDashboardWidget(input);
        queryClient.setQueryData<DashboardBootstrapPayload>(
          ["dashboard", "bootstrap"],
          (current) =>
            current ? { ...current, widgets: sortWidgets([...current.widgets, created]) } : current,
        );
      }
      setDrawer(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not save widget.");
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  async function handleInitializeLayout() {
    if (mutationLock.current || widgets.length > 0) return;
    mutationLock.current = true;
    setBusy(true);
    setMutationError("");
    try {
      const created = await Promise.all(
        DEFAULT_DASHBOARD_LAYOUT.map((spec) => createDashboardWidget(spec)),
      );
      queryClient.setQueryData<DashboardBootstrapPayload>(["dashboard", "bootstrap"], (current) =>
        current ? { ...current, widgets: sortWidgets(created) } : current,
      );
    } catch (err) {
      setMutationError(err instanceof Error ? err.message : "Could not initialize bento layout.");
      reload();
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  async function handleDeleteWidget(id: string) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    const previous = queryClient.getQueryData<DashboardBootstrapPayload>([
      "dashboard",
      "bootstrap",
    ]);
    queryClient.setQueryData<DashboardBootstrapPayload>(["dashboard", "bootstrap"], (current) =>
      current ? { ...current, widgets: current.widgets.filter((item) => item.id !== id) } : current,
    );
    setConfirmDeleteId(null);
    setMutationError("");
    try {
      await deleteDashboardWidget(id);
    } catch (err) {
      if (previous) queryClient.setQueryData(["dashboard", "bootstrap"], previous);
      setMutationError(err instanceof Error ? err.message : "Could not remove widget.");
    } finally {
      mutationLock.current = false;
    }
  }

  const weekSummary = summaries[7];
  const taskStats = overview ? summarizeOverviewTasks(overview.tasks) : null;
  const activeApps = overview ? overview.jobPipeline.reduce((sum, item) => sum + item.total, 0) : 0;

  return (
    <div className="dashboard-workspace">
      <PageHeading
        eyebrow="Workspace"
        title="Dashboard"
        description="Your KPI command center and customizable bento canvas."
      />

      <Panel tone="ink" className="dashboard-intro">
        <HeroOrbits variant="dashboard" />
        <div>
          <p className="dashboard-eyebrow">WORKSPACE PULSE</p>
          <h2>
            See the whole picture.
            <br />
            Move with clarity.
          </h2>
          <p>Time spent, projects in motion, and opportunities ahead—all in one quiet view.</p>
        </div>
        <div className="dashboard-intro-icon" aria-hidden="true">
          <LayoutDashboard size={32} />
        </div>
      </Panel>

      <ModuleAmbientBar caption="One quiet view of your day." timezone={timezone} />

      <div className="dashboard-hero-actions">
        <IconButton label="Refresh dashboard" onClick={reload} disabled={loading || busy}>
          <RefreshCw size={17} />
        </IconButton>
        <Button
          variant="primary"
          onClick={() => {
            setActionError("");
            setDrawer({ type: "create" });
          }}
          disabled={busy}
        >
          <Plus size={16} aria-hidden="true" />
          Add widget
        </Button>
      </div>

      <section className="dashboard-kpi-strip" aria-label="Default key metrics">
        <Panel tone="neutral" className="dashboard-kpi-tile dashboard-kpi-tile--lime">
          <span>7-day unique activity</span>
          <strong>{weekSummary ? formatMinutes(weekSummary.uniqueMinutes) : "—"}</strong>
          <small>Overlap and Night Sleep excluded</small>
        </Panel>
        <Panel tone="neutral" className="dashboard-kpi-tile">
          <span>7-day focus time</span>
          <strong>{weekSummary ? formatMinutes(weekSummary.focusMinutes) : "—"}</strong>
          <small>Focus-marked categories</small>
        </Panel>
        <Panel tone="neutral" className="dashboard-kpi-tile dashboard-kpi-tile--violet">
          <span>Active projects</span>
          <strong>{overview ? overview.activeProjects : "—"}</strong>
          <small>
            {taskStats ? `${taskStats.done}/${taskStats.total} tasks done` : "Loading tasks"}
          </small>
        </Panel>
        <Panel tone="neutral" className="dashboard-kpi-tile dashboard-kpi-tile--pink">
          <span>Active job pipeline</span>
          <strong>{overview ? activeApps : "—"}</strong>
          <small>{overview ? `${overview.followUpsDue} follow-ups due` : "Loading pipeline"}</small>
        </Panel>
      </section>

      {error && (
        <div className="dashboard-banner" role="alert">
          <span>{error}</span>
          <Button variant="secondary" onClick={reload} disabled={busy}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <Panel tone="neutral" className="dashboard-empty">
          <p>Loading your bento canvas...</p>
        </Panel>
      ) : widgets.length === 0 ? (
        <Panel tone="neutral" className="dashboard-empty">
          <h2>Your bento canvas is ready</h2>
          <p>
            Default KPIs are live above. Add individual widgets from the right-side builder or
            initialize the asymmetric bento layout below.
          </p>
          <div className="dashboard-empty-actions">
            <Button variant="primary" onClick={() => void handleInitializeLayout()} disabled={busy}>
              {busy ? "Initializing..." : "Initialize bento layout"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setActionError("");
                setDrawer({ type: "create" });
              }}
              disabled={busy}
            >
              Open widget builder
            </Button>
          </div>
        </Panel>
      ) : (
        <div className={`dashboard-canvas-wrap ${interaction ? "is-arranging" : ""}`}>
          <div className="dashboard-canvas-guides" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <div key={index} className="dashboard-canvas-guide-col" />
            ))}
          </div>
          <div ref={gridRef} className="dashboard-grid">
            {widgets.map((widget) => {
              const displayWidget =
                interaction?.id === widget.id ? { ...widget, ...interaction.preview } : widget;
              const meta = WIDGET_CATALOG[widget.widgetKey];
              const days = clampDays(widget.config.days, meta.defaultDays);
              return (
                <WidgetCard
                  key={widget.id}
                  widget={displayWidget}
                  overview={overview}
                  categories={categories}
                  jobStatuses={jobStatuses}
                  timeSummary={meta.supportsDays ? summaries[days] : undefined}
                  summaryLoading={summaryLoading}
                  interacting={interaction?.id === widget.id}
                  confirmingDelete={confirmDeleteId === widget.id}
                  busy={busy}
                  onStartMove={(e) => startCanvasInteraction(widget, "move", e)}
                  onStartResize={(edge, e) => startCanvasInteraction(widget, "resize", e, edge)}
                  onEdit={() => {
                    setActionError("");
                    setDrawer({ type: "edit", widget });
                  }}
                  onRequestDelete={() => setConfirmDeleteId(widget.id)}
                  onConfirmDelete={() => void handleDeleteWidget(widget.id)}
                  onCancelDelete={() => setConfirmDeleteId(null)}
                />
              );
            })}
          </div>
        </div>
      )}

      <WorkspaceReports
        summary={weekSummary}
        today={today}
        timezone={timezone}
        error={dashboardQuery.isError || extraSummaryQueries.some((q) => q.isError)}
      />

      <WidgetDrawer
        key={drawer ? (drawer.type === "edit" ? drawer.widget.id : "create") : "closed"}
        open={drawer !== null}
        mode={drawer?.type === "edit" ? "edit" : "create"}
        initial={drawer?.type === "edit" ? drawer.widget : undefined}
        existingWidgets={widgets}
        overview={overview}
        categories={categories}
        jobStatuses={jobStatuses}
        summaries={summaries}
        summaryLoading={summaryLoading}
        busy={busy}
        error={actionError}
        onRequestDays={(d) => setExtraDays((prev) => (prev.includes(d) ? prev : [...prev, d]))}
        onSubmit={handleSaveWidget}
        onClose={closeDrawer}
      />
    </div>
  );
}
