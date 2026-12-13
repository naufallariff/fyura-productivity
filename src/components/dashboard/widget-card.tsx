"use client";

import Link from "next/link";
import { ArrowUpRight, GripVertical, PieChart, Settings2, Trash2 } from "lucide-react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import { ReportDetails } from "@/components/ui/report-details";
import type { WidgetReport } from "@/shared/dashboard/report-data";
import {
  WIDGET_CATALOG,
  clampDays,
  widgetChart,
  type DashboardWidget,
  type ResizeEdge,
} from "@/shared/dashboard/model";
import { WidgetReportContent } from "./widget-report-content";

const RESIZE_EDGES: readonly ResizeEdge[] = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];

interface WidgetCardProps {
  widget: DashboardWidget;
  report?: WidgetReport;
  reportMessage?: string;
  editable?: boolean;
  blocked?: boolean;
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
  report,
  reportMessage,
  editable = true,
  blocked = false,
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
  const title = widget.config.title ?? meta.title;
  const chart = widgetChart(widget.widgetKey, widget.config.chart, widget.config.metric);
  const days = clampDays(widget.config.days, meta.defaultDays);
  const subtitle = meta.supportsDays ? meta.source + ` / ${days}d` : meta.source;

  const gridStyle = previewOnly
    ? {
        maxInlineSize: `min(100%, max(208px, ${(widget.width / 12) * 100}%))`,
        blockSize: `min(${widget.height * 156 + (widget.height - 1) * 16}px, 58dvh)`,
      }
    : {
        gridColumn: `${widget.gridX + 1} / span ${widget.width}`,
        gridRow: `${widget.gridY + 1} / span ${widget.height}`,
      };

  return (
    <div
      style={gridStyle}
      data-wide={widget.width >= 7}
      className={`dashboard-widget-slot ${!previewOnly && editable ? "is-draggable" : ""} ${interacting ? "is-interacting" : ""} ${blocked ? "is-blocked" : ""}`}
    >
      <Panel
        tone={meta.tone}
        className="dashboard-widget"
        id={previewOnly ? undefined : `widget-${widget.id}`}
      >
        <div className="dashboard-widget-header">
          <div className="dashboard-widget-title">
            <span className="dashboard-widget-icon" aria-hidden="true">
              <PieChart size={17} />
            </span>
            <div className="dashboard-widget-title-text">
              <h2>{title}</h2>
              {subtitle && <p className="dashboard-widget-subtitle">{subtitle}</p>}
            </div>
          </div>

          {!previewOnly && editable && (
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
                  <IconButton
                    label={`Move ${title} (opens position controls)`}
                    className="dashboard-drag-handle"
                    onPointerDown={onStartMove}
                    onClick={onEdit}
                    disabled={busy}
                  >
                    <GripVertical size={16} />
                  </IconButton>
                  <IconButton label={`Configure ${title}`} onClick={onEdit} disabled={busy}>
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

        <div
          className="dashboard-widget-body"
          role="region"
          aria-label={title + " report"}
          tabIndex={0}
        >
          {report ? (
            <WidgetReportContent
              report={report}
              chart={chart}
              label={title}
              rowLimit={widget.config.rowLimit ?? 5}
            />
          ) : (
            <p className="dashboard-widget-subtitle" role="status">
              {reportMessage ?? "Report unavailable."}
            </p>
          )}
        </div>

        {!previewOnly && (
          <div className="dashboard-widget-footer">
            <Link href={meta.href} className="dashboard-widget-link">
              {meta.linkLabel}
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <ReportDetails label="Calculation" title={title + " calculation"}>
              <p>{meta.purpose}</p>
              <p>{meta.calculation}</p>
              <small>{meta.source}</small>
            </ReportDetails>
          </div>
        )}

        {!previewOnly &&
          editable &&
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
