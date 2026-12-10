import {
  stripLeadingEmoji,
  type FinanceRecord,
  type FinanceWorkbookSnapshot,
} from "./parser";

export interface LiveQuote {
  symbol: string;
  priceIdr: number;
  change24h: number | null;
  source: "coingecko" | "yahoo" | "ledger_nav" | "cost_basis";
}

export type LivePriceMap = Record<string, LiveQuote>;

export interface DashboardSliceFilters {
  month: string;
  year: string;
  wallet: string;
}

export type AssetClassKey = "money_market" | "stocks" | "crypto" | "fiat_cash";

export interface AssetHoldingItem {
  assetClass: AssetClassKey;
  assetClassLabel: string;
  symbol: string;
  displayName: string;
  venue: string;
  units: number;
  costBasisIdr: number;
  avgEntryIdr: number;
  livePriceIdr: number;
  marketValueIdr: number;
  unrealizedPnlIdr: number;
  unrealizedPnlPct: number;
  realizedPnlIdr: number;
  change24hPct: number | null;
  priceSource: LiveQuote["source"];
  sharePct: number;
}

export interface WalletBalanceItem {
  name: string;
  shortName: string;
  balance: number;
  kind: "operational" | "savings" | "emoney" | "debt";
  txCount: number;
}

export interface MonthlyCashflowPoint {
  key: string;
  label: string;
  inflow: number;
  outflow: number;
  net: number;
}

export interface CounterpartyDebtItem {
  counterparty: string;
  netBalance: number; // positive = receivable owed to user, negative = payable owed by user
  txCount: number;
}

export interface FinanceAnalyticsResult {
  summary: {
    netOperationalCash: number;
    assetVaultTotal: number;
    eMoneyTotal: number;
    receivableTotal: number;
    payableTotal: number;
    totalNetWorth: number;
    totalInflow: number;
    totalOutflow: number;
    netSavings: number;
    burnRatePercent: number;
    savingsRatePercent: number;
    avgMonthlyBurn: number;
    cashRunwayDays: number;
    recordCount: number;
    filteredCount: number;
  };
  ifrs: {
    totalAssets: number;
    totalLiabilities: number;
    equityNetWorth: number;
    cashAndEquivalents: number;
    investmentAssets: number;
    receivablesAsset: number;
    cashOperatingFlow: number;
    investingFlow: number;
    financingFlow: number;
    debtCounterparties: CounterpartyDebtItem[];
  };
  narratives: string[];
  allocations: {
    inelastic: number;
    elastic: number;
    capital: number;
    goal: number;
  };
  wallets: WalletBalanceItem[];
  monthlyTrend: MonthlyCashflowPoint[];
  topCategories: { name: string; amount: number }[];
  topCounterparties: { name: string; inflow: number; outflow: number }[];
  portfolio: {
    totalMarketValue: number;
    totalCostBasis: number;
    unrealizedPnlIdr: number;
    unrealizedPnlPct: number;
    realizedPnlIdr: number;
    breakdownByClass: {
      key: AssetClassKey;
      label: string;
      value: number;
      pct: number;
      color: string;
    }[];
    holdings: AssetHoldingItem[];
  };
  filterOptions: {
    months: string[];
    years: string[];
    wallets: string[];
  };
}

const MONTH_ORDER: Record<string, number> = {
  januari: 1,
  january: 1,
  jan: 1,
  februari: 2,
  february: 2,
  feb: 2,
  maret: 3,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mei: 5,
  may: 5,
  juni: 6,
  june: 6,
  jun: 6,
  juli: 7,
  july: 7,
  jul: 7,
  agustus: 8,
  august: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  oktober: 10,
  october: 10,
  oktb: 10,
  oct: 10,
  november: 11,
  novm: 11,
  nov: 11,
  desember: 12,
  december: 12,
  des: 12,
  dec: 12,
};

function classifyWallet(name: string): WalletBalanceItem["kind"] {
  const lower = name.toLowerCase();
  if (lower.includes("asset vault") || lower.includes("savings") || lower.includes("tabungan")) {
    return "savings";
  }
  if (lower.includes("e-money") || lower.includes("emoney")) return "emoney";
  if (lower.includes("receivable") || lower.includes("payable")) return "debt";
  return "operational";
}

function normalizeSymbol(raw: string): string {
  return stripLeadingEmoji(raw).toUpperCase().trim();
}

export function extractAssetTickers(snapshot: FinanceWorkbookSnapshot): {
  equities: string[];
  crypto: string[];
} {
  const equitySet = new Set<string>();
  const cryptoSet = new Set<string>();
  for (const row of snapshot.equities) {
    const sym = normalizeSymbol(row.ticker);
    if (sym) equitySet.add(sym);
  }
  for (const row of snapshot.crypto) {
    const sym = normalizeSymbol(row.ticker);
    if (sym) cryptoSet.add(sym);
  }
  return {
    equities: [...equitySet],
    crypto: [...cryptoSet],
  };
}

export function buildFinanceAnalytics(
  snapshot: FinanceWorkbookSnapshot,
  filters: DashboardSliceFilters,
  prices: LivePriceMap = {},
): FinanceAnalyticsResult {
  const monthsSet = new Set<string>();
  const yearsSet = new Set<string>();
  const walletsMap = new Map<string, { balance: number; txCount: number }>();
  const counterpartyDebtMap = new Map<string, { net: number; txCount: number }>();

  for (const r of snapshot.allRecords) {
    if (r.month) monthsSet.add(r.month);
    if (r.year) yearsSet.add(r.year);
    if (r.wallet) {
      const curr = walletsMap.get(r.wallet) ?? { balance: 0, txCount: 0 };
      curr.balance += r.flow;
      curr.txCount += 1;
      walletsMap.set(r.wallet, curr);
    }

    // Track Receivable / Payable counterparties from Debt entries
    const wLower = r.wallet.toLowerCase();
    const cp = r.counterparty.trim();
    if (cp && (wLower.includes("receivable") || wLower.includes("payable"))) {
      const curr = counterpartyDebtMap.get(cp) ?? { net: 0, txCount: 0 };
      curr.net += r.flow;
      curr.txCount += 1;
      counterpartyDebtMap.set(cp, curr);
    }
  }

  const wallets: WalletBalanceItem[] = [...walletsMap.entries()]
    .map(([name, meta]) => ({
      name,
      shortName: stripLeadingEmoji(name),
      balance: meta.balance,
      kind: classifyWallet(name),
      txCount: meta.txCount,
    }))
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));

  let netOperationalCash = 0;
  let assetVaultTotal = 0;
  let eMoneyTotal = 0;
  let receivableTotal = 0;
  let payableTotal = 0;

  for (const w of wallets) {
    const lower = w.name.toLowerCase();
    if (w.kind === "operational") netOperationalCash += w.balance;
    else if (w.kind === "savings") assetVaultTotal += w.balance;
    else if (w.kind === "emoney") eMoneyTotal += w.balance;
    else if (lower.includes("receivable")) receivableTotal += w.balance;
    else if (lower.includes("payable")) payableTotal += w.balance;
  }

  const debtCounterparties: CounterpartyDebtItem[] = [...counterpartyDebtMap.entries()]
    .map(([counterparty, info]) => ({ counterparty, netBalance: info.net, txCount: info.txCount }))
    .filter((d) => Math.abs(d.netBalance) >= 1)
    .sort((a, b) => Math.abs(b.netBalance) - Math.abs(a.netBalance));

  // Sliced Cashflow & Allocations
  const sliced = snapshot.allRecords.filter((r) => {
    if (filters.month !== "all" && r.month.toLowerCase() !== filters.month.toLowerCase()) {
      return false;
    }
    if (filters.year !== "all" && r.year !== filters.year) {
      return false;
    }
    if (filters.wallet !== "all" && r.wallet !== filters.wallet) {
      return false;
    }
    return true;
  });

  let totalInflow = 0;
  let totalOutflow = 0;
  let investingFlow = 0;
  let financingFlow = 0;
  let inelastic = 0;
  let elastic = 0;
  let capital = 0;
  let goal = 0;

  const monthlyMap = new Map<string, MonthlyCashflowPoint>();
  const categoryMap = new Map<string, number>();
  const cpFlowMap = new Map<string, { inflow: number; outflow: number }>();

  for (const r of sliced) {
    const lowerType = r.type.toLowerCase();
    const lowerLabel = r.label.toLowerCase();
    const absVal = Math.abs(r.flow || r.amount);

    const monthKey = `${r.year || "2026"}-${String(MONTH_ORDER[r.month.toLowerCase()] ?? 99).padStart(2, "0")}`;
    const monthLabel = `${r.month.slice(0, 3)} ${r.year}`.trim() || "Unknown";
    const mPoint = monthlyMap.get(monthKey) ?? {
      key: monthKey,
      label: monthLabel,
      inflow: 0,
      outflow: 0,
      net: 0,
    };

    const cpName = r.counterparty.trim();
    if (lowerType.includes("income") && !lowerLabel.includes("balancing")) {
      totalInflow += absVal;
      mPoint.inflow += absVal;
      if (cpName) {
        const entry = cpFlowMap.get(cpName) ?? { inflow: 0, outflow: 0 };
        entry.inflow += absVal;
        cpFlowMap.set(cpName, entry);
      }
    } else if (lowerType.includes("spending")) {
      totalOutflow += absVal;
      mPoint.outflow += absVal;
      const catName = stripLeadingEmoji(r.category) || "Uncategorized";
      categoryMap.set(catName, (categoryMap.get(catName) ?? 0) + absVal);
      if (cpName) {
        const entry = cpFlowMap.get(cpName) ?? { inflow: 0, outflow: 0 };
        entry.outflow += absVal;
        cpFlowMap.set(cpName, entry);
      }
    } else if (lowerType.includes("transfer out") && lowerLabel.includes("capital")) {
      investingFlow -= absVal;
    } else if (lowerType.includes("transfer in") && lowerLabel.includes("capital")) {
      investingFlow += absVal;
    } else if (lowerType.includes("lend") || lowerType.includes("collect debt") || lowerType.includes("borrow") || lowerType.includes("pay debt")) {
      financingFlow += r.flow;
    }

    mPoint.net = mPoint.inflow - mPoint.outflow;
    monthlyMap.set(monthKey, mPoint);

    if (lowerLabel.includes("inelastic")) inelastic += absVal;
    else if (lowerLabel.includes("elastic")) elastic += absVal;
    else if (lowerLabel.includes("capital") && lowerType.includes("transfer out")) {
      capital += absVal;
    } else if (lowerLabel.includes("goal")) goal += absVal;
  }

  const monthlyTrend = [...monthlyMap.values()].sort((a, b) => a.key.localeCompare(b.key));
  const topCategories = [...categoryMap.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);
  const topCounterparties = [...cpFlowMap.entries()]
    .map(([name, val]) => ({ name, inflow: val.inflow, outflow: val.outflow }))
    .sort((a, b) => b.outflow + b.inflow - (a.outflow + a.inflow))
    .slice(0, 8);

  const monthCount = Math.max(1, monthlyTrend.length);
  const avgMonthlyBurn = totalOutflow / monthCount;
  const dailyBurn = avgMonthlyBurn / 30;
  const cashRunwayDays = dailyBurn > 0 ? Math.round(Math.max(0, netOperationalCash) / dailyBurn) : 0;
  const burnRatePercent =
    totalInflow > 0 ? Math.round((totalOutflow / totalInflow) * 1000) / 10 : 0;
  const savingsRatePercent =
    totalInflow > 0
      ? Math.round(((totalInflow - totalOutflow) / totalInflow) * 1000) / 10
      : 0;

  // Investment Holdings using Weighted Average Cost (WAC - IFRS/GAAP standard)
  const holdings: AssetHoldingItem[] = [];
  let totalRealizedPnl = 0;

  // 1. Idle Fiat Venues
  const fiatByVenue = new Map<string, number>();
  for (const r of snapshot.fiatHolding) {
    const venue = stripLeadingEmoji(r.venue) || "Fiat Venue";
    fiatByVenue.set(venue, (fiatByVenue.get(venue) ?? 0) + r.netSettlement);
  }
  for (const [venue, balance] of fiatByVenue.entries()) {
    if (Math.abs(balance) < 1) continue;
    holdings.push({
      assetClass: "fiat_cash",
      assetClassLabel: "Cash Reserve",
      symbol: venue.toUpperCase().replace(/\s+/g, "_"),
      displayName: venue,
      venue,
      units: balance,
      costBasisIdr: balance,
      avgEntryIdr: 1,
      livePriceIdr: 1,
      marketValueIdr: balance,
      unrealizedPnlIdr: 0,
      unrealizedPnlPct: 0,
      realizedPnlIdr: 0,
      change24hPct: null,
      priceSource: "cost_basis",
      sharePct: 0,
    });
  }

  // 2. Money Market / Fixed Income (WAC on Units & Capital Placed)
  const mmMap = new Map<
    string,
    { units: number; costBasis: number; realizedPnl: number; lastNav: number; venue: string }
  >();
  for (const r of snapshot.fixedIncome) {
    const symbol = normalizeSymbol(r.productName);
    if (!symbol) continue;
    const curr = mmMap.get(symbol) ?? {
      units: 0,
      costBasis: 0,
      realizedPnl: 0,
      lastNav: r.navPrice,
      venue: stripLeadingEmoji(r.platform),
    };
    const isRedeem = r.action.toLowerCase().includes("redeem") || r.netUnits < 0;
    if (isRedeem) {
      const unitsSold = Math.min(curr.units, Math.abs(r.netUnits));
      const releasedCost = curr.units > 0 ? (curr.costBasis / curr.units) * unitsSold : 0;
      const proceeds = Math.abs(r.netCapitalPlaced);
      curr.realizedPnl += proceeds - releasedCost;
      curr.costBasis = Math.max(0, curr.costBasis - releasedCost);
      curr.units = Math.max(0, curr.units - unitsSold);
      if (curr.units <= 1e-6) {
        curr.units = 0;
        curr.costBasis = 0;
      }
    } else {
      curr.units += Math.abs(r.netUnits);
      curr.costBasis += Math.abs(r.netCapitalPlaced);
    }
    if (r.navPrice > 0) curr.lastNav = r.navPrice;
    mmMap.set(symbol, curr);
  }
  for (const [symbol, item] of mmMap.entries()) {
    totalRealizedPnl += item.realizedPnl;
    if (item.units <= 0.0001) continue;
    const avgEntry = item.units > 0 ? item.costBasis / item.units : item.lastNav;
    const latestNav = item.lastNav > 0 ? item.lastNav : avgEntry;
    const marketValue = item.units * latestNav;
    const pnl = marketValue - item.costBasis;
    holdings.push({
      assetClass: "money_market",
      assetClassLabel: "Money Market",
      symbol,
      displayName: symbol.replaceAll("_", " "),
      venue: item.venue || "Mutual Fund",
      units: item.units,
      costBasisIdr: item.costBasis,
      avgEntryIdr: avgEntry,
      livePriceIdr: latestNav,
      marketValueIdr: marketValue,
      unrealizedPnlIdr: pnl,
      unrealizedPnlPct: item.costBasis > 0 ? Math.round((pnl / item.costBasis) * 10000) / 100 : 0,
      realizedPnlIdr: item.realizedPnl,
      change24hPct: null,
      priceSource: "ledger_nav",
      sharePct: 0,
    });
  }

  // 3. Equities (Indonesian IDX Stocks - WAC)
  const stockMap = new Map<
    string,
    { units: number; costBasis: number; realizedPnl: number; lastMatch: number; broker: string }
  >();
  for (const r of snapshot.equities) {
    const symbol = normalizeSymbol(r.ticker);
    if (!symbol) continue;
    const curr = stockMap.get(symbol) ?? {
      units: 0,
      costBasis: 0,
      realizedPnl: 0,
      lastMatch: r.matchPrice,
      broker: stripLeadingEmoji(r.broker),
    };
    const actionLower = r.action.toLowerCase();
    if (actionLower.includes("dividend")) {
      curr.realizedPnl += Math.abs(r.netSettlement || r.grossValue);
    } else if (actionLower.includes("sell") || r.netVolume < 0) {
      const sharesSold = Math.min(curr.units, Math.abs(r.netVolume));
      const releasedCost = curr.units > 0 ? (curr.costBasis / curr.units) * sharesSold : 0;
      const proceeds = Math.abs(r.netSettlement || r.grossValue);
      curr.realizedPnl += proceeds - releasedCost;
      curr.costBasis = Math.max(0, curr.costBasis - releasedCost);
      curr.units = Math.max(0, curr.units - sharesSold);
      if (curr.units <= 0.0001) {
        curr.units = 0;
        curr.costBasis = 0;
      }
    } else if (r.netVolume > 0) {
      curr.units += r.netVolume;
      curr.costBasis += Math.abs(r.netSettlement || r.grossValue);
    }
    if (r.matchPrice > 0) curr.lastMatch = r.matchPrice;
    stockMap.set(symbol, curr);
  }
  for (const [symbol, item] of stockMap.entries()) {
    totalRealizedPnl += item.realizedPnl;
    if (item.units <= 0) continue;
    const quote = prices[`equity:${symbol}`];
    const avgEntry = item.units > 0 ? item.costBasis / item.units : item.lastMatch;
    const livePrice = quote?.priceIdr ?? item.lastMatch;
    const marketValue = item.units * livePrice;
    const pnl = marketValue - item.costBasis;
    holdings.push({
      assetClass: "stocks",
      assetClassLabel: "Equities (Stocks)",
      symbol,
      displayName: `${symbol} (IDX)`,
      venue: item.broker || "Broker",
      units: item.units,
      costBasisIdr: item.costBasis,
      avgEntryIdr: avgEntry,
      livePriceIdr: livePrice,
      marketValueIdr: marketValue,
      unrealizedPnlIdr: pnl,
      unrealizedPnlPct: item.costBasis > 0 ? Math.round((pnl / item.costBasis) * 10000) / 100 : 0,
      realizedPnlIdr: item.realizedPnl,
      change24hPct: quote?.change24h ?? null,
      priceSource: quote ? quote.source : "cost_basis",
      sharePct: 0,
    });
  }

  // 4. Crypto Spot Positions (WAC ex-fee principal matching Spot exchange metrics)
  const cryptoMap = new Map<
    string,
    { units: number; costBasis: number; realizedPnl: number; lastEntry: number; venue: string }
  >();
  for (const r of snapshot.crypto) {
    const symbol = normalizeSymbol(r.ticker);
    if (!symbol) continue;
    const curr = cryptoMap.get(symbol) ?? {
      units: 0,
      costBasis: 0,
      realizedPnl: 0,
      lastEntry: r.entryPrice,
      venue: stripLeadingEmoji(r.network),
    };
    const actionLower = r.action.toLowerCase();
    const isSell = actionLower.includes("sell") || r.netUnits < 0;

    if (isSell) {
      const unitsSold = Math.min(curr.units, Math.abs(r.netUnits));
      const releasedCost = curr.units > 0 ? (curr.costBasis / curr.units) * unitsSold : 0;
      const proceedsNet = Math.max(0, Math.abs(r.fiatCostBasis) - Math.abs(r.exchangeFee));
      curr.realizedPnl += proceedsNet - releasedCost;
      curr.costBasis = Math.max(0, curr.costBasis - releasedCost);
      curr.units = Math.max(0, curr.units - unitsSold);
      if (curr.units <= 1e-7) {
        curr.units = 0;
        curr.costBasis = 0;
      }
    } else if (r.netUnits > 0) {
      const netAssetCost = Math.max(0, Math.abs(r.fiatCostBasis) - Math.abs(r.exchangeFee));
      curr.units += r.netUnits;
      curr.costBasis += netAssetCost;
    }
    if (r.entryPrice > 0) curr.lastEntry = r.entryPrice;
    cryptoMap.set(symbol, curr);
  }
  for (const [symbol, item] of cryptoMap.entries()) {
    totalRealizedPnl += item.realizedPnl;
    if (item.units <= 0.000001) continue;
    const quote = prices[`crypto:${symbol}`];
    const avgEntry = item.units > 0 ? item.costBasis / item.units : item.lastEntry;
    const livePrice = quote?.priceIdr ?? (item.lastEntry || avgEntry);
    const marketValue = item.units * livePrice;
    const pnl = marketValue - item.costBasis;
    holdings.push({
      assetClass: "crypto",
      assetClassLabel: "Crypto Assets",
      symbol,
      displayName: symbol,
      venue: item.venue || "Exchange",
      units: item.units,
      costBasisIdr: item.costBasis,
      avgEntryIdr: avgEntry,
      livePriceIdr: livePrice,
      marketValueIdr: marketValue,
      unrealizedPnlIdr: pnl,
      unrealizedPnlPct: item.costBasis > 0 ? Math.round((pnl / item.costBasis) * 10000) / 100 : 0,
      realizedPnlIdr: item.realizedPnl,
      change24hPct: quote?.change24h ?? null,
      priceSource: quote ? quote.source : "cost_basis",
      sharePct: 0,
    });
  }

  const totalMarketValue = holdings.reduce((s, h) => s + Math.max(0, h.marketValueIdr), 0);
  const totalCostBasis = holdings.reduce((s, h) => s + Math.max(0, h.costBasisIdr), 0);
  for (const h of holdings) {
    h.sharePct =
      totalMarketValue > 0 ? Math.round((h.marketValueIdr / totalMarketValue) * 1000) / 10 : 0;
  }
  holdings.sort((a, b) => b.marketValueIdr - a.marketValueIdr);

  const classTotals: Record<AssetClassKey, number> = {
    money_market: 0,
    stocks: 0,
    crypto: 0,
    fiat_cash: 0,
  };
  for (const h of holdings) {
    classTotals[h.assetClass] += Math.max(0, h.marketValueIdr);
  }

  const classMeta: { key: AssetClassKey; label: string; color: string }[] = [
    { key: "money_market", label: "Money Market", color: "#06d6c6" },
    { key: "stocks", label: "Equities (Stocks)", color: "#7c5cff" },
    { key: "crypto", label: "Crypto Assets", color: "#b7f34d" },
    { key: "fiat_cash", label: "Cash Reserve", color: "#f59e0b" },
  ];

  const breakdownByClass = classMeta.map((c) => {
    const val = classTotals[c.key];
    return {
      key: c.key,
      label: c.label,
      value: val,
      pct: totalMarketValue > 0 ? Math.round((val / totalMarketValue) * 1000) / 10 : 0,
      color: c.color,
    };
  });

  const unrealizedPnlIdr = totalMarketValue - totalCostBasis;
  const unrealizedPnlPct =
    totalCostBasis > 0 ? Math.round((unrealizedPnlIdr / totalCostBasis) * 10000) / 100 : 0;

  // IFRS Statement of Financial Position
  const cashAndEquivalents = netOperationalCash + eMoneyTotal;
  const investmentAssets = totalMarketValue > 0 ? totalMarketValue : assetVaultTotal;
  const receivablesAsset = Math.max(0, receivableTotal);
  const totalAssets = cashAndEquivalents + investmentAssets + receivablesAsset;
  const totalLiabilities = Math.abs(Math.min(0, payableTotal));
  const equityNetWorth = totalAssets - totalLiabilities;

  // Executive Financial Narrative
  const narratives: string[] = [];
  if (totalInflow > 0) {
    narratives.push(
      `Operating savings rate sits at ${savingsRatePercent}% (${burnRatePercent}% burn rate of inflows).`,
    );
  }
  if (topCategories[0]) {
    narratives.push(
      `Largest expense category in the selected view is ${topCategories[0].name} (Rp ${Math.round(topCategories[0].amount).toLocaleString("id-ID")}).`,
    );
  }
  const topClass = [...breakdownByClass].sort((a, b) => b.value - a.value)[0];
  if (topClass && topClass.value > 0) {
    narratives.push(
      `${topClass.label} makes up ${topClass.pct}% of your current investment portfolio.`,
    );
  }
  if (cashRunwayDays > 0) {
    narratives.push(
      `Liquid operational cash covers roughly ${cashRunwayDays} days (~${(cashRunwayDays / 30).toFixed(1)} months) at average monthly spend.`,
    );
  }

  return {
    summary: {
      netOperationalCash,
      assetVaultTotal,
      eMoneyTotal,
      receivableTotal,
      payableTotal,
      totalNetWorth: equityNetWorth,
      totalInflow,
      totalOutflow,
      netSavings: totalInflow - totalOutflow,
      burnRatePercent,
      savingsRatePercent,
      avgMonthlyBurn,
      cashRunwayDays,
      recordCount: snapshot.allRecords.length,
      filteredCount: sliced.length,
    },
    ifrs: {
      totalAssets,
      totalLiabilities,
      equityNetWorth,
      cashAndEquivalents,
      investmentAssets,
      receivablesAsset,
      cashOperatingFlow: totalInflow - totalOutflow,
      investingFlow,
      financingFlow,
      debtCounterparties,
    },
    narratives,
    allocations: {
      inelastic,
      elastic,
      capital,
      goal,
    },
    wallets,
    monthlyTrend,
    topCategories,
    topCounterparties,
    portfolio: {
      totalMarketValue,
      totalCostBasis,
      unrealizedPnlIdr,
      unrealizedPnlPct,
      realizedPnlIdr: totalRealizedPnl,
      breakdownByClass,
      holdings,
    },
    filterOptions: {
      months: [...monthsSet],
      years: [...yearsSet].sort().reverse(),
      wallets: wallets.map((w) => w.name),
    },
  };
}

export interface LedgerPageQuery<T> {
  page: number;
  pageSize: number;
  sortBy?: keyof T;
  sortDir?: "asc" | "desc";
  filters?: Partial<Record<keyof T | "search", string>>;
}

export interface LedgerPageResult<T> {
  rows: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  totalFlow: number;
  facets: Record<string, string[]>;
}

function parseMultiMatch(raw: string, cellValue: string): boolean {
  if (raw.startsWith("in:")) {
    const selected = raw
      .slice(3)
      .split("||")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (selected.length === 0) return true;
    const cellLower = cellValue.toLowerCase();
    return selected.some((token) => cellLower.includes(token));
  }
  if (raw.startsWith("range:")) {
    const [minStr, maxStr] = raw.slice(6).split("..");
    const num = Number(cellValue);
    if (!Number.isFinite(num)) return false;
    if (minStr && Number.isFinite(Number(minStr)) && num < Number(minStr)) return false;
    if (maxStr && Number.isFinite(Number(maxStr)) && num > Number(maxStr)) return false;
    return true;
  }
  return cellValue.toLowerCase().includes(raw.trim().toLowerCase());
}

export function paginateAndFilterLedger<T extends object>(
  allRows: T[],
  query: LedgerPageQuery<T>,
): LedgerPageResult<T> {
  // Build distinct facet values per column from the full ledger (capped at 120 distinct options each)
  const facetSets: Record<string, Set<string>> = {};
  for (const row of allRows) {
    for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
      if (typeof v !== "string" && typeof v !== "number") continue;
      if (typeof v === "number") continue;
      const trimmed = v.trim();
      if (!trimmed || trimmed === "-") continue;
      const set = (facetSets[k] ??= new Set<string>());
      if (set.size < 120) set.add(trimmed);
    }
  }
  const facets: Record<string, string[]> = {};
  for (const [k, set] of Object.entries(facetSets)) {
    facets[k] = [...set].sort((a, b) => a.localeCompare(b));
  }

  const filters = query.filters ?? {};
  const activePairs = Object.entries(filters).filter(
    (entry): entry is [string, string] =>
      typeof entry[1] === "string" && entry[1].trim().length > 0,
  );

  const filtered = allRows.filter((row) => {
    const rec = row as Record<string, unknown>;
    for (const [key, rawVal] of activePairs) {
      if (key === "search") {
        const needle = rawVal.trim().toLowerCase();
        const joined = Object.values(rec)
          .map((v) => String(v ?? "").toLowerCase())
          .join(" ");
        if (!joined.includes(needle)) return false;
      } else {
        const cell = String(rec[key] ?? "");
        if (!parseMultiMatch(rawVal, cell)) return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  if (query.sortBy) {
    const key = query.sortBy as string;
    const dir = query.sortDir === "asc" ? 1 : -1;
    sorted.sort((a, b) => {
      const av = (a as Record<string, unknown>)[key];
      const bv = (b as Record<string, unknown>)[key];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
    });
  } else if (query.sortDir === "desc") {
    sorted.reverse();
  }

  let totalFlow = 0;
  for (const r of sorted) {
    const rec = r as Record<string, unknown>;
    const val = rec.flow ?? rec.netSettlement ?? rec.netCapitalPlaced ?? rec.fiatCostBasis ?? 0;
    if (typeof val === "number") totalFlow += val;
  }

  const pageSize = Math.max(1, Math.min(100, query.pageSize || 25));
  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.max(1, Math.min(totalPages, query.page || 1));
  const start = (page - 1) * pageSize;

  return {
    rows: sorted.slice(start, start + pageSize),
    page,
    pageSize,
    totalItems,
    totalPages,
    totalFlow,
    facets,
  };
}

export type FinanceRecordPage = LedgerPageResult<FinanceRecord>;
