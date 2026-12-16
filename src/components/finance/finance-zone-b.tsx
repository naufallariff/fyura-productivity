"use client";

import { useState } from "react";
import type { AssetClassKey, FinanceAnalyticsResult } from "@/shared/finance/analytics";
import { DonutChart, formatIdrCompact, formatIdrFull } from "./finance-bento-charts";
import { FinanceFvSimulator } from "./finance-fv-simulator";

const ASSET_COLORS = [
  "var(--lime)",
  "var(--aqua)",
  "var(--violet)",
  "var(--blue)",
  "var(--orange)",
  "var(--pink)",
];

export function FinanceZoneB({ analytics }: { analytics: FinanceAnalyticsResult }) {
  const [assetFilter, setAssetFilter] = useState<"all" | AssetClassKey>("all");
  const { portfolio } = analytics;
  const holdings =
    assetFilter === "all"
      ? portfolio.holdings
      : portfolio.holdings.filter((h) => h.assetClass === assetFilter);
  const topHoldingMax = Math.max(1, ...holdings.map((h) => h.marketValueIdr));

  return (
    <section className="fin-zone" aria-label="Investments">
      <div className="fin-zone-head">
        <h2>Investments</h2>
        <div className="fin-zone-meta fin-num">
          Realized Gain:{" "}
          <strong className={portfolio.realizedPnlIdr >= 0 ? "fin-lime" : "fin-rose"}>
            {portfolio.realizedPnlIdr >= 0 ? "+" : ""}
            {formatIdrFull(portfolio.realizedPnlIdr)}
          </strong>
        </div>
      </div>

      <div className="fin-kpi-4">
        <div className="fin-card fin-kpi">
          <span className="fin-kpi-label">Portfolio Value</span>
          <div className="fin-kpi-val fin-num">{formatIdrFull(portfolio.totalMarketValue)}</div>
          <small className="fin-aqua">{portfolio.holdings.length} active holdings</small>
        </div>

        <div className="fin-card fin-kpi">
          <span className="fin-kpi-label">Invested Capital</span>
          <div className="fin-kpi-val fin-num">{formatIdrFull(portfolio.totalCostBasis)}</div>
          <small className="fin-muted">Total capital put in</small>
        </div>

        <div className="fin-card fin-kpi">
          <span className="fin-kpi-label">Open Return</span>
          <div
            className={`fin-kpi-val fin-num ${portfolio.unrealizedPnlIdr >= 0 ? "fin-lime" : "fin-rose"}`}
          >
            {formatIdrFull(portfolio.unrealizedPnlIdr)} (
            {portfolio.unrealizedPnlPct >= 0 ? "+" : ""}
            {portfolio.unrealizedPnlPct}%)
          </div>
          <small className="fin-muted">Unrealized profit or loss</small>
        </div>

        <div className="fin-card fin-kpi">
          <span className="fin-kpi-label">Realized Gain</span>
          <div
            className={`fin-kpi-val fin-num ${portfolio.realizedPnlIdr >= 0 ? "fin-lime" : "fin-rose"}`}
          >
            {portfolio.realizedPnlIdr >= 0 ? "+" : ""}
            {formatIdrFull(portfolio.realizedPnlIdr)}
          </div>
          <small className="fin-muted">Closed trades profit</small>
        </div>
      </div>

      <div className="fin-grid-12">
        <div className="fin-col-5 fin-card fin-alloc-card">
          <div>
            <div className="fin-card-head">
              <h3>Asset Allocation</h3>
              <strong className="fin-lime fin-num">
                {formatIdrCompact(portfolio.totalMarketValue)}
              </strong>
            </div>

            <div className="fin-asset-pills" role="group" aria-label="Filter holdings by class">
              {(
                [
                  ["all", "All"],
                  ["money_market", "Money Market"],
                  ["crypto", "Crypto"],
                  ["stocks", "Stocks"],
                  ["fiat_cash", "Cash"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={assetFilter === key ? "is-active" : ""}
                  onClick={() => setAssetFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <DonutChart
              slices={portfolio.breakdownByClass.map((item) => ({
                key: item.key,
                label: item.label,
                value: item.value,
                pct: item.pct,
                color: item.color,
              }))}
              centerLabel="Total"
              centerValue={formatIdrCompact(portfolio.totalMarketValue)}
              hideLegend
            />

            {portfolio.breakdownByClass.length > 0 && (
              <ul className="fin-alloc-legend fin-num">
                {portfolio.breakdownByClass.map((item) => (
                  <li key={item.key}>
                    <span className="fin-alloc-legend-name">
                      <i style={{ background: item.color }} />
                      {item.label}
                    </span>
                    <span className="fin-alloc-legend-val">
                      <strong>{item.pct.toFixed(1)}%</strong>
                      <small className="fin-muted">{formatIdrCompact(item.value)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="fin-alloc-tiles fin-num">
            {portfolio.breakdownByClass.slice(0, 2).map((item) => (
              <div key={item.key} className="fin-alloc-tile">
                <small>{item.label}</small>
                <strong>{formatIdrFull(item.value)}</strong>
                <span className="fin-aqua">{item.pct.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="fin-col-7 fin-card fin-positions-card">
          <div>
            <div className="fin-card-head">
              <h3>Top Holdings</h3>
              <strong className="fin-muted-sm fin-num">
                {formatIdrFull(holdings.reduce((s, h) => s + h.marketValueIdr, 0))}
              </strong>
            </div>

            {holdings.length ? (
              <div className="fin-vchart is-tall" aria-label="Position value comparison">
                <div className="fin-vchart-axis fin-num" aria-hidden="true">
                  <span>{formatIdrCompact(topHoldingMax)}</span>
                  <span>{formatIdrCompact(topHoldingMax / 2)}</span>
                  <span>Rp 0</span>
                </div>
                <div className="fin-vchart-stage">
                  <div className="fin-vchart-gridlines" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="fin-vchart-cols">
                    {holdings.slice(0, 6).map((h, idx) => (
                      <div key={`${h.assetClass}-${h.symbol}`} className="fin-vchart-col">
                        <div className="fin-vchart-track">
                          <i
                            style={{
                              height: `${Math.max(10, (h.marketValueIdr / topHoldingMax) * 100)}%`,
                              background: ASSET_COLORS[idx % ASSET_COLORS.length],
                            }}
                          />
                        </div>
                        <span title={h.symbol}>{h.symbol}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="fin-muted">No holdings in this category.</p>
            )}
          </div>

          {holdings.length > 0 && (
            <div className="fin-pos-tiles fin-num">
              {holdings.slice(0, 6).map((h) => (
                <div key={`${h.assetClass}-${h.symbol}`} className="fin-pos-tile">
                  <div className="fin-pos-tile-head">
                    <strong title={h.symbol}>{h.symbol}</strong>
                    <span className="fin-aqua">{h.sharePct.toFixed(1)}%</span>
                  </div>
                  <div className="fin-pos-tile-val fin-lime">
                    {formatIdrCompact(h.marketValueIdr)}
                  </div>
                  <small className={h.unrealizedPnlPct >= 0 ? "fin-lime" : "fin-rose"}>
                    {h.unrealizedPnlPct >= 0 ? "+" : ""}
                    {h.unrealizedPnlPct.toFixed(2)}%
                  </small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <FinanceFvSimulator
        marketValue={portfolio.totalMarketValue}
        costBasis={portfolio.totalCostBasis}
      />
    </section>
  );
}
