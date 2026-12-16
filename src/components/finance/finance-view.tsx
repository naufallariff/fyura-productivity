"use client";
import { DataTable } from "@/components/ui/data-table";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FileSpreadsheet,
  Link2,
  RefreshCw,
  RotateCcw,
  Settings2,
  TrendingUp,
  Unlink,
} from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { ReportBars } from "@/components/ui/report-bars";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import {
  disconnectGoogleClient,
  getFinanceBootstrapClient,
  patchFinanceSettingsClient,
  syncFinanceClient,
  type FinanceBootstrapPayload,
} from "@/client/finance";
import type { AssetClassKey } from "@/shared/finance/analytics";
import {
  CashflowTrendChart,
  DonutChart,
  formatIdrCompact,
  formatIdrFull,
} from "./finance-bento-charts";
import { FinanceLedgerTable } from "./finance-ledger-table";
import "@/styles/modules/finance.css";

type FinanceModuleTab = "overview" | "portfolio" | "cashflow" | "explorer";

const ASSET_COLORS = ["#06d6c6", "#b7f34d", "#7c5cff", "#f59e0b", "#ec4899", "#38bdf8", "#a855f7"];

export function FinanceView({
  timezone,
  initialTab = "overview",
  hideTabs = false,
}: {
  timezone: string;
  initialTab?: FinanceModuleTab;
  hideTabs?: boolean;
}) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<FinanceModuleTab>(initialTab);
  const [syncing, setSyncing] = useState(false);
  const [refreshingMarket, setRefreshingMarket] = useState(false);
  const [actionError, setActionError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sheetInput, setSheetInput] = useState("");
  const [savingSheet, setSavingSheet] = useState(false);

  const [monthFilter, setMonthFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [walletFilter, setWalletFilter] = useState("all");
  const [portfolioDrill, setPortfolioDrill] = useState<"all" | AssetClassKey>("all");

  const bootstrapQuery = useQuery({
    queryKey: ["finance", "bootstrap", monthFilter, yearFilter, walletFilter],
    queryFn: ({ signal }) =>
      getFinanceBootstrapClient(
        { month: monthFilter, year: yearFilter, wallet: walletFilter },
        signal,
      ),
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });

  const data = bootstrapQuery.data;
  const google = data?.google;
  const analytics = data?.analytics ?? null;

  async function handleSyncNow() {
    if (syncing) return;
    setSyncing(true);
    setActionError("");
    try {
      const updated = await syncFinanceClient();
      queryClient.setQueryData<FinanceBootstrapPayload>(
        ["finance", "bootstrap", "all", "all", "all"],
        updated,
      );
      await queryClient.invalidateQueries({ queryKey: ["finance"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not sync spreadsheet.");
      await queryClient.invalidateQueries({ queryKey: ["finance", "bootstrap"] });
    } finally {
      setSyncing(false);
    }
  }

  async function handleRefreshMarket() {
    if (refreshingMarket) return;
    setRefreshingMarket(true);
    setActionError("");
    try {
      const updated = await getFinanceBootstrapClient({
        month: monthFilter,
        year: yearFilter,
        wallet: walletFilter,
        refreshMarket: true,
      });
      queryClient.setQueryData(
        ["finance", "bootstrap", monthFilter, yearFilter, walletFilter],
        updated,
      );
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not refresh market quotes.");
    } finally {
      setRefreshingMarket(false);
    }
  }

  async function handleSaveSheet(event: FormEvent) {
    event.preventDefault();
    if (!sheetInput.trim() || savingSheet) return;
    setSavingSheet(true);
    setActionError("");
    try {
      await patchFinanceSettingsClient(sheetInput.trim());
      setSettingsOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["finance", "bootstrap"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Invalid spreadsheet URL or ID.");
    } finally {
      setSavingSheet(false);
    }
  }

  async function handleDisconnectGoogle() {
    setActionError("");
    try {
      await disconnectGoogleClient();
      await queryClient.invalidateQueries({ queryKey: ["finance", "bootstrap"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not disconnect Google.");
    }
  }

  const lastSyncedLabel = data?.lastSyncedAt
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(data.lastSyncedAt))
    : "Not synced yet";

  const portfolioSlices = (() => {
    if (!analytics) return [];
    if (portfolioDrill === "all") {
      return analytics.portfolio.breakdownByClass;
    }
    const items = analytics.portfolio.holdings.filter((h) => h.assetClass === portfolioDrill);
    const classTotal = items.reduce((s, h) => s + Math.max(0, h.marketValueIdr), 0) || 1;
    return items.map((h, idx) => ({
      key: h.symbol,
      label: h.displayName,
      value: h.marketValueIdr,
      pct: Math.round((h.marketValueIdr / classTotal) * 1000) / 10,
      color: ASSET_COLORS[idx % ASSET_COLORS.length]!,
    }));
  })();

  const portfolioCenterTotal = portfolioSlices.reduce((s, x) => s + Math.max(0, x.value), 0);

  const allocTotal = analytics
    ? Math.max(
        1,
        analytics.allocations.inelastic +
          analytics.allocations.elastic +
          analytics.allocations.capital +
          analytics.allocations.goal,
      )
    : 1;

  const economicSlices = analytics
    ? [
        {
          key: "inelastic",
          label: "Survival (Inelastic)",
          value: analytics.allocations.inelastic,
          pct: Math.round((analytics.allocations.inelastic / allocTotal) * 1000) / 10,
          color: "#06d6c6",
        },
        {
          key: "elastic",
          label: "Lifestyle (Elastic)",
          value: analytics.allocations.elastic,
          pct: Math.round((analytics.allocations.elastic / allocTotal) * 1000) / 10,
          color: "#ec4899",
        },
        {
          key: "capital",
          label: "Investment Capital",
          value: analytics.allocations.capital,
          pct: Math.round((analytics.allocations.capital / allocTotal) * 1000) / 10,
          color: "#b7f34d",
        },
        {
          key: "goal",
          label: "Goal Allocation",
          value: analytics.allocations.goal,
          pct: Math.round((analytics.allocations.goal / allocTotal) * 1000) / 10,
          color: "#7c5cff",
        },
      ]
    : [];

  const cryptoPositions =
    analytics?.portfolio.holdings.filter((h) => h.assetClass === "crypto") ?? [];
  const stockPositions =
    analytics?.portfolio.holdings.filter((h) => h.assetClass === "stocks") ?? [];
  const mmPositions =
    analytics?.portfolio.holdings.filter((h) => h.assetClass === "money_market") ?? [];
  const fiatPositions =
    analytics?.portfolio.holdings.filter((h) => h.assetClass === "fiat_cash") ?? [];

  return (
    <div className="finance-workspace">
      <PageHeading
        eyebrow="Personal finance"
        title={
          {
            overview: "Financial overview",
            portfolio: "Portfolio",
            cashflow: "Cash flow & debt",
            explorer: "Ledger explorer",
          }[activeTab]
        }
        description={
          {
            overview: "Net worth, cash balances and monthly cash flow.",
            portfolio: "Asset allocation, holdings and gains or losses.",
            cashflow: "Monthly inflows and outflows, spending and open balances.",
            explorer: "Search and filter the synced ledger.",
          }[activeTab]
        }
      />

      <div className="finance-hero-actions">
        <span className="finance-sync-meta">
          {google?.connected
            ? `Google connected (${google.googleEmail || "linked"}) · Last sync: ${lastSyncedLabel}`
            : google?.status === "needs_reconnect"
              ? "Google session expired (7-day Testing limit) · Reconnect to sync"
              : "Google Sheets not connected yet"}
        </span>

        <div className="finance-actions-group">
          <Button
            variant="secondary"
            onClick={() => {
              setSheetInput(data?.spreadsheetId ?? "");
              setSettingsOpen(true);
            }}
          >
            <Settings2 size={16} aria-hidden="true" />
            Sheet source
          </Button>

          {analytics && (
            <Button
              variant="secondary"
              onClick={() => void handleRefreshMarket()}
              disabled={refreshingMarket}
            >
              <TrendingUp size={16} aria-hidden="true" />
              {refreshingMarket ? "Updating quotes…" : "Refresh markets"}
            </Button>
          )}

          {!google?.connected ? (
            <Button
              variant="secondary"
              onClick={() => {
                window.location.assign("/api/v1/google/connect?features=sheets&returnTo=/finance");
              }}
            >
              <Link2 size={16} aria-hidden="true" />
              {google?.status === "needs_reconnect" ? "Reconnect Google" : "Connect Google"}
            </Button>
          ) : (
            <Button onClick={() => void handleSyncNow()} disabled={syncing}>
              <RefreshCw size={16} aria-hidden="true" />
              {syncing ? "Syncing…" : "Sync now"}
            </Button>
          )}
        </div>
      </div>

      {(actionError || data?.syncError) && (
        <div role="alert" className="notice">
          {actionError || data?.syncError}
        </div>
      )}

      {!analytics ? (
        <Panel tone="neutral">
          <h2>Ready to sync your 5 core ledgers</h2>
          <p className="field-hint">
            1. Connect your Google account with read-only Sheets access.
            <br />
            2. Click <strong>Sync now</strong> to pull <em>All Records</em>, <em>Fiat Holding</em>,{" "}
            <em>Fixed Income (Money Market)</em>, <em>Equities</em>, and <em>Crypto Assets</em>.
          </p>
        </Panel>
      ) : (
        <>
          {!hideTabs && (
            <div className="finance-module-nav">
              <div className="finance-drill-tabs" role="tablist" aria-label="Finance modules">
                {(
                  [
                    ["overview", "1. Executive Overview (IFRS)"],
                    ["portfolio", "2. Portfolio & Live Markets"],
                    ["cashflow", "3. Cashflow & Debt FP&A"],
                    ["explorer", "4. Multi-Ledger Explorer"],
                  ] as const
                ).map(([tabKey, tabLabel]) => (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tabKey}
                    className={`finance-tab-btn ${activeTab === tabKey ? "is-active" : ""}`}
                    onClick={() => setActiveTab(tabKey)}
                  >
                    {tabLabel}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab !== "explorer" && (
            <div className="finance-slicer-bar" aria-label="Global period & wallet slicers">
              <div className="finance-slicer-fields">
                <div className="finance-slicer-select">
                  <label htmlFor="fin-year">Year</label>
                  <select
                    id="fin-year"
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                  >
                    <option value="all">All years</option>
                    {analytics.filterOptions.years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="finance-slicer-select">
                  <label htmlFor="fin-month">Month</label>
                  <select
                    id="fin-month"
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                  >
                    <option value="all">All months</option>
                    {analytics.filterOptions.months.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="finance-slicer-select">
                  <label htmlFor="fin-wallet">Wallet</label>
                  <select
                    id="fin-wallet"
                    value={walletFilter}
                    onChange={(e) => setWalletFilter(e.target.value)}
                  >
                    <option value="all">All wallets</option>
                    {analytics.filterOptions.wallets.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="finance-actions-group">
                <span className="finance-sync-meta">
                  Slice: {analytics.summary.filteredCount} / {analytics.summary.recordCount} records
                </span>
                {(yearFilter !== "all" || monthFilter !== "all" || walletFilter !== "all") && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setYearFilter("all");
                      setMonthFilter("all");
                      setWalletFilter("all");
                    }}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Reset slicers
                  </Button>
                )}
              </div>
            </div>
          )}

          {activeTab === "overview" && (
            <div className="finance-bento-grid finance-bento-grid--overview">
              {/* Row 1: 5 + 4 + 3 Asymmetric Executive Strip */}
              <Panel
                tone="neutral"
                className="bento-span-5 finance-kpi-tile finance-kpi-tile--lime"
              >
                <span>Total Net Worth (IFRS Equity)</span>
                <strong>{formatIdrFull(analytics.ifrs.equityNetWorth)}</strong>
                <div className="finance-kpi-subgrid">
                  <span>Assets: {formatIdrCompact(analytics.ifrs.totalAssets)}</span>
                  <span>Liabilities: {formatIdrCompact(analytics.ifrs.totalLiabilities)}</span>
                  <span>Runway: {analytics.summary.cashRunwayDays} days</span>
                </div>
              </Panel>

              <Panel tone="ink" className="bento-span-4 finance-kpi-tile">
                <span>Liquid Operational Cash</span>
                <strong>{formatIdrFull(analytics.summary.netOperationalCash)}</strong>
                <div className="finance-kpi-subgrid">
                  <span>E-money: {formatIdrCompact(analytics.summary.eMoneyTotal)}</span>
                  <span>Receivables: {formatIdrCompact(analytics.summary.receivableTotal)}</span>
                </div>
              </Panel>

              <Panel tone="neutral" className="bento-span-3 finance-kpi-tile">
                <span>Investment Market Value</span>
                <strong>{formatIdrFull(analytics.portfolio.totalMarketValue)}</strong>
                <div className="finance-kpi-subgrid">
                  <span>Cost: {formatIdrCompact(analytics.portfolio.totalCostBasis)}</span>
                  <span
                    className={
                      analytics.portfolio.unrealizedPnlIdr >= 0
                        ? "finance-flow-pos"
                        : "finance-flow-neg"
                    }
                  >
                    Unrealized: {analytics.portfolio.unrealizedPnlPct}%
                  </span>
                </div>
              </Panel>

              {/* Row 2: 7 + 5 Executive Narrative & Balance Sheet + Cash Flow Statement */}
              <Panel
                tone="neutral"
                title="Statement of Financial Position & Cash Flow (IFRS)"
                subtitle="Structured balance sheet assets/liabilities and cash flow classification."
                className="bento-span-7"
              >
                <div className="finance-statement-rows">
                  <div className="finance-statement-row">
                    <span>Cash &amp; Cash Equivalents (Operational + E-money)</span>
                    <strong>{formatIdrFull(analytics.ifrs.cashAndEquivalents)}</strong>
                  </div>
                  <div className="finance-statement-row">
                    <span>Investment Assets (Money Market, Equities, Crypto, Fiat)</span>
                    <strong>{formatIdrFull(analytics.ifrs.investmentAssets)}</strong>
                  </div>
                  <div className="finance-statement-row">
                    <span>Accounts Receivable (Lend / Owed to You)</span>
                    <strong>{formatIdrFull(analytics.ifrs.receivablesAsset)}</strong>
                  </div>
                  <div className="finance-statement-row">
                    <span>Total Liabilities (Payables / Borrowed)</span>
                    <strong className="finance-flow-neg">
                      {formatIdrFull(-analytics.ifrs.totalLiabilities)}
                    </strong>
                  </div>
                  <div className="finance-statement-row is-total">
                    <span>Net Equity (Assets − Liabilities)</span>
                    <strong>{formatIdrFull(analytics.ifrs.equityNetWorth)}</strong>
                  </div>
                </div>
              </Panel>

              <Panel
                title="Cash flow by activity"
                subtitle="Operating, investing and financing across the synced ledger"
                className="bento-span-5 finance-chart-panel"
              >
                <ReportBars
                  label="Cash flow by activity"
                  format={formatIdrFull}
                  rows={[
                    { label: "Operating", value: analytics.ifrs.cashOperatingFlow },
                    { label: "Investing", value: analytics.ifrs.investingFlow },
                    { label: "Financing", value: analytics.ifrs.financingFlow },
                  ]}
                />
              </Panel>

              <Panel
                tone="neutral"
                title="Monthly Inflow vs Outflow"
                subtitle="Operating cash flow rhythm and monthly net savings."
                className="bento-span-8"
              >
                <CashflowTrendChart points={analytics.monthlyTrend} />
              </Panel>

              <Panel
                tone="neutral"
                title="Economic Allocation"
                subtitle="4-Quadrant spending vs capital split."
                className="bento-span-4"
              >
                <DonutChart
                  slices={economicSlices}
                  centerLabel="Allocated"
                  centerValue={formatIdrCompact(allocTotal)}
                />
              </Panel>
              <Panel
                tone="neutral"
                title="Wallets & Savings Balances"
                subtitle="Separated by liquidity. Click any wallet to filter."
                className="bento-span-12"
              >
                <div className="finance-wallet-groups">
                  {[
                    {
                      key: "liquid",
                      label: "Liquid · Cash & E-money",
                      accent: "aqua",
                      items: analytics.wallets.filter(
                        (w) => w.kind === "operational" || w.kind === "emoney",
                      ),
                    },
                    {
                      key: "static",
                      label: "Static · Savings & Assets",
                      accent: "lime",
                      items: analytics.wallets.filter((w) => w.kind === "savings"),
                    },
                    {
                      key: "debt",
                      label: "Liabilities & Receivables",
                      accent: "pink",
                      items: analytics.wallets.filter((w) => w.kind === "debt"),
                    },
                  ]
                    .filter((group) => group.items.length > 0)
                    .map((group) => {
                      const subtotal = group.items.reduce((sum, w) => sum + w.balance, 0);
                      return (
                        <div
                          key={group.key}
                          className="finance-wallet-group"
                          data-accent={group.accent}
                        >
                          <div className="finance-wallet-group-head">
                            <span>{group.label}</span>
                            <strong>{formatIdrFull(subtotal)}</strong>
                          </div>
                          <div className="finance-wallet-list">
                            {group.items.map((w) => (
                              <button
                                key={w.name}
                                type="button"
                                className={`finance-wallet-row ${walletFilter === w.name ? "is-active" : ""}`}
                                onClick={() =>
                                  setWalletFilter((curr) => (curr === w.name ? "all" : w.name))
                                }
                              >
                                <div className="finance-wallet-name">
                                  <span>{w.name}</span>
                                  <small>{w.txCount} tx</small>
                                </div>
                                <span className="finance-wallet-bal">
                                  {formatIdrFull(w.balance)}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </Panel>
            </div>
          )}

          {activeTab === "portfolio" && (
            <div className="finance-bento-grid finance-bento-grid--portfolio">
              {/* Row 1: 4 + 4 + 4 Institutional Trader Strip */}
              <Panel tone="ink" className="bento-span-4 finance-kpi-tile">
                <span>Total Portfolio Market Value</span>
                <strong>{formatIdrFull(analytics.portfolio.totalMarketValue)}</strong>
                <div className="finance-kpi-subgrid">
                  <span>Invested Basis: {formatIdrFull(analytics.portfolio.totalCostBasis)}</span>
                </div>
              </Panel>

              <Panel tone="neutral" className="bento-span-4 finance-kpi-tile">
                <span>Unrealized Return (Open Positions)</span>
                <strong
                  className={
                    analytics.portfolio.unrealizedPnlIdr >= 0
                      ? "finance-flow-pos"
                      : "finance-flow-neg"
                  }
                >
                  {formatIdrFull(analytics.portfolio.unrealizedPnlIdr)} (
                  {analytics.portfolio.unrealizedPnlPct >= 0 ? "+" : ""}
                  {analytics.portfolio.unrealizedPnlPct}%)
                </strong>
                <div className="finance-kpi-subgrid">
                  <span>Method: Weighted Average Cost (WAC)</span>
                </div>
              </Panel>

              <Panel tone="neutral" className="bento-span-4 finance-kpi-tile">
                <span>Realized P&amp;L (Closed Trades &amp; Dividends)</span>
                <strong
                  className={
                    analytics.portfolio.realizedPnlIdr >= 0
                      ? "finance-flow-pos"
                      : "finance-flow-neg"
                  }
                >
                  {formatIdrFull(analytics.portfolio.realizedPnlIdr)}
                </strong>
                <div className="finance-kpi-subgrid">
                  <span>Separated per IFRS reporting standard</span>
                </div>
              </Panel>

              {/* Row 2: 5 + 7 Nested Allocation Pie + Crypto Spot Breakdown (Ajaib Spot clarity) */}
              <Panel
                tone="ink"
                title="Multi-Level Asset Allocation"
                subtitle="View overall split (Money Market, Equities, Crypto, Cash) or drill down into coins & funds."
                className="bento-span-5"
              >
                <div className="finance-drill-tabs" style={{ marginBottom: 14 }}>
                  {(
                    [
                      ["all", "All Asset Classes"],
                      ["money_market", "Money Market"],
                      ["stocks", "Equities"],
                      ["crypto", "Crypto"],
                      ["fiat_cash", "Cash Reserve"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`finance-tab-btn ${portfolioDrill === key ? "is-active" : ""}`}
                      onClick={() => setPortfolioDrill(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <DonutChart
                  slices={portfolioSlices}
                  centerLabel={
                    portfolioDrill === "all" ? "Total Mix" : portfolioDrill.replaceAll("_", " ")
                  }
                  centerValue={formatIdrCompact(portfolioCenterTotal)}
                  activeKey={portfolioDrill}
                  onSliceClick={(k) => {
                    if (
                      k === "money_market" ||
                      k === "stocks" ||
                      k === "crypto" ||
                      k === "fiat_cash"
                    ) {
                      setPortfolioDrill(k);
                    }
                  }}
                />
              </Panel>

              <Panel
                tone="neutral"
                title="Crypto Spot Positions (Live CoinGecko IDR)"
                subtitle="Open coin balances after closed-trade cost reset, showing live value & unrealized P&L."
                className="bento-span-7"
              >
                <div className="finance-positions-list">
                  {cryptoPositions.length ? (
                    cryptoPositions.map((h) => (
                      <div key={h.symbol} className="finance-position-row">
                        <div className="finance-position-left">
                          <strong>
                            {h.symbol} · {h.sharePct}% of portfolio
                          </strong>
                          <small>
                            {new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(
                              h.units,
                            )}{" "}
                            {h.symbol} · Live {formatIdrFull(h.livePriceIdr)}
                            {h.change24hPct !== null
                              ? ` (${h.change24hPct >= 0 ? "+" : ""}${h.change24hPct}% 24h)`
                              : ""}
                          </small>
                        </div>
                        <div className="finance-position-right">
                          <strong>{formatIdrFull(h.marketValueIdr)}</strong>
                          <small
                            className={
                              h.unrealizedPnlIdr >= 0 ? "finance-flow-pos" : "finance-flow-neg"
                            }
                          >
                            {formatIdrFull(h.unrealizedPnlIdr)} (
                            {h.unrealizedPnlPct >= 0 ? "+" : ""}
                            {h.unrealizedPnlPct}%)
                          </small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="field-hint">No open crypto spot positions.</p>
                  )}
                </div>
              </Panel>

              {/* Row 3: 6 + 6 Money Market (Unit-based) & Equities (IDX Stocks) */}
              <Panel
                tone="neutral"
                title="Money Market Funds (Unit & NAV Valuation)"
                subtitle="Anchored directly to your net held units multiplied by latest ledger NAV."
                className="bento-span-6"
              >
                <div className="finance-positions-list">
                  {mmPositions.length ? (
                    mmPositions.map((h) => (
                      <div key={h.symbol} className="finance-position-row">
                        <div className="finance-position-left">
                          <strong>{h.displayName}</strong>
                          <small>
                            {new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(
                              h.units,
                            )}{" "}
                            units · Latest NAV {formatIdrFull(h.livePriceIdr)} · {h.venue}
                          </small>
                        </div>
                        <div className="finance-position-right">
                          <strong>{formatIdrFull(h.marketValueIdr)}</strong>
                          <small>Cost {formatIdrFull(h.costBasisIdr)}</small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="field-hint">No active money market holdings.</p>
                  )}
                </div>
              </Panel>

              <Panel
                tone="neutral"
                title="Equities (IDX) & Idle Broker Cash"
                subtitle="Indonesian stocks priced via Yahoo IDX (.JK) plus clearing cash in RDN / Global."
                className="bento-span-6"
              >
                <div className="finance-positions-list">
                  {stockPositions.map((h) => (
                    <div key={h.symbol} className="finance-position-row">
                      <div className="finance-position-left">
                        <strong>{h.displayName}</strong>
                        <small>
                          {h.units} shares · Live {formatIdrFull(h.livePriceIdr)}
                        </small>
                      </div>
                      <div className="finance-position-right">
                        <strong>{formatIdrFull(h.marketValueIdr)}</strong>
                        <small
                          className={
                            h.unrealizedPnlIdr >= 0 ? "finance-flow-pos" : "finance-flow-neg"
                          }
                        >
                          {formatIdrFull(h.unrealizedPnlIdr)} ({h.unrealizedPnlPct}%)
                        </small>
                      </div>
                    </div>
                  ))}
                  {fiatPositions.map((h) => (
                    <div key={h.symbol} className="finance-position-row">
                      <div className="finance-position-left">
                        <strong>{h.displayName}</strong>
                        <small>Broker / Exchange Idle Cash</small>
                      </div>
                      <div className="finance-position-right">
                        <strong>{formatIdrFull(h.marketValueIdr)}</strong>
                        <small className="finance-source-pill">Cash Reserve</small>
                      </div>
                    </div>
                  ))}
                  {stockPositions.length === 0 && fiatPositions.length === 0 && (
                    <p className="field-hint">No open equity positions or idle broker cash.</p>
                  )}
                </div>
              </Panel>
            </div>
          )}

          {activeTab === "cashflow" && (
            <div className="finance-bento-grid finance-bento-grid--cashflow">
              <Panel
                title="Monthly cash flow"
                subtitle="Inflow, outflow and net for the last six recorded months"
                className="bento-span-8 finance-chart-panel"
              >
                <CashflowTrendChart points={analytics.monthlyTrend} />
                {analytics.monthlyTrend.length > 0 && (
                  <details className="finance-monthly-values">
                    <summary>Exact monthly values</summary>
                    <DataTable
                      ariaLabel="Monthly cash flow values"
                      rows={analytics.monthlyTrend}
                      getRowKey={(point) => point.key}
                      columns={[
                        {
                          key: "month",
                          label: "Month",
                          priority: 1,
                          filterable: false,
                          render: (point) => point.label,
                        },
                        {
                          key: "inflow",
                          label: "Inflow",
                          priority: 2,
                          filterable: false,
                          render: (point) => formatIdrFull(point.inflow),
                        },
                        {
                          key: "outflow",
                          label: "Outflow",
                          priority: 2,
                          filterable: false,
                          render: (point) => formatIdrFull(point.outflow),
                        },
                        {
                          key: "net",
                          label: "Net",
                          priority: 1,
                          filterable: false,
                          render: (point) => formatIdrFull(point.net),
                        },
                      ]}
                    />
                  </details>
                )}
              </Panel>
              <Panel
                title="Period totals"
                subtitle="Net savings & inflow ratio"
                className="bento-span-4 finance-chart-panel"
              >
                <div className="finance-period-head">
                  <div>
                    <strong className="finance-report-primary">
                      {formatIdrFull(analytics.summary.netSavings)}
                    </strong>
                    <small>
                      Net savings ·{" "}
                      {analytics.summary.totalInflow > 0
                        ? `${Math.round((analytics.summary.netSavings / analytics.summary.totalInflow) * 100)}% saved`
                        : "0% saved"}
                    </small>
                  </div>
                </div>
                <DonutChart
                  slices={(() => {
                    const saved = Math.max(0, analytics.summary.netSavings);
                    const spent = Math.abs(analytics.summary.totalOutflow);
                    const denom = saved + spent || 1;
                    return [
                      {
                        key: "saved",
                        label: "Saved",
                        value: saved,
                        pct: (saved / denom) * 100,
                        color: "var(--lime)",
                      },
                      {
                        key: "spent",
                        label: "Spent",
                        value: spent,
                        pct: (spent / denom) * 100,
                        color: "var(--pink)",
                      },
                    ];
                  })()}
                  centerLabel="Savings rate"
                  centerValue={
                    analytics.summary.totalInflow > 0
                      ? `${Math.round((analytics.summary.netSavings / analytics.summary.totalInflow) * 100)}%`
                      : "0%"
                  }
                />
                <ReportBars
                  label="Cash flow totals"
                  format={formatIdrFull}
                  rows={[
                    { label: "Inflow", value: analytics.summary.totalInflow },
                    { label: "Outflow", value: -Math.abs(analytics.summary.totalOutflow) },
                  ]}
                />
              </Panel>

              <Panel
                tone="neutral"
                title="Top Spending Categories"
                subtitle="Proportional share for the selected timeframe & wallet."
                className="bento-span-6"
              >
                {analytics.topCategories.length ? (
                  (() => {
                    const topSix = analytics.topCategories.slice(0, 6);
                    const total = topSix.reduce((sum, c) => sum + c.amount, 0) || 1;
                    const palette = [
                      "var(--aqua)",
                      "var(--lime)",
                      "var(--violet)",
                      "var(--orange)",
                      "var(--blue)",
                      "var(--pink)",
                    ];
                    return (
                      <div className="finance-share-viz">
                        <div
                          className="finance-share-strip"
                          role="img"
                          aria-label="Spending share strip"
                        >
                          {topSix.map((cat, idx) => (
                            <span
                              key={cat.name}
                              style={{
                                width: `${Math.max((cat.amount / total) * 100, 2)}%`,
                                background: palette[idx % palette.length],
                              }}
                              title={`${cat.name}: ${formatIdrFull(cat.amount)}`}
                            />
                          ))}
                        </div>
                        <ul className="finance-share-list">
                          {topSix.map((cat, idx) => {
                            const pct = Math.round((cat.amount / total) * 100);
                            return (
                              <li key={cat.name}>
                                <span className="finance-share-label">
                                  <i style={{ background: palette[idx % palette.length] }} />
                                  {cat.name}
                                </span>
                                <span className="finance-share-meta">
                                  <small>{pct}%</small>
                                  <strong>{formatIdrFull(cat.amount)}</strong>
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })()
                ) : (
                  <p className="field-hint">No spending categories in selected slice.</p>
                )}
              </Panel>

              <Panel
                tone="neutral"
                title="Top Merchants & Counterparties"
                subtitle="Diverging net inflow (+) vs outflow (−)."
                className="bento-span-6"
              >
                {analytics.topCounterparties.length ? (
                  <ReportBars
                    label="Net cash flow by counterparty"
                    previewLimit={6}
                    format={formatIdrFull}
                    rows={analytics.topCounterparties.map(({ name, inflow, outflow }) => ({
                      label: name,
                      value: inflow - outflow,
                    }))}
                  />
                ) : (
                  <p className="field-hint">No counterparty flows in selected slice.</p>
                )}
              </Panel>

              <Panel
                tone="ink"
                title="Receivables & Payables by Counterparty"
                subtitle="Open lend/borrow balances tracked across all dates."
                className="bento-span-12 finance-debt-summary"
              >
                {analytics.ifrs.debtCounterparties.length ? (
                  <div className="finance-debt-tiles">
                    {analytics.ifrs.debtCounterparties
                      .slice(0, 12)
                      .map(({ counterparty, netBalance }) => {
                        const isReceivable = netBalance >= 0;
                        return (
                          <div
                            key={counterparty}
                            className="finance-debt-tile"
                            data-direction={isReceivable ? "in" : "out"}
                          >
                            <div className="finance-debt-tile-head">
                              <span>{counterparty}</span>
                              <small>{isReceivable ? "Owed to you" : "You owe"}</small>
                            </div>
                            <strong>{formatIdrFull(netBalance)}</strong>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <p className="field-hint">No open counterparty balances.</p>
                )}
              </Panel>
            </div>
          )}

          {activeTab === "explorer" && (
            <div className="finance-bento-grid finance-bento-grid--explorer">
              <div className="bento-span-12">
                <FinanceLedgerTable />
              </div>
            </div>
          )}
        </>
      )}

      <Dialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Spreadsheet & Google connection"
      >
        <form onSubmit={(e) => void handleSaveSheet(e)} className="finance-form">
          <Field label="Google Sheets URL or Spreadsheet ID" htmlFor="finance-sheet-id">
            <Input
              id="finance-sheet-id"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              required
            />
          </Field>

          <p className="field-hint">
            <FileSpreadsheet size={14} aria-hidden="true" /> Current sheet:{" "}
            <strong>{data?.spreadsheetTitle || data?.spreadsheetId}</strong>
          </p>

          <div className="dialog-actions">
            {google?.connected && (
              <Button
                variant="ghost"
                onClick={() => {
                  void handleDisconnectGoogle();
                  setSettingsOpen(false);
                }}
              >
                <Unlink size={15} aria-hidden="true" />
                Disconnect Google
              </Button>
            )}
            <Button variant="secondary" onClick={() => setSettingsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingSheet}>
              {savingSheet ? "Saving…" : "Save spreadsheet"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
