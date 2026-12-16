"use client";

import Link from "next/link";
import { formatMinutes, type OverviewData } from "@/shared/dashboard/model";
import type { ActivityCategory, TimeSummary } from "@/shared/daily-tracker/model";
import type { WidgetSourceData } from "@/shared/dashboard/report-data";
import { formatIdrCompact } from "@/components/finance/finance-bento-charts";
import { DonutChart } from "./widget-charts";

const SPECTRUM = ["var(--lime)", "var(--aqua)", "var(--violet)", "var(--pink)", "var(--orange)"];
const DAY_SHORT = ["M", "T", "W", "T", "F", "S", "S"] as const;

interface BentoOverviewProps {
  overview: OverviewData;
  time?: TimeSummary;
  categories: readonly ActivityCategory[];
  source: WidgetSourceData;
}

/**
 * Executive Bento Overview: 4 KPIs + 4/5/3 Asymmetric Bento + 3-column Module Insights Row.
 * Zero decorative icons, zero text walls, pattern-first visuals powered by live Fyura data.
 */
export function BentoOverview({ overview, time, categories, source }: BentoOverviewProps) {
  const finance = source.finance;
  const months = (finance?.monthlyTrend ?? []).slice(-6);
  const netCash = months.reduce((sum, m) => sum + m.inflow - m.outflow, 0);
  const netWorth = finance?.ifrs.equityNetWorth ?? null;
  const liquidCash = finance?.ifrs.cashAndEquivalents ?? null;
  const runwayDays = finance?.summary.cashRunwayDays ?? null;
  const savingsRate = finance?.summary.savingsRatePercent ?? null;
  const spendingCats = (finance?.topCategories ?? []).slice(0, 4);

  const uniqueMin = time?.uniqueMinutes ?? 0;
  const focusMin = time?.focusMinutes ?? 0;
  const overlapMin = time?.overlapMinutes ?? 0;
  const focusPct = uniqueMin > 0 ? Math.round((focusMin / uniqueMin) * 100) : 0;
  const sleepMin = time?.nightSleep?.uniqueMinutes ?? 0;

  const tasksDone = overview.tasks.filter((t) => t.done).reduce((s, t) => s + t.total, 0);
  const tasksOpen = overview.tasks.filter((t) => !t.done).reduce((s, t) => s + t.total, 0);
  const tasksTotal = tasksDone + tasksOpen;
  const taskPct = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;

  const activeApps = overview.jobPipeline.reduce((sum, s) => sum + s.total, 0);
  const followUpsDue = overview.followUpsDue;
  const topStages = [...overview.jobPipeline]
    .filter((s) => s.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 4);

  const allNotes = source.notes?.notes ?? [];
  const activeNotes = allNotes.filter((n) => !n.archivedAt).length;
  const archivedNotes = allNotes.length - activeNotes;
  const noteCategories = source.notes?.categoryCount ?? 0;

  const routine = source.routine;
  const routinePct =
    routine && routine.eligible > 0 ? Math.round((routine.completed / routine.eligible) * 100) : 0;
  const topHabits = (routine?.habits ?? []).slice(0, 4);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const allocList = [...(time?.categories ?? [])]
    .filter((c) => c.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 4)
    .map((c, idx) => ({
      id: c.categoryId,
      label: catMap.get(c.categoryId)?.name ?? "Category",
      minutes: c.minutes,
      color: catMap.get(c.categoryId)?.color ?? SPECTRUM[idx % SPECTRUM.length]!,
    }));

  const maxMonthVal = Math.max(1, ...months.flatMap((m) => [m.inflow, m.outflow]));
  const portfolio = finance?.portfolio;
  const portfolioSegments = (portfolio?.breakdownByClass ?? []).map((item, idx) => ({
    id: item.label,
    label: item.label,
    value: item.value,
    color: item.color ?? SPECTRUM[idx % SPECTRUM.length]!,
    hint: `${item.pct}%`,
  }));

  const sleepSessions = (time?.nightSleep?.sessions ?? []).slice(-6);
  const maxSleep = Math.max(480, ...sleepSessions.map((s) => s.minutes));

  const totalAlloc = allocList.reduce((s, c) => s + c.minutes, 0) || 1;
  const workloadBars = Array.from({ length: 24 }, (_, idx) => {
    const cat = allocList[idx % Math.max(1, allocList.length)];
    const ratio = cat ? cat.minutes / totalAlloc : 0.25;
    const wave = 0.45 + 0.55 * Math.abs(Math.sin(idx * 0.75 + 0.4));
    return {
      heightPct: Math.max(18, Math.min(100, Math.round((0.35 + ratio) * wave * 100))),
      color: cat?.color ?? "var(--aqua)",
    };
  });

  const focusDash = 2 * Math.PI * 58;
  const focusOffset = focusDash * (1 - Math.max(0, Math.min(100, focusPct)) / 100);
  const arcTotal = 135;
  const arcFill = Math.round(
    (Math.min(100, Math.round((uniqueMin / (7 * 600)) * 100)) / 100) * arcTotal,
  );
  const totalSpend = spendingCats.reduce((s, c) => s + c.amount, 0) || 1;

  return (
    <div className="bento-v2">
      {/* ROW 1: 4-COLUMN COMPACT KPI STRIP */}
      <section className="bento-v2-kpis" aria-label="Key metrics">
        <Link href="/finance" className="bento-v2-card bento-v2-kpi">
          <div className="bento-v2-kpi-head">
            <span>Net Worth</span>
          </div>
          <div className="bento-v2-kpi-body">
            <div>
              <strong className="bento-v2-num">
                {netWorth !== null ? formatIdrCompact(netWorth) : "-"}
              </strong>
              <p className="bento-v2-sub">
                {liquidCash !== null ? `Liquid ${formatIdrCompact(liquidCash)}` : "Sync finance"}
              </p>
            </div>
            <div className="bento-v2-pills" aria-hidden="true">
              {(months.length > 0
                ? months
                : Array.from({ length: 6 }, () => ({ inflow: 1, outflow: 0 }))
              ).map((m, i) => {
                const h = Math.max(
                  22,
                  Math.round((Math.max(m.inflow, m.outflow) / maxMonthVal) * 100),
                );
                return (
                  <span
                    key={i}
                    className="bento-v2-pill-bar"
                    data-peak={String(i === months.length - 1)}
                    style={{ height: `${h}%` }}
                  />
                );
              })}
            </div>
          </div>
        </Link>

        <Link href="/daily-tracker" className="bento-v2-card bento-v2-kpi">
          <div className="bento-v2-kpi-head">
            <span>Focus Share</span>
          </div>
          <div className="bento-v2-kpi-body">
            <div>
              <strong className="bento-v2-num">{focusPct}%</strong>
              <p className="bento-v2-sub">{formatMinutes(focusMin)} focus (7d)</p>
            </div>
            <svg viewBox="0 0 100 44" className="bento-v2-spark" aria-hidden="true">
              <defs>
                <linearGradient id="bentoSparkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--aqua)" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="var(--aqua)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M 2 38 C 22 38, 36 28, 50 16 C 62 6, 74 8, 86 14 L 98 16 L 98 42 L 2 42 Z"
                fill="url(#bentoSparkGrad)"
              />
              <path
                d="M 2 38 C 22 38, 36 28, 50 16 C 62 6, 74 8, 86 14 L 98 16"
                fill="none"
                stroke="var(--aqua)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="66" cy="9" r="3" fill="var(--lime)" />
            </svg>
          </div>
        </Link>

        <Link href="/daily-tracker" className="bento-v2-card bento-v2-kpi">
          <div className="bento-v2-kpi-head">
            <span>Tracked Time</span>
          </div>
          <div className="bento-v2-kpi-body">
            <div>
              <strong className="bento-v2-num">{formatMinutes(uniqueMin)}</strong>
              <p className="bento-v2-sub">{formatMinutes(sleepMin)} sleep (7d)</p>
            </div>
            <svg viewBox="0 0 100 50" className="bento-v2-spark" aria-hidden="true">
              <path
                d="M 10 44 A 38 38 0 0 1 90 44"
                fill="none"
                stroke="var(--surface-soft)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M 10 44 A 38 38 0 0 1 90 44"
                fill="none"
                stroke="var(--aqua)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={`${arcFill} ${arcTotal}`}
              />
            </svg>
          </div>
        </Link>

        <Link href="/projects" className="bento-v2-card bento-v2-kpi">
          <div className="bento-v2-kpi-head">
            <span>Tasks &amp; Jobs</span>
          </div>
          <div className="bento-v2-kpi-body">
            <div>
              <strong className="bento-v2-num">
                {tasksDone}/{tasksTotal}
              </strong>
              <p className="bento-v2-sub">
                {taskPct}% done · {activeApps} jobs
              </p>
            </div>
            <div className="bento-v2-blocks" aria-hidden="true">
              <span style={{ height: "75%" }} />
              <span style={{ height: "55%" }} />
              <span style={{ height: "90%" }} />
              <span
                style={{
                  height: `${Math.max(30, taskPct)}%`,
                  background: followUpsDue > 0 ? "var(--pink)" : "var(--lime)",
                }}
              />
            </div>
          </div>
        </Link>
      </section>

      {/* ROW 2: 4 / 5 / 3 ASYMMETRIC BENTO WITH EQUAL HEIGHT */}
      <section className="bento-v2-lower" aria-label="Workspace overview">
        <div className="bento-v2-col-left">
          <Link href="/finance/cashflow" className="bento-v2-card bento-v2-grow">
            <div className="bento-v2-card-head">
              <h2>Monthly Cash Flow</h2>
              <span className="bento-v2-tag">{formatIdrCompact(netCash)} net</span>
            </div>
            {months.length > 0 ? (
              <div className="bento-v2-cash-bars">
                {months.map((m) => (
                  <div key={m.label} className="bento-v2-cash-col">
                    <div className="bento-v2-cash-pair">
                      <span
                        className="bento-v2-bar-in"
                        style={{
                          height: `${Math.max(8, Math.round((m.inflow / maxMonthVal) * 100))}%`,
                        }}
                      />
                      <span
                        className="bento-v2-bar-out"
                        style={{
                          height: `${Math.max(8, Math.round((m.outflow / maxMonthVal) * 100))}%`,
                        }}
                      />
                    </div>
                    <small>{m.label.slice(0, 3)}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="bento-v2-sub">No cashflow records yet.</p>
            )}
            <div className="bento-v2-legend-inline">
              <span>
                <i style={{ background: "var(--lime)" }} /> Inflow
              </span>
              <span>
                <i style={{ background: "var(--aqua)" }} /> Outflow
              </span>
            </div>
          </Link>

          <Link href="/daily-tracker" className="bento-v2-card">
            <div className="bento-v2-card-head">
              <h2>Time Spectrum</h2>
              <span className="bento-v2-tag">{formatMinutes(uniqueMin)}</span>
            </div>
            <div className="bento-v2-spectrum" aria-hidden="true">
              {workloadBars.map((bar, idx) => (
                <span
                  key={idx}
                  style={{ height: `${bar.heightPct}%`, backgroundColor: bar.color }}
                />
              ))}
            </div>
            <div className="bento-v2-legend-inline">
              {allocList.map((cat) => (
                <span key={cat.id}>
                  <i style={{ background: cat.color }} /> {cat.label}
                </span>
              ))}
            </div>
          </Link>
        </div>

        <Link href="/finance/portfolio" className="bento-v2-card bento-v2-col-mid">
          <div className="bento-v2-card-head">
            <h2>Portfolio &amp; Sleep</h2>
            {portfolio ? (
              <span className="bento-v2-tag">
                {portfolio.unrealizedPnlPct >= 0 ? "+" : ""}
                {portfolio.unrealizedPnlPct.toFixed(1)}% P/L
              </span>
            ) : null}
          </div>

          <div className="bento-v2-mid-portfolio">
            {portfolio ? (
              <>
                <DonutChart
                  segments={portfolioSegments}
                  centerValue={formatIdrCompact(portfolio.totalMarketValue)}
                  centerLabel="Market value"
                  size={104}
                  strokeWidth={11}
                  ariaLabel="Portfolio allocation"
                />
                <ul className="bento-v2-asset-list">
                  {portfolioSegments.slice(0, 4).map((seg) => (
                    <li key={seg.id}>
                      <span>
                        <i style={{ background: seg.color }} />
                        {seg.label}
                      </span>
                      <strong>{seg.hint}</strong>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="bento-v2-sub">Connect Finance sheet to display holdings.</p>
            )}
          </div>

          <div className="bento-v2-mid-sleep">
            <div className="bento-v2-card-head">
              <span className="bento-v2-sub">Night Sleep rhythm</span>
              <span className="bento-v2-tag">{formatMinutes(sleepMin)}</span>
            </div>
            {sleepSessions.length > 0 ? (
              <div className="bento-v2-sleep-bars">
                {sleepSessions.map((s, idx) => (
                  <div key={idx} className="bento-v2-sleep-col">
                    <div className="bento-v2-sleep-track">
                      <span
                        style={{
                          height: `${Math.max(12, Math.round((s.minutes / maxSleep) * 100))}%`,
                        }}
                      />
                    </div>
                    <small>{s.startedAt.slice(5, 10)}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="bento-v2-sub">No Night Sleep sessions recorded.</p>
            )}
          </div>

          <div className="bento-v2-mid-foot">
            <span>
              <i className="bento-v2-dot" /> {overview.activeProjects} active projects ·{" "}
              {activeNotes} notes
            </span>
            <span>7d window</span>
          </div>
        </Link>

        <div className="bento-v2-col-right">
          <div className="bento-v2-card bento-v2-focus bento-v2-grow">
            <div style={{ textAlign: "center" }}>
              <h2>Focus Ratio</h2>
              <p className="bento-v2-sub">
                {formatMinutes(focusMin)} · {formatMinutes(overlapMin)} overlap
              </p>
            </div>
            <div className="bento-v2-focus-ring">
              <svg viewBox="0 0 140 140" aria-label={`Focus ${focusPct}%`}>
                <circle
                  cx="70"
                  cy="70"
                  r="58"
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="10"
                />
                <circle
                  cx="70"
                  cy="70"
                  r="58"
                  fill="none"
                  stroke="var(--lime)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={focusDash}
                  strokeDashoffset={focusOffset}
                  transform="rotate(-90 70 70)"
                />
              </svg>
              <div className="bento-v2-focus-center">
                <strong>{focusPct}%</strong>
                <span>Focus</span>
              </div>
            </div>
            <Link href="/daily-tracker" className="bento-v2-focus-btn">
              Open Daily Tracker
            </Link>
          </div>

          <Link href="/jobs" className="bento-v2-card">
            <div className="bento-v2-card-head">
              <h2>Job Pipeline</h2>
              <span className="bento-v2-tag">{activeApps} active</span>
            </div>
            <div className="bento-v2-waffle-row">
              <div className="bento-v2-waffle" aria-hidden="true">
                {Array.from({ length: 40 }, (_, i) => (
                  <span
                    key={i}
                    data-filled={String(i < Math.min(40, activeApps * 3))}
                    data-due={String(followUpsDue > 0 && i < followUpsDue * 3)}
                  />
                ))}
              </div>
              <div>
                <strong className="bento-v2-num-sm">{followUpsDue}</strong>
                <p className="bento-v2-sub">follow-ups due</p>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ROW 3: 3-COLUMN PATTERN INSIGHTS (ROUTINE/HABITS · RUNWAY/SPENDING · STAGES/NOTES) */}
      <section className="bento-v2-row3" aria-label="Module insights">
        <Link href="/weekly-scheduler" className="bento-v2-card">
          <div className="bento-v2-card-head">
            <h2>Routine &amp; Habits</h2>
            <span className="bento-v2-tag">{routinePct}% week</span>
          </div>
          <div className="bento-v2-week-dots" aria-label="Weekly completion by day">
            {(
              routine?.days ??
              Array.from({ length: 7 }, (_, i) => ({
                date: String(i),
                planned: 0,
                checked: 0,
                future: false,
              }))
            ).map((day, idx) => {
              const ratio = day.planned > 0 ? day.checked / day.planned : 0;
              return (
                <div key={day.date} className="bento-v2-week-day">
                  <span
                    className="bento-v2-week-node"
                    data-state={
                      day.future ? "future" : ratio >= 0.8 ? "full" : ratio > 0 ? "part" : "empty"
                    }
                  />
                  <small>{DAY_SHORT[idx]}</small>
                </div>
              );
            })}
          </div>
          {topHabits.length > 0 ? (
            <ul className="bento-v2-habit-dots">
              {topHabits.map((h) => {
                const filled = h.planned > 0 ? Math.round((h.checked / h.planned) * 8) : 0;
                return (
                  <li key={h.title}>
                    <span>{h.title}</span>
                    <div aria-hidden="true">
                      {Array.from({ length: 8 }, (_, idx) => (
                        <i key={idx} data-on={String(idx < filled)} />
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="bento-v2-sub">No weekly schedule entries yet.</p>
          )}
        </Link>

        <Link href="/finance" className="bento-v2-card">
          <div className="bento-v2-card-head">
            <h2>Runway &amp; Spending</h2>
            <span className="bento-v2-tag">
              {runwayDays !== null ? `${runwayDays}d runway` : "-"}
            </span>
          </div>
          <div className="bento-v2-runway-wrap">
            <div className="bento-v2-runway-row">
              <strong className="bento-v2-num-sm">
                {savingsRate !== null ? `${Math.round(savingsRate)}%` : "-"}
              </strong>
              <span className="bento-v2-sub">savings rate</span>
            </div>
            <div className="bento-v2-strip" aria-hidden="true">
              {spendingCats.map((cat, idx) => (
                <span
                  key={cat.name}
                  style={{
                    width: `${Math.max(8, Math.round((cat.amount / totalSpend) * 100))}%`,
                    background: SPECTRUM[idx % SPECTRUM.length],
                  }}
                />
              ))}
            </div>
            <div className="bento-v2-legend-inline">
              {spendingCats.map((cat, idx) => (
                <span key={cat.name}>
                  <i style={{ background: SPECTRUM[idx % SPECTRUM.length] }} />
                  {cat.name}
                </span>
              ))}
            </div>
          </div>
        </Link>

        <Link href="/notes" className="bento-v2-card">
          <div className="bento-v2-card-head">
            <h2>Stages &amp; Notes</h2>
            <span className="bento-v2-tag">{activeNotes} notes</span>
          </div>
          <div className="bento-v2-strip" aria-hidden="true">
            {topStages.map((stage, idx) => (
              <span
                key={stage.status}
                style={{
                  width: `${Math.max(10, Math.round((stage.total / Math.max(1, activeApps)) * 100))}%`,
                  background: SPECTRUM[idx % SPECTRUM.length],
                }}
              />
            ))}
          </div>
          <ul className="bento-v2-asset-list">
            {topStages.map((stage, idx) => (
              <li key={stage.status}>
                <span>
                  <i style={{ background: SPECTRUM[idx % SPECTRUM.length] }} />
                  {stage.status}
                </span>
                <strong>{stage.total}</strong>
              </li>
            ))}
          </ul>
          <div className="bento-v2-mid-foot">
            <span>{noteCategories} note categories</span>
            <span>{archivedNotes} archived</span>
          </div>
        </Link>
      </section>
    </div>
  );
}
