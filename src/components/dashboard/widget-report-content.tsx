"use client";

import { DataTable } from "@/components/ui/data-table";
import {
  DonutChart,
  HabitDotMatrix,
  MiniColumnPattern,
  StackedProportionStrip,
  WafflePattern,
} from "./widget-charts";
import { CashflowTrendChart, formatIdrFull } from "@/components/finance/finance-bento-charts";
import { formatMinutes, type WidgetChart, type WidgetKey } from "@/shared/dashboard/model";
import type { WidgetReport, WidgetRow, WidgetUnit } from "@/shared/dashboard/report-data";

function formatValue(value: number, unit: WidgetUnit): string {
  if (unit === "idr") return formatIdrFull(value);
  if (unit === "minutes") return formatMinutes(value);
  return unit === "percent" ? value + "%" : String(value);
}

function shortDateLabel(raw: string): string {
  const match = raw.match(/(\d{2}-\d{2})/);
  return match ? match[1]! : raw.slice(0, 6);
}

function ValuesTable({
  rows,
  unit,
  label,
}: {
  rows: WidgetRow[];
  unit: WidgetUnit;
  label: string;
}) {
  return (
    <DataTable
      ariaLabel={label}
      rows={rows.map((row, index) => ({ ...row, index }))}
      getRowKey={(row) => String(row.index)}
      showControls={false}
      columns={[
        {
          key: "label",
          label: "Label",
          priority: 1,
          filterable: false,
          render: (row) => (
            <>
              {row.label}
              {row.hint && <small>{row.hint}</small>}
            </>
          ),
        },
        {
          key: "value",
          label: "Value",
          priority: 1,
          filterable: false,
          render: (row) => formatValue(row.value, unit),
        },
      ]}
    />
  );
}

function TrendLine({ rows, unit, scale }: { rows: WidgetRow[]; unit: WidgetUnit; scale?: number }) {
  const low = Math.min(0, ...rows.map((row) => row.value));
  const high = Math.max(1, scale ?? 0, ...rows.map((row) => row.value));
  const x = (index: number) => (rows.length === 1 ? 160 : 12 + (296 * index) / (rows.length - 1));
  const y = (value: number) => 112 - (100 * (value - low)) / (high - low);
  return (
    <div className="widget-line">
      <svg
        viewBox="0 0 320 124"
        preserveAspectRatio="none"
        role="img"
        aria-label={rows.map((row) => row.label + " " + formatValue(row.value, unit)).join(", ")}
      >
        <line x1="0" x2="320" y1={y(0)} y2={y(0)} className="widget-line-zero" />
        <polyline
          points={rows.map((row, index) => x(index) + "," + y(row.value)).join(" ")}
          className="widget-line-path"
        />
        {rows.map((row, index) => (
          <circle key={index} cx={x(index)} cy={y(row.value)} r="3.5" />
        ))}
      </svg>
      <div className="widget-line-labels">
        <span>{rows[0]?.label}</span>
        {rows.length > 1 && <span>{rows.at(-1)?.label}</span>}
      </div>
    </div>
  );
}

export function WidgetReportContent({
  widgetKey,
  report,
  chart,
  label,
  rowLimit,
}: {
  widgetKey?: WidgetKey;
  report: WidgetReport;
  chart: WidgetChart;
  label: string;
  rowLimit: number;
}) {
  const unit = report.unit;
  const primary =
    report.primary.value === null
      ? "-"
      : formatValue(report.primary.value, report.primary.unit ?? unit);
  const series = report.rows.map((row, i) => ({
    id: String(i),
    ...row,
    label: widgetKey === "night-sleep" ? shortDateLabel(row.label) : row.label,
    color:
      row.color ??
      ["var(--aqua)", "var(--violet)", "var(--lime)", "var(--pink)", "var(--orange)"][i % 5]!,
  }));

  if (chart === "donut") {
    return (
      <div className="widget-report-content widget-donut-row">
        <DonutChart
          centerLabel={report.primary.label}
          centerValue={primary}
          segments={series}
          size={92}
          strokeWidth={10}
          ariaLabel={label}
        />
        {series.length > 0 ? (
          <ul className="widget-legend">
            {series.slice(0, Math.min(4, rowLimit)).map((row) => (
              <li key={row.id}>
                <span>
                  <i style={{ backgroundColor: row.color }} aria-hidden="true" />
                  {row.label}
                </span>
                <strong>{row.hint ?? formatValue(row.value, unit)}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-widget-subtitle">No records.</p>
        )}
      </div>
    );
  }

  return (
    <div className="widget-report-content">
      <div className="dashboard-primary-stat">
        <strong>{primary}</strong>
        <span>{report.primary.label}</span>
      </div>
      {report.rows.length === 0 ? (
        <p className="dashboard-widget-subtitle">No records.</p>
      ) : (
        <>
          {chart === "bars" && widgetKey === "night-sleep" && (
            <MiniColumnPattern
              ariaLabel={label}
              segments={series.slice(0, rowLimit)}
              format={(value) => formatValue(value, unit)}
              targetValue={480}
            />
          )}
          {chart === "bars" && widgetKey === "job-pipeline" && (
            <WafflePattern
              ariaLabel={label}
              segments={series.slice(0, rowLimit)}
              format={(value) => formatValue(value, unit)}
            />
          )}
          {chart === "bars" && widgetKey === "daily-routine" && (
            <HabitDotMatrix
              ariaLabel={label}
              segments={series.slice(0, rowLimit)}
              format={(value) => formatValue(value, unit)}
            />
          )}
          {chart === "bars" &&
            widgetKey !== "night-sleep" &&
            widgetKey !== "job-pipeline" &&
            widgetKey !== "daily-routine" && (
              <StackedProportionStrip
                ariaLabel={label}
                segments={series.slice(0, rowLimit)}
                format={(value) => formatValue(value, unit)}
              />
            )}
          {chart === "table" && (
            <ValuesTable rows={report.rows.slice(0, rowLimit)} label={label} unit={unit} />
          )}
          {chart === "trend" && report.months && (
            <CashflowTrendChart points={report.months} maxPoints={report.months.length} />
          )}
          {chart === "line" && <TrendLine rows={report.rows} unit={unit} scale={report.scale} />}
        </>
      )}
    </div>
  );
}
