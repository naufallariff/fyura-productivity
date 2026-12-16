"use client";

import { useState } from "react";
import { Panel } from "@/components/ui/panel";
import { ReportBars } from "@/components/ui/report-bars";
import "@/styles/ui/report-layout-preview.css";

const RESULTS = [
  { label: "Inflow", value: 72 },
  { label: "Outflow", value: -49 },
  { label: "Fees", value: -3 },
  { label: "Reimbursements", value: 5 },
  { label: "Transfers", value: 12 },
];

export function ReportLayoutPreview({ interactive = false }: { interactive?: boolean }) {
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  return (
    <div className="report-layout-preview" data-density={interactive ? density : undefined}>
      {interactive && (
        <div className="segmented" aria-label="Example report density" role="group">
          <button
            type="button"
            aria-pressed={density === "comfortable"}
            onClick={() => setDensity("comfortable")}
          >
            Comfortable
          </button>
          <button
            type="button"
            aria-pressed={density === "compact"}
            onClick={() => setDensity("compact")}
          >
            Compact
          </button>
        </div>
      )}
      <div className="report-layout-demo" aria-label="Sample bento using example amounts">
        <Panel title="Monthly cash flow">
          <ReportBars
            rows={RESULTS}
            previewLimit={2}
            label="Sample cash flow detail"
            format={(value) => (value > 0 ? "+" + value : String(value))}
          />
        </Panel>
        <Panel title="Net movement">
          <strong className="report-layout-value">
            {RESULTS.reduce((total, row) => total + row.value, 0)}
          </strong>
          <small>Example units</small>
        </Panel>
      </div>
    </div>
  );
}
