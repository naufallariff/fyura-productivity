"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Clock,
  Columns3,
  PieChart,
  Settings2,
  Trash2,
} from "lucide-react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import type { ActivityCategory, TimeSummary } from "@/shared/daily-tracker/model";
import type { JobStatus } from "@/shared/job-tracker/model";
import {
  WIDGET_CATALOG,
  clampDays,
  formatMinutes,
  summarizeJobPipeline,
  summarizeOverviewTasks,
  type DashboardWidget,
  type OverviewData,
  type ResizeEdge,
  type WidgetKey,
} from "@/shared/dashboard/model";

const WIDGET_ICONS: Record<WidgetKey, typeof Clock> = {
  "tracked-time": Clock,
  "time-allocation": PieChart,
  "project-progress": Columns3,
  "job-pipeline": BriefcaseBusiness,
};

const RESIZE_EDGES: readonly ResizeEdge[] = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];

interface WidgetCardProps {
  widget: DashboardWidget;
  overview: OverviewData | null;
  categories: readonly ActivityCategory[];
  jobStatuses: readonly JobStatus[];
  timeSummary: TimeSummary | undefined;
  summaryLoading: boolean;
  previewOnly?: boolean;
  interacting?: boolean;
  confirmingDelete?: boolean;
  busy?: boolean;
  onStartMove?: (event: ReactPointerEvent<HTMLElement>) => void;
  onStartResize?: (edge: ResizeEdge, event: ReactPointerEvent<HTMLDivElement>) => void;
  onEdit?: () => void;
  onRequestDelete?: () => void;
  onConfirmDelete?: () => void;
  onCancelDelete?: () => void;
}

export function WidgetCard({
  widget,
  overview,
  categories,
  jobStatuses,
  timeSummary,
  summaryLoading,
  previewOnly = false,
  interacting = false,
  confirmingDelete = false,
  busy = false,
  onStartMove,
  onStartResize,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}: WidgetCardProps) {
  const meta = WIDGET_CATALOG[widget.widgetKey];
  const Icon = WIDGET_ICONS[widget.widgetKey];
  const days = clampDays(widget.config.days, meta.defaultDays);
  const subtitle = meta.supportsDays
    ? `Last ${days} ${days === 1 ? "day" : "days"}`
    : meta.description;

  const gridStyle = previewOnly
    ? undefined
    : {
        gridColumn: `${widget.gridX + 1} / span ${widget.width}`,
        gridRow: `${widget.gridY + 1} / span ${widget.height}`,
      };

  function handleCardPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (previewOnly || !onStartMove) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, select, textarea, [data-resize-edge]")) return;
    onStartMove(event);
  }

  return (
    <div
      style={gridStyle}
      onPointerDown={handleCardPointerDown}
      className={`dashboard-widget-slot ${!previewOnly ? "is-draggable" : ""} ${interacting ? "is-interacting" : ""}`}
    >
      <Panel
        tone={meta.tone}
        className="dashboard-widget"
        id={previewOnly ? undefined : `widget-${widget.id}`}
      >
        <div className="dashboard-widget-header">
          <div className="dashboard-widget-title">
            <span className="dashboard-widget-icon" aria-hidden="true">
              <Icon size={17} />
            </span>
            <div>
              <h2>{meta.title}</h2>
              <p className="dashboard-widget-subtitle">{subtitle}</p>
            </div>
          </div>

          {!previewOnly && (
            <div className="dashboard-widget-actions">
              {confirmingDelete ? (
                <>
                  <Button
                    variant="danger"
                    onClick={onConfirmDelete}
                    disabled={busy}
                    aria-label={`Confirm remove ${meta.title}`}
                  >
                    Remove
                  </Button>
                  <Button variant="ghost" onClick={onCancelDelete} disabled={busy}>
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  <IconButton label={`Configure ${meta.title}`} onClick={onEdit} disabled={busy}>
                    <Settings2 size={16} />
                  </IconButton>
                  <IconButton
                    label={`Remove ${meta.title}`}
                    onClick={onRequestDelete}
                    disabled={busy}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </>
              )}
            </div>
          )}
        </div>

        <div className="dashboard-widget-body">
          {widget.widgetKey === "tracked-time" && (
            <TrackedTimeBody summary={timeSummary} loading={summaryLoading} />
          )}
          {widget.widgetKey === "time-allocation" && (
            <TimeAllocationBody
              summary={timeSummary}
              categories={categories}
              loading={summaryLoading}
            />
          )}
          {widget.widgetKey === "project-progress" && <ProjectProgressBody overview={overview} />}
          {widget.widgetKey === "job-pipeline" && (
            <JobPipelineBody overview={overview} statuses={jobStatuses} />
          )}
        </div>

        {!previewOnly && (
          <div className="dashboard-widget-footer">
            <Link href={meta.href} className="dashboard-widget-link">
              {meta.linkLabel}
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        )}

        {!previewOnly &&
          RESIZE_EDGES.map((edge) => (
            <div
              key={edge}
              data-resize-edge={edge}
              className={`dashboard-resize-edge dashboard-resize-edge--${edge}`}
              aria-hidden="true"
              onPointerDown={(event) => {
                event.stopPropagation();
                onStartResize?.(edge, event);
              }}
            />
          ))}
      </Panel>
    </div>
  );
}

function TrackedTimeBody({
  summary,
  loading,
}: {
  summary: TimeSummary | undefined;
  loading: boolean;
}) {
  if (loading && !summary) {
    return <p className="dashboard-widget-subtitle">Loading recorded time blocks...</p>;
  }
  if (!summary) {
    return <p className="dashboard-widget-subtitle">Time summary is unavailable.</p>;
  }
  return (
    <>
      <div className="dashboard-primary-stat">
        <span>Unique elapsed time</span>
        <strong>{formatMinutes(summary.uniqueMinutes)}</strong>
      </div>
      <div className="dashboard-stat-grid">
        <div className="dashboard-stat-cell">
          <span>Focus categories</span>
          <strong>{formatMinutes(summary.focusMinutes)}</strong>
        </div>
        <div className="dashboard-stat-cell">
          <span>Total recorded</span>
          <strong>{formatMinutes(summary.recordedMinutes)}</strong>
        </div>
        <div className="dashboard-stat-cell">
          <span>Overlap</span>
          <strong>{formatMinutes(summary.overlapMinutes)}</strong>
        </div>
      </div>
    </>
  );
}

function TimeAllocationBody({
  summary,
  categories,
  loading,
}: {
  summary: TimeSummary | undefined;
  categories: readonly ActivityCategory[];
  loading: boolean;
}) {
  if (loading && !summary) {
    return <p className="dashboard-widget-subtitle">Loading category allocation...</p>;
  }
  if (!summary || summary.categories.length === 0) {
    return <p className="dashboard-widget-subtitle">No time blocks recorded in this period yet.</p>;
  }
  const byId = new Map(categories.map((cat) => [cat.id, cat]));
  const totalRecorded = summary.categories.reduce((sum, item) => sum + item.minutes, 0);
  const topCategories = summary.categories.slice(0, 5);

  return (
    <>
      <p className="dashboard-widget-subtitle">Summed recorded duration by category</p>
      <ul className="dashboard-list">
        {topCategories.map((entry) => {
          const category = byId.get(entry.categoryId);
          const share = totalRecorded > 0 ? Math.round((entry.minutes / totalRecorded) * 100) : 0;
          const label = category
            ? `${category.name}${category.archivedAt ? " (Archived)" : ""}`
            : "Unknown category";
          return (
            <li key={entry.categoryId} className="dashboard-list-row">
              <div className="dashboard-list-meta">
                <span className="dashboard-list-label">
                  <span
                    className="dashboard-swatch"
                    style={{ background: category?.color ?? "var(--accent)" }}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                <span>
                  {formatMinutes(entry.minutes)} ({share}%)
                </span>
              </div>
              <div className="dashboard-bar-track" aria-hidden="true">
                <div
                  className="dashboard-bar-fill"
                  style={{
                    width: `${Math.max(4, share)}%`,
                    background: category?.color ?? "var(--accent)",
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ProjectProgressBody({ overview }: { overview: OverviewData | null }) {
  if (!overview) {
    return <p className="dashboard-widget-subtitle">Project overview is unavailable.</p>;
  }
  const summary = summarizeOverviewTasks(overview.tasks);
  return (
    <>
      <div className="dashboard-stat-grid">
        <div className="dashboard-stat-cell">
          <span>Active projects</span>
          <strong>{overview.activeProjects}</strong>
        </div>
        <div className="dashboard-stat-cell">
          <span>Done tasks</span>
          <strong>{summary.done}</strong>
        </div>
        <div className="dashboard-stat-cell">
          <span>Remaining</span>
          <strong>{summary.remaining}</strong>
        </div>
      </div>

      <div className="dashboard-list-row">
        <div className="dashboard-list-meta">
          <span>Completion by Done columns</span>
          <span>
            {summary.total > 0
              ? `${summary.percent}% (${summary.done}/${summary.total})`
              : "No active tasks"}
          </span>
        </div>
        <div
          className="dashboard-bar-track"
          role="progressbar"
          aria-label="Project task completion"
          aria-valuenow={summary.percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="dashboard-bar-fill" style={{ width: `${summary.percent}%` }} />
        </div>
      </div>
    </>
  );
}

function JobPipelineBody({
  overview,
  statuses,
}: {
  overview: OverviewData | null;
  statuses: readonly JobStatus[];
}) {
  if (!overview) {
    return <p className="dashboard-widget-subtitle">Job pipeline is unavailable.</p>;
  }
  const summary = summarizeJobPipeline(overview.jobPipeline, statuses);
  return (
    <>
      <div className="dashboard-outcome-row">
        <span className="dashboard-pill dashboard-pill--lime">
          Active: {summary.totalApplications}
        </span>
        <span
          className={`dashboard-pill ${overview.followUpsDue > 0 ? "dashboard-pill--pink" : ""}`}
        >
          Follow-ups due: {overview.followUpsDue}
        </span>
        {summary.outcomeTotals.open > 0 && (
          <span className="dashboard-pill">Open: {summary.outcomeTotals.open}</span>
        )}
        {summary.outcomeTotals.successful > 0 && (
          <span className="dashboard-pill">Successful: {summary.outcomeTotals.successful}</span>
        )}
        {summary.outcomeTotals.unclassified > 0 && (
          <span className="dashboard-pill">Unclassified: {summary.outcomeTotals.unclassified}</span>
        )}
      </div>

      {summary.stages.length === 0 ? (
        <p className="dashboard-widget-subtitle">No active job applications recorded yet.</p>
      ) : (
        <ul className="dashboard-list">
          {summary.stages.slice(0, 6).map((stage) => (
            <li key={stage.status} className="dashboard-list-meta">
              <span>{stage.status}</span>
              <strong>{stage.total}</strong>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
