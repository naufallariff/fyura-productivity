"use client";

import { useState } from "react";
import type { FinanceAnalyticsResult } from "@/shared/finance/analytics";
import {
  CashflowTrendChart,
  DonutChart,
  formatIdrCompact,
  formatIdrFull,
} from "./finance-bento-charts";

const ASSET_COLORS = [
  "var(--aqua)",
  "var(--lime)",
  "var(--violet)",
  "var(--orange)",
  "var(--pink)",
  "var(--blue)",
];

export function FinanceZoneA({
  analytics,
  walletFilter,
  onToggleWallet,
}: {
  analytics: FinanceAnalyticsResult;
  walletFilter: string;
  onToggleWallet: (name: string) => void;
}) {
  const [showCumulative, setShowCumulative] = useState(false);
  const [recSearch, setRecSearch] = useState("");
  const [paySearch, setPaySearch] = useState("");

  const { summary, ifrs } = analytics;
  const allocTotal = Math.max(
    1,
    analytics.allocations.inelastic +
      analytics.allocations.elastic +
      analytics.allocations.capital +
      analytics.allocations.goal,
  );
  const economicSlices = [
    {
      key: "inelastic",
      label: "Essentials",
      value: analytics.allocations.inelastic,
      pct: Math.round((analytics.allocations.inelastic / allocTotal) * 1000) / 10,
      color: "var(--aqua)",
    },
    {
      key: "elastic",
      label: "Lifestyle",
      value: analytics.allocations.elastic,
      pct: Math.round((analytics.allocations.elastic / allocTotal) * 1000) / 10,
      color: "var(--pink)",
    },
    {
      key: "capital",
      label: "Investments",
      value: analytics.allocations.capital,
      pct: Math.round((analytics.allocations.capital / allocTotal) * 1000) / 10,
      color: "var(--lime)",
    },
    {
      key: "goal",
      label: "Goals",
      value: analytics.allocations.goal,
      pct: Math.round((analytics.allocations.goal / allocTotal) * 1000) / 10,
      color: "var(--violet)",
    },
  ];

  const receivables = ifrs.debtCounterparties.filter((d) => d.netBalance > 0);
  const payables = ifrs.debtCounterparties.filter((d) => d.netBalance < 0);
  const matchDebtItem = (
    d: { counterparty: string; netBalance: number; txCount: number },
    query: string,
  ) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const rawAmt = String(Math.abs(Math.round(d.netBalance)));
    const fullAmt = formatIdrFull(d.netBalance).toLowerCase();
    const compactAmt = formatIdrCompact(d.netBalance).toLowerCase();
    const txLabel = `${d.txCount} tx`;
    return (
      d.counterparty.toLowerCase().includes(q) ||
      rawAmt.includes(q) ||
      fullAmt.includes(q) ||
      compactAmt.includes(q) ||
      txLabel.includes(q)
    );
  };
  const filteredRec = receivables.filter((d) => matchDebtItem(d, recSearch));
  const filteredPay = payables.filter((d) => matchDebtItem(d, paySearch));

  const walletGroups = [
    {
      key: "liquid",
      label: "Liquid Wallets",
      color: "var(--lime)",
      accent: "lime",
      items: analytics.wallets.filter((w) => w.kind === "operational"),
    },
    {
      key: "emoney",
      label: "E-money",
      color: "var(--blue)",
      accent: "sky",
      items: analytics.wallets.filter((w) => w.kind === "emoney"),
    },
    {
      key: "vault",
      label: "Savings Vault",
      color: "var(--aqua)",
      accent: "aqua",
      items: analytics.wallets.filter((w) => w.kind === "savings"),
    },
  ].filter((g) => g.items.length > 0);

  const walletTotalSum = Math.max(
    1,
    walletGroups.reduce(
      (sum, g) => sum + g.items.reduce((s, w) => s + Math.max(0, w.balance), 0),
      0,
    ),
  );

  const chartWallets = analytics.wallets
    .filter((w) => w.kind === "operational" || w.kind === "emoney")
    .slice(0, 6);
  const maxWalletBal = Math.max(1, ...chartWallets.map((w) => Math.abs(w.balance)));

  const topSixCats = analytics.topCategories.slice(0, 6);
  const topCatMax = Math.max(1, ...topSixCats.map((c) => c.amount));
  const topCatSum = Math.max(
    1,
    topSixCats.reduce((sum, c) => sum + c.amount, 0),
  );

  const topInflowCps = [...analytics.topCounterparties]
    .filter((c) => c.inflow > 0)
    .sort((a, b) => b.inflow - a.inflow)
    .slice(0, 4);
  const maxInflowCp = Math.max(1, ...topInflowCps.map((c) => c.inflow));

  const topOutflowCps = [...analytics.topCounterparties]
    .filter((c) => c.outflow > 0)
    .sort((a, b) => b.outflow - a.outflow)
    .slice(0, 4);
  const maxOutflowCp = Math.max(1, ...topOutflowCps.map((c) => c.outflow));

  return (
    <section className="fin-zone" aria-label="Cashflow and Wallets">
      <div className="fin-zone-head">
        <h2>Cashflow &amp; Wallets</h2>
        <div className="fin-zone-meta fin-num">
          Net Worth: <strong className="fin-lime">{formatIdrFull(ifrs.equityNetWorth)}</strong> ·
          Liabilities: <strong>{formatIdrFull(ifrs.totalLiabilities)}</strong>
        </div>
      </div>

      {/* KPI Row: 4 Cards */}
      <div className="fin-kpi-4">
        <div className="fin-hero-lime">
          <div className="fin-kpi-top">
            <span className="fin-kpi-eyebrow">AVAILABLE CASH</span>
            <span className="fin-pill-dark fin-num">{summary.cashRunwayDays}d Runway</span>
          </div>
          <div className="fin-kpi-mid">
            <div className="fin-kpi-big fin-num">{formatIdrFull(summary.netOperationalCash)}</div>
            <div className="fin-kpi-sub fin-num">
              Avg spend: {formatIdrCompact(summary.avgMonthlyBurn)} / mo
            </div>
          </div>
        </div>

        <div className="fin-card fin-kpi">
          <div className="fin-kpi-top">
            <span className="fin-kpi-label">Inflow vs Outflow</span>
            <span className="fin-kpi-pct fin-aqua fin-num">
              Saved {summary.savingsRatePercent}%
            </span>
          </div>
          <div className="fin-kpi-split fin-num">
            <div>
              <small>Inflow</small>
              <strong className="fin-lime">{formatIdrFull(summary.totalInflow)}</strong>
            </div>
            <div>
              <small>Outflow</small>
              <strong className="fin-rose">{formatIdrFull(summary.totalOutflow)}</strong>
            </div>
          </div>
          <div className="fin-kpi-foot fin-num">
            <span>Net Savings</span>
            <strong className="fin-aqua">{formatIdrFull(summary.netSavings)}</strong>
          </div>
        </div>

        <div className="fin-card fin-kpi">
          <div className="fin-kpi-top">
            <span className="fin-kpi-label">Receivables</span>
            <span className="fin-kpi-count fin-num">{receivables.length} people</span>
          </div>
          <div className="fin-kpi-val fin-aqua fin-num">
            {formatIdrFull(summary.receivableTotal)}
          </div>
          <div className="fin-kpi-foot fin-num">
            <span>Owed to you</span>
            <span className="fin-muted">Open balances</span>
          </div>
        </div>

        <div className="fin-card fin-kpi">
          <div className="fin-kpi-top">
            <span className="fin-kpi-label">Payables</span>
            <span className="fin-kpi-count fin-num">{payables.length} people</span>
          </div>
          <div className="fin-kpi-val fin-rose fin-num">{formatIdrFull(summary.payableTotal)}</div>
          <div className="fin-kpi-foot fin-num">
            <span>You owe</span>
            <span className="fin-muted">Open balances</span>
          </div>
        </div>
      </div>

      {/* Row 2: 5 + 7 Asymmetric Bento */}
      <div className="fin-grid-12">
        <div className="fin-col-5 fin-card fin-wallets-card">
          <div>
            <div className="fin-card-head">
              <h3>Wallets</h3>
              <span className="fin-num fin-muted">{formatIdrCompact(walletTotalSum)}</span>
            </div>

            {walletGroups.length > 0 && (
              <div className="fin-mix-wrap" aria-label="Wallet liquidity mix">
                <div className="fin-mix-bar">
                  {walletGroups.map((group) => {
                    const sub = group.items.reduce((s, w) => s + Math.max(0, w.balance), 0);
                    const pct = Math.max(4, (sub / walletTotalSum) * 100);
                    return (
                      <i
                        key={group.key}
                        style={{ width: `${pct}%`, background: group.color }}
                        title={`${group.label}: ${formatIdrFull(sub)}`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <div className="fin-tier-stack">
              {walletGroups.map((group) => {
                const subtotal = group.items.reduce((s, w) => s + w.balance, 0);
                return (
                  <div key={group.key} className="fin-tier-box" data-accent={group.accent}>
                    <div className="fin-tier-head">
                      <span>
                        <i />
                        {group.label}
                      </span>
                      <strong className="fin-num">{formatIdrFull(subtotal)}</strong>
                    </div>
                    <div className="fin-tier-rows">
                      {group.items.map((w) => (
                        <button
                          key={w.name}
                          type="button"
                          className={`fin-tier-row ${walletFilter === w.name ? "is-active" : ""}`}
                          onClick={() => onToggleWallet(w.name)}
                        >
                          <span>{w.name}</span>
                          <strong className="fin-num">{formatIdrFull(w.balance)}</strong>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {chartWallets.length > 0 && (
            <div className="fin-vchart" aria-label="Wallet balances">
              <div className="fin-vchart-axis fin-num" aria-hidden="true">
                <span>{formatIdrCompact(maxWalletBal)}</span>
                <span>{formatIdrCompact(maxWalletBal / 2)}</span>
                <span>Rp 0</span>
              </div>
              <div className="fin-vchart-stage">
                <div className="fin-vchart-gridlines" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="fin-vchart-cols">
                  {chartWallets.map((w, idx) => (
                    <div key={w.name} className="fin-vchart-col">
                      <div className="fin-vchart-track">
                        <i
                          style={{
                            height: `${Math.max(8, (Math.max(0, w.balance) / maxWalletBal) * 100)}%`,
                            background: ASSET_COLORS[idx % ASSET_COLORS.length],
                          }}
                        />
                      </div>
                      <span title={w.name}>{w.shortName}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="fin-col-7 fin-stack">
          <div className="fin-card">
            <div className="fin-card-head">
              <h3>Monthly Cashflow</h3>
              <button
                type="button"
                className="fin-ghost-pill"
                onClick={() => setShowCumulative((v) => !v)}
              >
                {showCumulative ? "Monthly Bars" : "Cumulative Line"}
              </button>
            </div>
            <CashflowTrendChart points={analytics.monthlyTrend} showCumulative={showCumulative} />
            {analytics.monthlyTrend.length > 0 && (
              <div className="fin-month-chips fin-num">
                {analytics.monthlyTrend.slice(-6).map((pt) => (
                  <div key={pt.key} className="fin-month-chip">
                    <small>{pt.label}</small>
                    <strong className={pt.net >= 0 ? "fin-lime" : "fin-rose"}>
                      {pt.net >= 0 ? "+" : ""}
                      {formatIdrCompact(pt.net)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="fin-card fin-econ-card">
            <div className="fin-econ-left">
              <div className="fin-card-head">
                <h3>Spending Split</h3>
              </div>
              <DonutChart
                slices={economicSlices}
                centerLabel="Total"
                centerValue={formatIdrCompact(allocTotal)}
                hideLegend
              />
            </div>
            <ul className="fin-econ-bars fin-num">
              {economicSlices.map((slice) => (
                <li key={slice.key}>
                  <div className="fin-econ-row">
                    <span>
                      <i style={{ background: slice.color }} />
                      {slice.label}
                    </span>
                    <strong>
                      {slice.pct.toFixed(1)}% · {formatIdrCompact(slice.value)}
                    </strong>
                  </div>
                  <div className="fin-bar-track">
                    <i style={{ width: `${Math.max(2, slice.pct)}%`, background: slice.color }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Row 3: 6 + 6 Spending & Counterparties */}
      <div className="fin-grid-12">
        <div className="fin-col-6 fin-card">
          <div className="fin-card-head">
            <h3>Top Spending</h3>
          </div>
          {topSixCats.length ? (
            <>
              <ul className="fin-spend-list">
                {topSixCats.map((cat, idx) => {
                  const share = Math.round((cat.amount / topCatSum) * 100);
                  return (
                    <li key={cat.name}>
                      <span className="fin-spend-name" title={cat.name}>
                        {cat.name} ({share}%)
                      </span>
                      <div className="fin-spend-track">
                        <i
                          style={{
                            width: `${Math.max(5, (cat.amount / topCatMax) * 100)}%`,
                            background: ASSET_COLORS[idx % ASSET_COLORS.length],
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="fin-axis-row fin-num" aria-hidden="true">
                <span>Rp 0</span>
                <span>{formatIdrCompact(topCatMax / 2)}</span>
                <span>{formatIdrCompact(topCatMax)}</span>
              </div>
            </>
          ) : (
            <p className="fin-muted">No spending in this period.</p>
          )}
        </div>

        <div className="fin-col-6 fin-card">
          <div className="fin-card-head">
            <h3>Top Counterparties</h3>
            <span className="fin-muted fin-num">Inflow vs Outflow</span>
          </div>
          {topInflowCps.length || topOutflowCps.length ? (
            <div className="fin-cp-split">
              <div className="fin-cp-col">
                <span className="fin-cp-heading fin-aqua">Top Inflows</span>
                <ul className="fin-cp-list fin-num">
                  {topInflowCps.map((c) => (
                    <li key={`in-${c.name}`}>
                      <div className="fin-cp-row-head">
                        <span title={c.name}>{c.name}</span>
                        <strong className="fin-aqua">+{formatIdrCompact(c.inflow)}</strong>
                      </div>
                      <div className="fin-bar-track">
                        <i
                          style={{
                            width: `${Math.max(8, (c.inflow / maxInflowCp) * 100)}%`,
                            background: "var(--aqua)",
                          }}
                        />
                      </div>
                    </li>
                  ))}
                  {topInflowCps.length === 0 && <li className="fin-muted">No inflows.</li>}
                </ul>
              </div>

              <div className="fin-cp-col">
                <span className="fin-cp-heading fin-rose">Top Outflows</span>
                <ul className="fin-cp-list fin-num">
                  {topOutflowCps.map((c) => (
                    <li key={`out-${c.name}`}>
                      <div className="fin-cp-row-head">
                        <span title={c.name}>{c.name}</span>
                        <strong className="fin-rose">-{formatIdrCompact(c.outflow)}</strong>
                      </div>
                      <div className="fin-bar-track">
                        <i
                          style={{
                            width: `${Math.max(8, (c.outflow / maxOutflowCp) * 100)}%`,
                            background: "var(--pink)",
                          }}
                        />
                      </div>
                    </li>
                  ))}
                  {topOutflowCps.length === 0 && <li className="fin-muted">No outflows.</li>}
                </ul>
              </div>
            </div>
          ) : (
            <p className="fin-muted">No counterparty flows in this period.</p>
          )}
        </div>
      </div>

      {/* Row 4: 6 + 6 Receivables & Payables */}
      <div className="fin-grid-12">
        <div className="fin-col-6 fin-card fin-debt-card is-rec">
          <div className="fin-debt-head">
            <div>
              <h3>Receivables</h3>
              <span className="fin-muted">Owed to you</span>
            </div>
            <strong className="fin-aqua fin-num">{formatIdrFull(summary.receivableTotal)}</strong>
          </div>
          <input
            type="search"
            className="fin-search-input"
            value={recSearch}
            onChange={(e) => setRecSearch(e.target.value)}
            placeholder="Search name, amount, or count..."
            aria-label="Filter receivables"
          />
          <ul className="fin-debt-list">
            {filteredRec.slice(0, 6).map((item) => (
              <li key={item.counterparty}>
                <div className="fin-debt-person">
                  <strong>{item.counterparty}</strong>
                  <small className="fin-muted fin-num">{item.txCount} tx</small>
                </div>
                <span className="fin-aqua fin-num">{formatIdrFull(item.netBalance)}</span>
              </li>
            ))}
            {filteredRec.length === 0 && <li className="fin-muted">No matching entries.</li>}
          </ul>
        </div>

        <div className="fin-col-6 fin-card fin-debt-card is-pay">
          <div className="fin-debt-head">
            <div>
              <h3>Payables</h3>
              <span className="fin-muted">You owe</span>
            </div>
            <strong className="fin-rose fin-num">{formatIdrFull(-summary.payableTotal)}</strong>
          </div>
          <input
            type="search"
            className="fin-search-input"
            value={paySearch}
            onChange={(e) => setPaySearch(e.target.value)}
            placeholder="Search name, amount, or count..."
            aria-label="Filter payables"
          />
          <ul className="fin-debt-list">
            {filteredPay.slice(0, 6).map((item) => (
              <li key={item.counterparty}>
                <div className="fin-debt-person">
                  <strong>{item.counterparty}</strong>
                  <small className="fin-muted fin-num">{item.txCount} tx</small>
                </div>
                <span className="fin-rose fin-num">{formatIdrFull(item.netBalance)}</span>
              </li>
            ))}
            {filteredPay.length === 0 && <li className="fin-muted">No matching entries.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}
