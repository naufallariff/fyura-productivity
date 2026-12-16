"use client";

import { useState } from "react";
import "@/styles/modules/cashflow-trend.css";
import type { MonthlyCashflowPoint } from "@/shared/finance/analytics";

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  pct: number;
  color: string;
}

export function formatIdrCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}Rp ${Math.round(abs / 1_000)}K`;
  return `${sign}Rp ${Math.round(abs)}`;
}

export function formatIdrFull(value: number): string {
  const abs = Math.round(Math.abs(value));
  const formatted = new Intl.NumberFormat("id-ID").format(abs);
  return value < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function DonutChart({
  slices,
  centerLabel,
  centerValue,
  onSliceClick,
  activeKey,
}: {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  onSliceClick?: (key: string) => void;
  activeKey?: string;
}) {
  const valid = slices.filter((s) => s.value > 0);
  const total = valid.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = valid.reduce<{
    offset: number;
    items: (DonutSlice & { dash: number; offset: number })[];
  }>(
    (acc, slice) => {
      const ratio = slice.value / total;
      const dash = ratio * circumference;
      acc.items.push({ ...slice, dash, offset: acc.offset });
      acc.offset += dash;
      return acc;
    },
    { offset: 0, items: [] },
  ).items;

  return (
    <div className="finance-donut-wrap">
      <div className="finance-donut-svg-box">
        <svg
          viewBox="0 0 150 150"
          className="finance-donut-svg"
          role="img"
          aria-label={centerLabel}
        >
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="18"
          />
          {segments.map((seg) => (
            <circle
              key={seg.key}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={activeKey === seg.key ? 22 : 18}
              strokeDasharray={`${seg.dash} ${circumference}`}
              strokeDashoffset={-seg.offset}
              transform="rotate(-90 75 75)"
              style={{
                cursor: onSliceClick ? "pointer" : "default",
                transition: "stroke-width 0.2s",
              }}
              onClick={() => onSliceClick?.(seg.key)}
            />
          ))}
        </svg>
        <div className="finance-donut-center">
          <span>{centerLabel}</span>
          <strong>{centerValue}</strong>
        </div>
      </div>

      <div className="finance-donut-legend">
        {slices.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`finance-legend-row ${activeKey === s.key ? "is-active" : ""}`}
            onClick={() => onSliceClick?.(s.key)}
            disabled={!onSliceClick}
          >
            <span className="finance-legend-dot" style={{ background: s.color }} />
            <span className="finance-legend-label">{s.label}</span>
            <strong>{s.pct}%</strong>
            <small>{formatIdrCompact(s.value)}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

export function CashflowTrendChart({
  points,
  maxPoints = 6,
}: {
  points: MonthlyCashflowPoint[];
  maxPoints?: number;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  if (!points.length) {
    return <p className="field-hint">No monthly cashflow records match the current filter.</p>;
  }

  const visiblePoints = points.slice(-maxPoints);
  const maxVal = Math.max(1, ...visiblePoints.flatMap((p) => [p.inflow, p.outflow]));
  const activePoint =
    visiblePoints.find((p) => p.key === hoveredKey) ?? visiblePoints[visiblePoints.length - 1]!;

  return (
    <div className="finance-trend">
      <div className="finance-trend-summary" aria-live="polite">
        <strong>{activePoint.label}</strong>
        <span>
          Inflow: <b style={{ color: "var(--lime)" }}>{formatIdrCompact(activePoint.inflow)}</b> ·
          Outflow: <b style={{ color: "var(--aqua)" }}>{formatIdrCompact(activePoint.outflow)}</b> ·
          Net:{" "}
          <b className={activePoint.net >= 0 ? "finance-flow-pos" : "finance-flow-neg"}>
            {activePoint.net >= 0 ? "+" : ""}
            {formatIdrCompact(activePoint.net)}
          </b>
        </span>
      </div>

      <div className="finance-trend-chart" data-long={visiblePoints.length > 6}>
        <div className="finance-trend-yaxis" aria-hidden="true">
          <span>{formatIdrCompact(maxVal)}</span>
          <span>{formatIdrCompact(Math.round(maxVal / 2))}</span>
          <span>Rp 0</span>
        </div>

        <div className="finance-trend-bars">
          {visiblePoints.map((p) => {
            const inHeight = Math.round((p.inflow / maxVal) * 100);
            const outHeight = Math.round((p.outflow / maxVal) * 100);
            const isSelected = p.key === activePoint.key;
            return (
              <button
                key={p.key}
                type="button"
                className={`finance-trend-col ${isSelected ? "is-selected" : ""}`}
                onMouseEnter={() => setHoveredKey(p.key)}
                onFocus={() => setHoveredKey(p.key)}
                onClick={() => setHoveredKey(p.key)}
              >
                <div className="finance-trend-pair">
                  <span
                    className="finance-trend-bar finance-trend-bar--in"
                    style={{ height: `${inHeight}%` }}
                  />
                  <span
                    className="finance-trend-bar finance-trend-bar--out"
                    style={{ height: `${outHeight}%` }}
                  />
                </div>
                <small className="finance-trend-label">{p.label}</small>
                <small
                  className={p.net >= 0 ? "finance-trend-net is-pos" : "finance-trend-net is-neg"}
                >
                  {p.net >= 0 ? "+" : ""}
                  {formatIdrCompact(p.net)}
                </small>
              </button>
            );
          })}
        </div>
      </div>

      <div className="finance-trend-key">
        <span>
          <i className="finance-key-dot finance-key-dot--in" /> Inflow (Income)
        </span>
        <span>
          <i className="finance-key-dot finance-key-dot--out" /> Outflow (Spending)
        </span>
      </div>
    </div>
  );
}
