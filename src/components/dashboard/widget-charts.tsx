"use client";

export interface ChartSegment {
  id: string;
  label: string;
  value: number;
  color: string;
  hint?: string;
}

/**
 * Crisp, zero-dependency SVG donut chart with centered primary readout.
 * Uses pure stroke-dasharray math so rendering stays sub-millisecond.
 */
export function DonutChart({
  segments,
  centerValue,
  centerLabel,
  size = 104,
  strokeWidth = 11,
  ariaLabel,
}: {
  segments: readonly ChartSegment[];
  centerValue: string;
  centerLabel: string;
  size?: number;
  strokeWidth?: number;
  ariaLabel: string;
}) {
  const total = segments.reduce((sum, seg) => sum + Math.max(0, seg.value), 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  let offset = 0;
  const arcs =
    total > 0
      ? segments
          .filter((seg) => seg.value > 0)
          .map((seg) => {
            const length = (seg.value / total) * circumference;
            const arc = {
              id: seg.id,
              color: seg.color,
              dashArray: `${length} ${circumference}`,
              dashOffset: -offset,
            };
            offset += length;
            return arc;
          })
      : [];

  return (
    <div className="dashboard-donut-wrap" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={ariaLabel}
        className="dashboard-donut-svg"
      >
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="var(--surface-soft)"
          strokeWidth={strokeWidth}
        />
        {arcs.map((arc) => (
          <circle
            key={arc.id}
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={arc.color}
            strokeWidth={strokeWidth}
            strokeDasharray={arc.dashArray}
            strokeDashoffset={arc.dashOffset}
            strokeLinecap="butt"
            transform={`rotate(-90 ${cx} ${cy})`}
            className="dashboard-donut-arc"
          />
        ))}
      </svg>
      <div className="dashboard-donut-center" aria-hidden="true">
        <strong>{centerValue}</strong>
        <span>{centerLabel}</span>
      </div>
    </div>
  );
}

/**
 * 100% stacked proportion strip with compact two-column color-dot legend.
 * Replaces verbose horizontal bar-text lists with an instant visual ratio.
 */
export function StackedProportionStrip({
  segments,
  format,
  ariaLabel,
}: {
  segments: readonly ChartSegment[];
  format: (value: number) => string;
  ariaLabel: string;
}) {
  const positive = segments.filter((s) => s.value > 0);
  const total = positive.reduce((sum, s) => sum + s.value, 0) || 1;
  const visible = positive.slice(0, 5);

  return (
    <div className="pattern-stack">
      <div className="pattern-strip" role="img" aria-label={ariaLabel}>
        {visible.map((seg) => (
          <span
            key={seg.id}
            className="pattern-strip-seg"
            style={{
              width: `${Math.max(4, (seg.value / total) * 100)}%`,
              backgroundColor: seg.color,
            }}
          />
        ))}
      </div>
      <ul className="pattern-legend">
        {visible.map((seg) => (
          <li key={seg.id}>
            <span className="pattern-legend-label">
              <i style={{ backgroundColor: seg.color }} aria-hidden="true" />
              {seg.label}
            </span>
            <strong>{format(seg.value)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Compact vertical column rhythm chart (ideal for Night Sleep sessions and multi-day patterns).
 */
export function MiniColumnPattern({
  segments,
  format,
  ariaLabel,
  targetValue,
}: {
  segments: readonly ChartSegment[];
  format: (value: number) => string;
  ariaLabel: string;
  targetValue?: number;
}) {
  const visible = segments.slice(-7);
  const maxVal = Math.max(1, targetValue ?? 0, ...visible.map((s) => s.value));

  return (
    <div className="pattern-columns-wrap" role="img" aria-label={ariaLabel}>
      {targetValue ? (
        <div
          className="pattern-columns-guide"
          style={{ bottom: `${Math.round((targetValue / maxVal) * 72) + 20}px` }}
          aria-hidden="true"
        />
      ) : null}
      <div className="pattern-columns">
        {visible.map((seg) => {
          const pct = Math.max(8, Math.round((seg.value / maxVal) * 100));
          return (
            <div key={seg.id} className="pattern-col">
              <span className="pattern-col-val">{format(seg.value)}</span>
              <div className="pattern-col-track">
                <div
                  className="pattern-col-fill"
                  style={{ height: `${pct}%`, backgroundColor: seg.color }}
                />
              </div>
              <span className="pattern-col-label">{seg.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 10x10 Waffle matrix + dot-matrix pattern for pipelines and habit completion.
 */
export function WafflePattern({
  segments,
  ariaLabel,
  format,
}: {
  segments: readonly ChartSegment[];
  ariaLabel: string;
  format: (value: number) => string;
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const cells: string[] = [];
  if (total > 0) {
    for (const seg of segments) {
      const count = Math.round((Math.max(0, seg.value) / total) * 100);
      for (let i = 0; i < count && cells.length < 100; i += 1) {
        cells.push(seg.color);
      }
    }
  }
  while (cells.length < 100) cells.push("var(--surface-soft)");

  return (
    <div className="pattern-waffle-wrap">
      <div className="pattern-waffle" role="img" aria-label={ariaLabel}>
        {cells.map((color, idx) => (
          <span key={idx} className="pattern-waffle-cell" style={{ backgroundColor: color }} />
        ))}
      </div>
      <ul className="pattern-legend">
        {segments.slice(0, 4).map((seg) => (
          <li key={seg.id}>
            <span className="pattern-legend-label">
              <i style={{ backgroundColor: seg.color }} aria-hidden="true" />
              {seg.label}
            </span>
            <strong>{format(seg.value)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * 10-dot completion matrix per habit row (replaces bar-text for habit tracking).
 */
export function HabitDotMatrix({
  segments,
  format,
  ariaLabel,
}: {
  segments: readonly ChartSegment[];
  format: (value: number) => string;
  ariaLabel: string;
}) {
  return (
    <ul className="pattern-dots-list" aria-label={ariaLabel}>
      {segments.slice(0, 4).map((seg) => {
        const filled = Math.max(0, Math.min(10, Math.round(seg.value / 10)));
        return (
          <li key={seg.id} className="pattern-dots-row">
            <span className="pattern-dots-name">{seg.label}</span>
            <span className="pattern-dots" aria-hidden="true">
              {Array.from({ length: 10 }, (_, idx) => (
                <i
                  key={idx}
                  data-filled={String(idx < filled)}
                  style={idx < filled ? { backgroundColor: seg.color } : undefined}
                />
              ))}
            </span>
            <strong className="pattern-dots-val">{format(seg.value)}</strong>
          </li>
        );
      })}
    </ul>
  );
}
