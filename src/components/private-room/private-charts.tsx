"use client";

import type { BrainRegionId, PrivateEntry } from "@/shared/private-room/model";
import { entryOccurrences } from "@/shared/private-room/model";
import type { summarizeHabitTimeline } from "@/shared/private-room/timeline";

type TimelineDay = ReturnType<typeof summarizeHabitTimeline>["days"][number];

export function ClarityRadialArc({ clarityPct }: { clarityPct: number }) {
  const arcTotal = 120;
  const clamped = Math.max(0, Math.min(100, clarityPct));
  const offset = arcTotal - (clamped / 100) * arcTotal;
  return (
    <div className="priv-arc-wrap" aria-hidden="true">
      <svg viewBox="0 0 110 66" className="priv-arc-svg">
        <defs>
          <linearGradient id="privClarityArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--aqua)" />
            <stop offset="100%" stopColor="var(--lime)" />
          </linearGradient>
        </defs>
        <path
          d="M 12 56 A 42 42 0 0 1 98 56"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M 12 56 A 42 42 0 0 1 98 56"
          fill="none"
          stroke="url(#privClarityArcGrad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={arcTotal}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="priv-arc-label">Clear</span>
    </div>
  );
}

export function SparklineArea({ days }: { days: readonly TimelineDay[] }) {
  const pts = days.map((d, idx) => {
    const x = (idx / Math.max(1, days.length - 1)) * 96 + 2;
    const val =
      d.status === "clean"
        ? 0.92
        : d.status === "resisted"
          ? 0.72
          : d.status === "slip"
            ? 0.22
            : 0.5;
    const y = 46 - val * 38;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const lineD = pts.length ? `M ${pts.join(" L ")}` : "M 2,27 L 98,27";
  const areaD = `${lineD} L 98,48 L 2,48 Z`;
  return (
    <svg viewBox="0 0 100 50" className="priv-spark-svg" aria-hidden="true">
      <defs>
        <linearGradient id="privSparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--lime)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--lime)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill="url(#privSparkFill)" />
      <path
        d={lineD}
        fill="none"
        stroke="var(--lime)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrainRadarChart({ scores }: { scores: Record<BrainRegionId, number> }) {
  const cx = 110;
  const cy = 88;
  const rMax = 56;
  const axes: { key: BrainRegionId; label: string; angle: number }[] = [
    { key: "nac", label: "NAc", angle: -Math.PI / 2 },
    { key: "pfc", label: "PFC", angle: 0 },
    { key: "amygdala", label: "Amygdala", angle: Math.PI / 2 },
    { key: "acc", label: "ACC", angle: Math.PI },
  ];
  const rings = [0.25, 0.5, 0.75, 1];
  const polyPts = axes
    .map((ax) => {
      const r = (Math.max(10, Math.min(100, scores[ax.key])) / 100) * rMax;
      return `${(cx + Math.cos(ax.angle) * r).toFixed(1)},${(cy + Math.sin(ax.angle) * r).toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 220 176" className="priv-radar-svg" aria-label="4-axis brain region radar">
      {rings.map((pct) => {
        const pts = axes
          .map(
            (ax) =>
              `${(cx + Math.cos(ax.angle) * rMax * pct).toFixed(1)},${(cy + Math.sin(ax.angle) * rMax * pct).toFixed(1)}`,
          )
          .join(" ");
        return (
          <polygon
            key={pct}
            points={pts}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />
        );
      })}
      {axes.map((ax) => (
        <line
          key={ax.key}
          x1={cx}
          y1={cy}
          x2={cx + Math.cos(ax.angle) * rMax}
          y2={cy + Math.sin(ax.angle) * rMax}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />
      ))}
      <polygon
        points={polyPts}
        fill="rgba(197, 248, 42, 0.2)"
        stroke="var(--lime)"
        strokeWidth="2"
      />
      {axes.map((ax) => {
        const r = (Math.max(10, Math.min(100, scores[ax.key])) / 100) * rMax;
        const px = cx + Math.cos(ax.angle) * r;
        const py = cy + Math.sin(ax.angle) * r;
        const lx = cx + Math.cos(ax.angle) * (rMax + 15);
        const ly = cy + Math.sin(ax.angle) * (rMax + 13) + 3;
        return (
          <g key={ax.key}>
            <circle cx={px} cy={py} r="3.5" fill="var(--aqua)" />
            <text x={lx} y={ly} textAnchor="middle" className="priv-radar-label">
              {ax.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function DailyPatternChart({
  days,
  mode,
  selectedDate,
  onSelectDate,
}: {
  days: readonly TimelineDay[];
  mode: "lollipop" | "spline";
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const w = 520;
  const h = 210;
  const padX = 22;
  const midY = 104;
  const spanY = 74;

  if (mode === "spline") {
    const pts = days.map((d, i) => {
      const x = padX + (i / Math.max(1, days.length - 1)) * (w - padX * 2);
      const rate = d.rollingRate ?? 50;
      const y = 176 - (rate / 100) * 144;
      return { x, y, date: d.date, rate };
    });
    const lineD = pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");
    const areaD = pts.length
      ? `${lineD} L ${pts[pts.length - 1]!.x.toFixed(1)},176 L ${pts[0]!.x.toFixed(1)},176 Z`
      : "";

    return (
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="priv-rhythm-svg"
        aria-label="Rolling clean rhythm trend"
      >
        <defs>
          <linearGradient id="privSplineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--lime)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--lime)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 50, 100].map((v) => {
          const y = 176 - (v / 100) * 144;
          return (
            <line
              key={v}
              x1={padX}
              y1={y}
              x2={w - padX}
              y2={y}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 3"
            />
          );
        })}
        {areaD && <path d={areaD} fill="url(#privSplineGrad)" />}
        {lineD && (
          <path
            d={lineD}
            fill="none"
            stroke="var(--lime)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {pts.map((p, i) => (
          <g key={p.date} className="priv-rhythm-hit" onClick={() => onSelectDate(p.date)}>
            <circle
              cx={p.x}
              cy={p.y}
              r={p.date === selectedDate ? 5.5 : 3.8}
              fill="var(--aqua)"
              stroke={p.date === selectedDate ? "var(--ink)" : "none"}
              strokeWidth="1.5"
            />
            {(days.length <= 14 || i % 2 === 0 || i === days.length - 1) && (
              <text x={p.x} y={198} textAnchor="middle" className="priv-rhythm-tick">
                {p.date.slice(5)}
              </text>
            )}
          </g>
        ))}
      </svg>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="priv-rhythm-svg"
      aria-label="Daily pattern lollipop chart"
    >
      <line x1={padX} y1={midY} x2={w - padX} y2={midY} stroke="rgba(255,255,255,0.08)" />
      {days.map((d, i) => {
        const x = padX + (i / Math.max(1, days.length - 1)) * (w - padX * 2);
        const val =
          d.status === "slip"
            ? -Math.min(3, Math.max(1, d.slips))
            : d.status === "resisted"
              ? Math.min(3, Math.max(1, d.resisted))
              : d.status === "clean"
                ? 1.5
                : 0;
        const y = midY - (val / 3) * spanY;
        const color =
          d.status === "slip"
            ? "var(--pink)"
            : d.status === "resisted"
              ? "var(--aqua)"
              : d.status === "clean"
                ? "var(--lime)"
                : "rgba(255,255,255,0.18)";
        return (
          <g key={d.date} className="priv-rhythm-hit" onClick={() => onSelectDate(d.date)}>
            {val !== 0 && (
              <line
                x1={x}
                y1={midY}
                x2={x}
                y2={y}
                stroke={color}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}
            <circle
              cx={x}
              cy={y}
              r={d.date === selectedDate ? 6.5 : 5}
              fill={color}
              stroke={d.date === selectedDate ? "var(--ink)" : "none"}
              strokeWidth="1.8"
            />
            {(days.length <= 14 || i % 2 === 0 || i === days.length - 1) && (
              <text x={x} y={198} textAnchor="middle" className="priv-rhythm-tick">
                {d.date.slice(5)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const SLOTS = ["Morning", "Afternoon", "Evening", "Night"] as const;
const DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function TriggerTimeHeatmap({ entries }: { entries: readonly PrivateEntry[] }) {
  const matrix = Array.from({ length: 4 }, () =>
    Array.from({ length: 7 }, () => ({ slip: 0, urge: 0 })),
  );

  for (const e of entries) {
    if (e.entryKind !== "lapse" && e.entryKind !== "urge_resisted") continue;
    const dt = new Date(`${e.loggedOn}T12:00:00`);
    const dow = (dt.getDay() + 6) % 7;
    const hr = e.happenedMinute != null ? Math.floor(e.happenedMinute / 60) : 20;
    const sIdx = hr >= 5 && hr < 12 ? 0 : hr >= 12 && hr < 17 ? 1 : hr >= 17 && hr < 21 ? 2 : 3;
    const cnt = Math.max(1, entryOccurrences(e));
    if (e.entryKind === "lapse") matrix[sIdx]![dow]!.slip += cnt;
    else matrix[sIdx]![dow]!.urge += cnt;
  }

  return (
    <div className="priv-heatmap">
      <div className="priv-heatmap-head">
        <span>Time</span>
        {DAYS_SHORT.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="priv-heatmap-rows">
        {SLOTS.map((slot, r) => (
          <div key={slot} className="priv-heatmap-row">
            <span className="priv-heatmap-slot">{slot}</span>
            {matrix[r]!.map((cell, c) => {
              const cls = cell.slip > 0 ? "is-slip" : cell.urge > 0 ? "is-urge" : "is-empty";
              const txt = cell.slip > 0 ? `${cell.slip}S` : cell.urge > 0 ? `${cell.urge}R` : "·";
              return (
                <div key={c} className={`priv-heatmap-cell ${cls}`}>
                  {txt}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="priv-heatmap-legend">
        <span>Morning (05-11) · Afternoon (12-16) · Evening (17-20) · Night (21-04)</span>
        <span className="priv-heatmap-dots">
          <i style={{ background: "var(--aqua)" }} /> Calm
          <i style={{ background: "var(--orange)" }} /> Resisted
          <i style={{ background: "var(--pink)" }} /> Slip
        </span>
      </div>
    </div>
  );
}

const POLAR_COLORS = [
  "rgba(197, 248, 42, 0.65)",
  "rgba(22, 224, 189, 0.65)",
  "rgba(251, 113, 133, 0.65)",
  "rgba(129, 140, 248, 0.65)",
  "rgba(245, 158, 11, 0.65)",
  "rgba(56, 189, 248, 0.65)",
];

export function EmotionPolarRose({ entries }: { entries: readonly PrivateEntry[] }) {
  const counts = new Map<string, number>();
  for (const e of entries) {
    for (const tag of e.stateTags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const items = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxVal = Math.max(1, ...items.map((x) => x[1]));
  const cx = 92;
  const cy = 92;
  const maxR = 76;

  if (items.length === 0) {
    return <p className="field-hint">Log state tags to see your emotion distribution.</p>;
  }

  return (
    <div className="priv-polar-wrap">
      <svg viewBox="0 0 184 184" className="priv-polar-svg" aria-label="Emotion polar rose chart">
        {[0.33, 0.66, 1].map((f) => (
          <circle
            key={f}
            cx={cx}
            cy={cy}
            r={maxR * f}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
          />
        ))}
        {items.map(([label, val], idx) => {
          const step = (Math.PI * 2) / items.length;
          const a0 = idx * step - Math.PI / 2;
          const a1 = a0 + step;
          const r = Math.max(14, (val / maxVal) * maxR);
          const x1 = cx + Math.cos(a0) * r;
          const y1 = cy + Math.sin(a0) * r;
          const x2 = cx + Math.cos(a1) * r;
          const y2 = cy + Math.sin(a1) * r;
          const d = `M ${cx},${cy} L ${x1.toFixed(1)},${y1.toFixed(1)} A ${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`;
          return (
            <path
              key={label}
              d={d}
              fill={POLAR_COLORS[idx % POLAR_COLORS.length]}
              stroke="var(--surface)"
              strokeWidth="2"
            />
          );
        })}
      </svg>
      <ul className="priv-polar-legend">
        {items.map(([label, val], idx) => (
          <li key={label}>
            <i style={{ background: POLAR_COLORS[idx % POLAR_COLORS.length] }} />
            <span>{label}</span>
            <strong>{val}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
