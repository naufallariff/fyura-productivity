"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Panel } from "@/components/ui/panel";
import { getFinanceBootstrapClient } from "@/client/finance";
import { getWeeklyBootstrap } from "@/client/weekly-scheduler";
import { getNotesBootstrapClient } from "@/client/notes";
import { formatMinutes, widgetDateRange } from "@/shared/dashboard/model";
import { localClock, localDate, type TimeSummary } from "@/shared/daily-tracker/model";

export function WorkspaceReports({
  summary,
  today,
  timezone,
  error,
}: {
  summary?: TimeSummary;
  today: string;
  timezone: string;
  error?: boolean;
}) {
  const finance = useQuery({
    queryKey: ["finance", "bootstrap", "all", "all", "all"],
    queryFn: ({ signal }) => getFinanceBootstrapClient({}, signal),
    staleTime: 60000,
  });
  const weekly = useQuery({
    queryKey: ["weekly-scheduler", "bootstrap"],
    queryFn: ({ signal }) => getWeeklyBootstrap(signal),
  });
  const notes = useQuery({
    queryKey: ["notes", "bootstrap"],
    queryFn: ({ signal }) => getNotesBootstrapClient(signal),
  });
  const money = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value);
  const a = finance.data?.analytics;
  const financialState = finance.isPending
    ? "Loading financial reports..."
    : finance.isError
      ? "Financial reports unavailable. Open Finance to retry."
      : "Connect and sync a workbook in Finance to see reports.";
  const range = widgetDateRange(today, 7, timezone);
  const sleep = summary?.nightSleep;
  return (
    <section aria-label="Workspace reports" className="workspace-reports">
      <Panel
        title="Night Sleep"
        subtitle={`${range.startDate}  |  ${today}  |  ${timezone}  |  elapsed through now`}
      >
        {!summary ? (
          <p role="status">
            {error
              ? "Sleep report unavailable. Refresh Dashboard to retry."
              : "Loading sleep report..."}
          </p>
        ) : (
          <>
            <p>
              <strong>{formatMinutes(sleep?.uniqueMinutes ?? 0)}</strong> unique recorded sleep |
              excluded from activity totals and allocation.
            </p>
            <p>Subjective quality: not recorded. Duration alone does not measure sleep quality.</p>
            {!sleep?.sessions.length ? (
              <p>
                No explicit Night Sleep blocks in this period. Legacy Rest and naps remain activity.
              </p>
            ) : (
              <ul className="dashboard-list">
                {sleep.sessions.map((session, i) => (
                  <li key={`${session.startedAt}-${i}`}>
                    {localDate(new Date(session.startedAt), timezone)}{" "}
                    {localClock(session.startedAt, timezone)} to{" "}
                    {session.endedAt
                      ? `${localDate(new Date(session.endedAt), timezone)} ${localClock(session.endedAt, timezone)}`
                      : "Wake time not yet available"}
                    {"  |  "}
                    {formatMinutes(session.minutes)}
                    {session.clipped ? " (within reporting window)" : ""}
                    {"  |  Data completeness: "}
                    {session.clipped ? "partial interval" : "start and end recorded"}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <Link href="/daily-tracker">Review sleep records</Link>
      </Panel>
      <div className="workspace-report-grid">
        <Panel title="Financial position" subtitle="All synced records  |  ledger snapshot">
          <p>
            {a
              ? `Assets ${money(a.ifrs.totalAssets)}  |  liabilities ${money(a.ifrs.totalLiabilities)}  |  net worth ${money(a.ifrs.equityNetWorth)}`
              : financialState}
          </p>
          <p>
            {a
              ? `Cash ${money(a.ifrs.cashAndEquivalents)}  |  receivables ${money(a.ifrs.receivablesAsset)}`
              : ""}
          </p>
          <Link href="/finance">Position, wallets and debts</Link>
        </Panel>
        <Panel title="Portfolio" subtitle="All synced holdings  |  cached market prices">
          <p>
            {a
              ? `Market value ${money(a.portfolio.totalMarketValue)}  |  cost ${money(a.portfolio.totalCostBasis)}  |  unrealized P/L ${money(a.portfolio.unrealizedPnlIdr)}`
              : financialState}
          </p>
          <p>
            {a
              ? a.portfolio.breakdownByClass
                  .map((item) => `${item.label}: ${item.pct}%`)
                  .join("  |  ")
              : ""}
          </p>
          <Link href="/finance/portfolio">Asset allocation and holdings</Link>
        </Panel>
        <Panel title="Cash flow" subtitle="All synced records  |  unfiltered">
          <p>
            {a
              ? `Inflow ${money(a.summary.totalInflow)}  |  outflow ${money(a.summary.totalOutflow)}  |  net savings ${money(a.summary.netSavings)}`
              : financialState}
          </p>
          <p>
            {a
              ? `${a.summary.recordCount} ledger records  |  last sync ${finance.data?.lastSyncedAt ?? "unknown"}`
              : ""}
          </p>
          <Link href="/finance/cashflow">Monthly trends, spending and counterparties</Link>
          {"  |  "}
          <Link href="/finance/explorer">Transaction explorer</Link>
        </Panel>
        <Panel title="Weekly plan" subtitle="Recurring template  |  planned, not actual activity">
          <p>
            {weekly.isPending
              ? "Loading weekly plan..."
              : weekly.isError
                ? "Weekly plan unavailable."
                : `${weekly.data.entries.length} entries  |  ${new Set(weekly.data.entries.map((e) => e.weekday)).size}/7 days planned`}
          </p>
          <Link href="/weekly-scheduler">Schedule and categories</Link>
        </Panel>
        <Panel title="Notes" subtitle="Current inventory  |  all dates">
          <p>
            {notes.isPending
              ? "Loading notes summary..."
              : notes.isError
                ? "Notes summary unavailable."
                : `${notes.data.notes.filter((n) => !n.archivedAt).length} active  |  ${notes.data.notes.filter((n) => n.archivedAt).length} archived  |  ${notes.data.categories.length} categories`}
          </p>
          <Link href="/notes">Notes, category breakdown and graph</Link>
        </Panel>
        <Panel title="Private room" subtitle="Protected reports">
          <p>
            Recovery, streaks, triggers and region health remain behind the room lock. Open the room
            to view its current report.
          </p>
          <Link href="/private-room">Open protected reports</Link>
        </Panel>
      </div>
      <p className="dashboard-widget-subtitle">
        Time reports use actual blocks in your timezone. Project progress and job stages are current
        snapshots above; their detailed reports remain in each widget. Finance uses the complete
        synced ledger, not the time window. Calendar and Email are operational views, without
        separate analytical reports.
      </p>
      <Link href="/calendar">Calendar</Link>
      {"  |  "}
      <Link href="/email">Email</Link>
    </section>
  );
}
