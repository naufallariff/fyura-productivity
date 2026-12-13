import type { ReactNode } from "react";
import "./report-bars.css";

export function ReportBars({
  rows,
  format,
  label,
  scale,
}: {
  rows: readonly { label: string; value: number; color?: string }[];
  format: (value: number) => ReactNode;
  label: string;
  scale?: number;
}) {
  const largest = Math.max(1, scale ?? 0, ...rows.map(({ value }) => Math.abs(value)));
  const signed = rows.some(({ value }) => value < 0);
  return (
    <ul className="report-bars" aria-label={label}>
      {rows.map(({ label, value, color }, index) => {
        const width = (Math.abs(value) / largest) * (signed ? 50 : 100);
        return (
          <li key={label + ":" + index}>
            <div className="report-bar-caption">
              <span>{label}</span>
              <strong>{format(value)}</strong>
            </div>
            <div className="report-bar-track" data-signed={signed} aria-hidden="true">
              <span
                style={{
                  width: width + "%",
                  insetInlineStart: (signed ? (value < 0 ? 50 - width : 50) : 0) + "%",
                  background:
                    color ??
                    (value < 0
                      ? "var(--report-negative, #fb7899)"
                      : "var(--report-positive, #69dbb2)"),
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
