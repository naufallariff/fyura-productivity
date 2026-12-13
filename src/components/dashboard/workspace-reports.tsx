"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { ReportDetails } from "@/components/ui/report-details";
import { ReportBars } from "@/components/ui/report-bars";
import { getFinanceBootstrapClient } from "@/client/finance";
import { getWeeklyBootstrap } from "@/client/weekly-scheduler";
import { getNotesBootstrapClient } from "@/client/notes";
import { useAgendaChecks } from "@/client/use-daily-browser-state";
import {
  CashflowTrendChart,
  formatIdrCompact,
  formatIdrFull,
} from "@/components/finance/finance-bento-charts";
import {
  formatMinutes,
  summarizeJobPipeline,
  widgetDateRange,
  type OverviewData,
} from "@/shared/dashboard/model";
import { summarizeRoutine } from "@/shared/dashboard/routine";
import {
  localClock,
  localDate,
  type ActivityCategory,
  type TimeSummary,
} from "@/shared/daily-tracker/model";
import type { JobStatus } from "@/shared/job-tracker/model";
import { DonutChart } from "./widget-charts";

function ReportLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="report-link" href={href}>
      {children}
      <ArrowUpRight size={14} aria-hidden="true" />
    </Link>
  );
}

export function WorkspaceReports({
  summary,
  today,
  timezone,
  userId,
  categories,
  overview,
  statuses,
  error,
}: {
  summary?: TimeSummary;
  today: string;
  timezone: string;
  userId: string;
  categories: readonly ActivityCategory[];
  overview: OverviewData | null;
  statuses: readonly JobStatus[];
  error: boolean;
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
  const state = useAgendaChecks(userId, timezone);
  const routine =
    weekly.data && state && summarizeRoutine(weekly.data.entries, state.checks, today);
  const a = finance.data?.analytics;
  const financeStatus = finance.isPending
    ? "Loading financial reports..."
    : finance.isError
      ? "Financial reports unavailable."
      : "Sync a workbook in Finance to see your reports.";
  const range = widgetDateRange(today, 7, timezone);
  const sleep = summary?.nightSleep;
  const focusShare = summary?.uniqueMinutes
    ? Math.round((100 * summary.focusMinutes) / summary.uniqueMinutes)
    : null;
  const pipeline = overview && summarizeJobPipeline(overview.jobPipeline, statuses);
  const categoryMap = new Map(categories.map((item) => [item.id, item]));
  const activeNotes = notes.data?.notes.filter((item) => !item.archivedAt);
  return (
    <section aria-label="Workspace reports" className="workspace-reports">
      <Panel
        className="report-wide"
        title="Personal finances"
        subtitle="Last six recorded months from the synced ledger"
      >
        {a ? (
          <>
            <div className="report-kpis">
              <div>
                <small>Net worth</small>
                <strong>{formatIdrFull(a.ifrs.equityNetWorth)}</strong>
              </div>
              <div>
                <small>Net cash flow</small>
                <strong>{formatIdrFull(a.summary.netSavings)}</strong>
              </div>
              <div>
                <small>Portfolio value</small>
                <strong>{formatIdrFull(a.portfolio.totalMarketValue)}</strong>
              </div>
            </div>
            <CashflowTrendChart points={a.monthlyTrend} />
          </>
        ) : (
          <p role="status">{financeStatus}</p>
        )}
        <div className="report-links">
          <ReportLink href="/finance">Financial overview</ReportLink>
          <ReportLink href="/finance/cashflow">Cash flow</ReportLink>
          <ReportLink href="/finance/portfolio">Portfolio</ReportLink>
        </div>
      </Panel>
      <Panel
        className="report-third"
        title="Portfolio allocation"
        subtitle="Market value by asset class"
      >
        {a ? (
          <>
            <DonutChart
              size={132}
              ariaLabel="Portfolio market allocation"
              centerValue={formatIdrCompact(a.portfolio.totalMarketValue)}
              centerLabel="Market value"
              segments={a.portfolio.breakdownByClass.map((item) => ({
                id: item.key,
                label: item.label,
                color: item.color,
                value: item.value,
              }))}
            />
            <ReportBars
              label="Portfolio share by asset class"
              scale={100}
              format={(value) => value + "%"}
              rows={a.portfolio.breakdownByClass.map((item) => ({
                label: item.label,
                value: item.pct,
                color: item.color,
              }))}
            />
          </>
        ) : (
          <p role="status">{financeStatus}</p>
        )}
        <ReportLink href="/finance/portfolio">Review holdings</ReportLink>
      </Panel>
      <Panel
        className="report-third"
        title="Productivity"
        subtitle={range.startDate + " to " + today}
      >
        <DonutChart
          segments={
            focusShare === null
              ? []
              : [
                  { id: "focus", label: "Focus", value: focusShare, color: "#b7ee4b" },
                  {
                    id: "other",
                    label: "Other activity",
                    value: 100 - focusShare,
                    color: "var(--border)",
                  },
                ]
          }
          centerValue={focusShare === null ? "--" : focusShare + "%"}
          centerLabel="Focus share"
          ariaLabel="Focus share of unique recorded activity"
          size={132}
        />
        <p className="report-caption">
          {summary
            ? summary.uniqueMinutes
              ? formatMinutes(summary.focusMinutes) +
                " focus / " +
                formatMinutes(summary.uniqueMinutes) +
                " unique activity"
              : "No activity recorded."
            : error
              ? "Activity unavailable."
              : "Loading activity..."}
        </p>
        <ReportLink href="/daily-tracker">Daily Tracker</ReportLink>
      </Panel>
      <Panel
        className="report-wide"
        title="Daily routine & habits"
        subtitle="Agenda checks this week on this browser"
      >
        {routine ? (
          <>
            <div className="report-kpis">
              <div>
                <small>Checked through today</small>
                <strong>
                  {routine.completed} / {routine.eligible}
                </strong>
              </div>
              <div>
                <small>Completion</small>
                <strong>
                  {routine.eligible
                    ? Math.round((100 * routine.completed) / routine.eligible) + "%"
                    : "--"}
                </strong>
              </div>
            </div>
            <div className="routine-days" aria-label="Daily agenda completion">
              {routine.days.map((day, index) => (
                <div key={day.date} data-future={day.future} title={day.date}>
                  <span>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</span>
                  <div className="routine-day-meter" aria-hidden="true">
                    <i
                      style={{
                        height: (day.planned ? (day.checked / day.planned) * 100 : 0) + "%",
                      }}
                    />
                  </div>
                  <small>
                    {day.future ? day.planned + " planned" : day.checked + "/" + day.planned}
                  </small>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p role="status">
            {weekly.isError
              ? "Weekly plan unavailable."
              : state === null
                ? "Agenda checks are unavailable in this browser."
                : "Loading agenda checks..."}
          </p>
        )}
        <div className="report-links">
          <ReportLink href="/daily-tracker">Check agenda</ReportLink>
          <ReportLink href="/weekly-scheduler">Edit routine</ReportLink>
          {!!routine && routine.habits.length > 0 && (
            <ReportDetails label="Habit breakdown" title="This week's schedule checks">
              <ReportBars
                label="Scheduled habits"
                scale={100}
                format={(value) => value + "%"}
                rows={routine.habits.map((habit) => ({
                  label: habit.title + " (" + habit.checked + "/" + habit.planned + ")",
                  value: Math.round((100 * habit.checked) / habit.planned),
                }))}
              />
            </ReportDetails>
          )}
        </div>
      </Panel>
      <Panel
        className="report-half"
        title="Time allocation"
        subtitle="Recorded activity by category, excluding Night Sleep"
      >
        {summary?.categories.length ? (
          <ReportBars
            label="Activity by category"
            previewLimit={4}
            scale={summary.recordedMinutes}
            rows={summary.categories.map((item) => ({
              label: categoryMap.get(item.categoryId)?.name ?? item.categoryId,
              value: item.minutes,
              color: categoryMap.get(item.categoryId)?.color,
            }))}
            format={(minutes) =>
              formatMinutes(minutes) +
              " / " +
              Math.round((100 * minutes) / summary.recordedMinutes) +
              "%"
            }
          />
        ) : (
          <p role="status">
            {summary
              ? "No activity recorded."
              : error
                ? "Allocation unavailable."
                : "Loading allocation..."}
          </p>
        )}
        <ReportLink href="/daily-tracker">Review time blocks</ReportLink>
      </Panel>
      <Panel
        className="report-half"
        title="Night Sleep"
        subtitle={range.startDate + " to " + today + " · " + timezone}
      >
        <div className="report-kpis">
          <div>
            <small>Total unique sleep</small>
            <strong>{sleep ? formatMinutes(sleep.uniqueMinutes) : "--"}</strong>
          </div>
          <div>
            <small>Complete intervals</small>
            <strong>
              {sleep
                ? sleep.sessions.filter((s) => !s.clipped).length + " / " + sleep.sessions.length
                : "--"}
            </strong>
          </div>
        </div>
        {sleep?.sessions.length ? (
          <ReportBars
            label="Recorded sleep intervals"
            previewLimit={4}
            rows={sleep.sessions.map((session) => ({
              label:
                localDate(new Date(session.startedAt), timezone).slice(5) +
                " " +
                localClock(session.startedAt, timezone) +
                " → " +
                (session.endedAt
                  ? localDate(new Date(session.endedAt), timezone).slice(5) +
                    " " +
                    localClock(session.endedAt, timezone)
                  : "wake pending") +
                (session.clipped ? " (partial)" : ""),
              value: session.minutes,
              color: "#a7a0ff",
            }))}
            format={formatMinutes}
          />
        ) : (
          <p role="status">
            {summary ? "No Night Sleep blocks." : error ? "Sleep unavailable." : "Loading sleep..."}
          </p>
        )}
        <p className="report-caption">Subjective sleep quality is not recorded.</p>
        <ReportLink href="/daily-tracker">Review sleep records</ReportLink>
      </Panel>
      <Panel
        className="report-half"
        title="Job tracking"
        subtitle="Active applications and follow-ups"
      >
        <div className="report-kpis">
          <div>
            <small>Applications</small>
            <strong>{pipeline?.totalApplications ?? "--"}</strong>
          </div>
          <div>
            <small>Follow-ups due</small>
            <strong>{overview?.followUpsDue ?? "--"}</strong>
          </div>
        </div>
        {pipeline?.stages.length ? (
          <ReportBars
            label="Applications by stage"
            previewLimit={4}
            rows={pipeline.stages.map((stage) => ({ label: stage.status, value: stage.total }))}
            format={String}
          />
        ) : (
          <p role="status">
            {pipeline
              ? "No active applications."
              : error
                ? "Pipeline unavailable."
                : "Loading pipeline..."}
          </p>
        )}
        <ReportLink href="/jobs">Open pipeline</ReportLink>
      </Panel>
      <Panel className="report-half" title="Notes" subtitle="Current workspace inventory">
        <DonutChart
          segments={
            notes.data
              ? [
                  {
                    id: "active",
                    label: "Active",
                    value: activeNotes?.length ?? 0,
                    color: "#6ad8ba",
                  },
                  {
                    id: "archived",
                    label: "Archived",
                    value: notes.data.notes.length - (activeNotes?.length ?? 0),
                    color: "#a7a0ff",
                  },
                ]
              : []
          }
          centerValue={notes.data ? String(notes.data.notes.length) : "--"}
          centerLabel="Notes"
          ariaLabel="Active and archived notes"
        />
        <p className="report-caption">
          {notes.data
            ? (activeNotes?.length ?? 0) +
              " active · " +
              (notes.data.notes.length - (activeNotes?.length ?? 0)) +
              " archived · " +
              notes.data.categories.length +
              " categories"
            : notes.isError
              ? "Notes unavailable."
              : "Loading notes..."}
        </p>
        <ReportLink href="/notes">Manage notes</ReportLink>
      </Panel>
    </section>
  );
}
