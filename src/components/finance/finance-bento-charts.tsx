"use client";

import { useState } from "react";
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
  hideLegend = false,
}: {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  onSliceClick?: (key: string) => void;
  activeKey?: string;
  hideLegend?: boolean;
}) {
  const valid = slices.filter((s) => s.value > 0);
  const total = valid.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 54;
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
    <div className="fin-donut-wrap">
      <div className="fin-donut-ring">
        <svg viewBox="0 0 140 140" className="fin-donut-svg" role="img" aria-label={centerLabel}>
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="16"
          />
          {segments.map((seg) => (
            <circle
              key={seg.key}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="16"
              strokeDasharray={`${seg.dash} ${circumference}`}
              strokeDashoffset={-seg.offset}
              transform="rotate(-90 70 70)"
              className={onSliceClick ? "is-clickable" : ""}
              opacity={activeKey && activeKey !== seg.key ? 0.35 : 1}
              onClick={() => onSliceClick?.(seg.key)}
            />
          ))}
        </svg>
        <div className="fin-donut-center">
          <small>{centerLabel}</small>
          <strong>{centerValue}</strong>
        </div>
      </div>

      {!hideLegend && (
        <div className="fin-donut-legend">
          {slices.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`fin-legend-row ${activeKey === s.key ? "is-active" : ""}`}
              onClick={() => onSliceClick?.(s.key)}
              disabled={!onSliceClick}
            >
              <span className="fin-legend-dot" style={{ background: s.color }} />
              <span className="fin-legend-label">{s.label}</span>
              <strong>{s.pct}%</strong>
              <small>{formatIdrCompact(s.value)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CashflowTrendChart({
  points,
  maxPoints = 6,
  showCumulative = false,
}: {
  points: MonthlyCashflowPoint[];
  maxPoints?: number;
  showCumulative?: boolean;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  if (!points.length) {
    return <p className="fin-muted">No monthly cashflow records match the current filter.</p>;
  }

  const visiblePoints = points.slice(-maxPoints);
  const maxVal = Math.max(1, ...visiblePoints.flatMap((p) => [p.inflow, p.outflow]));
  const activePoint =
    visiblePoints.find((p) => p.key === hoveredKey) ?? visiblePoints[visiblePoints.length - 1]!;

  const cumulativeValues = visiblePoints.reduce<number[]>((acc, p) => {
    const prev = acc.length ? acc[acc.length - 1]! : 0;
    acc.push(prev + p.net);
    return acc;
  }, []);
  const cumMin = Math.min(0, ...cumulativeValues);
  const cumMax = Math.max(1, ...cumulativeValues);
  const cumSpan = Math.max(1, cumMax - cumMin);

  return (
    <div className="fin-trend">
      <div className="fin-trend-summary" aria-live="polite">
        <span className="fin-trend-month">{activePoint.label}</span>
        <span className="fin-trend-stats">
          In <strong className="fin-lime">{formatIdrCompact(activePoint.inflow)}</strong> · Out{" "}
          <strong className="fin-aqua">{formatIdrCompact(activePoint.outflow)}</strong> · Net{" "}
          <strong className={activePoint.net >= 0 ? "fin-lime" : "fin-rose"}>
            {activePoint.net >= 0 ? "+" : ""}
            {formatIdrCompact(activePoint.net)}
          </strong>
        </span>
      </div>

      <div className="fin-trend-plot">
        <div className="fin-trend-axis" aria-hidden="true">
          <span>{formatIdrCompact(maxVal)}</span>
          <span>{formatIdrCompact(maxVal / 2)}</span>
          <span>Rp 0</span>
        </div>

        <div className="fin-trend-bars-wrap">
          {showCumulative ? (
            <svg
              viewBox="0 0 560 150"
              className="fin-cum-svg"
              role="img"
              aria-label="Cumulative net cashflow"
            >
              {[0, 0.5, 1].map((r) => (
                <line
                  key={r}
                  x1="12"
                  x2="548"
                  y1={14 + r * 114}
                  y2={14 + r * 114}
                  stroke="var(--rim)"
                  strokeDasharray="3 3"
                />
              ))}
              <path
                d={cumulativeValues
                  .map((v, i) => {
                    const x = 28 + (i / Math.max(1, cumulativeValues.length - 1)) * 504;
                    const y = 128 - ((v - cumMin) / cumSpan) * 110;
                    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="var(--lime)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {cumulativeValues.map((v, i) => {
                const x = 28 + (i / Math.max(1, cumulativeValues.length - 1)) * 504;
                const y = 128 - ((v - cumMin) / cumSpan) * 110;
                return (
                  <g key={visiblePoints[i]!.key}>
                    <circle cx={x} cy={y} r="4" fill="var(--lime)" />
                    <text x={x} y="145" textAnchor="middle" fill="var(--muted)" fontSize="10">
                      {visiblePoints[i]!.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="fin-trend-cols">
              {visiblePoints.map((pt) => {
                const inH = Math.max(pt.inflow > 0 ? 6 : 0, (pt.inflow / maxVal) * 100);
                const outH = Math.max(pt.outflow > 0 ? 6 : 0, (pt.outflow / maxVal) * 100);
                return (
                  <button
                    key={pt.key}
                    type="button"
                    className={`fin-trend-col ${hoveredKey === pt.key ? "is-active" : ""}`}
                    onMouseEnter={() => setHoveredKey(pt.key)}
                    onFocus={() => setHoveredKey(pt.key)}
                  >
                    <div className="fin-trend-pair">
                      <span className="fin-bar-in" style={{ height: `${inH}%` }} />
                      <span className="fin-bar-out" style={{ height: `${outH}%` }} />
                    </div>
                    <span className="fin-trend-lbl">{pt.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="fin-trend-legend">
        <span>
          <i className="is-in" /> Inflow (Income)
        </span>
        <span>
          <i className="is-out" /> Outflow (Spending)
        </span>
      </div>
    </div>
  );
}
