"use client";

export interface ChartSegment {
  id: string;
  label: string;
  value: number;
  color: string;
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
 * Proportional multi-segment horizontal bar for pipeline, time, or task splits.
 */
export function SegmentedBar({
  segments,
  ariaLabel,
}: {
  segments: readonly ChartSegment[];
  ariaLabel: string;
}) {
  const total = segments.reduce((sum, seg) => sum + Math.max(0, seg.value), 0);
  if (total <= 0) {
    return <div className="dashboard-segmented-bar is-empty" aria-label={ariaLabel} />;
  }

  return (
    <div className="dashboard-segmented-bar" role="img" aria-label={ariaLabel}>
      {segments
        .filter((seg) => seg.value > 0)
        .map((seg) => (
          <span
            key={seg.id}
            title={`${seg.label}: ${seg.value}`}
            style={{
              width: `${(seg.value / total) * 100}%`,
              background: seg.color,
            }}
          />
        ))}
    </div>
  );
}
