import { describe, expect, it } from "vitest";
import { parseFinanceWorkbook } from "@/shared/finance/parser";
import {
  buildFinanceAnalytics,
  paginateAndFilterLedger,
  type LivePriceMap,
} from "@/shared/finance/analytics";

describe("IFRS finance analytics, WAC portfolio math, and multi-value column filters", () => {
  const workbook = parseFinanceWorkbook({
    allRecords: [
      ["ID", "Timestamp", "Date", "Month", "Year", "Type", "Wallet", "Category", "Label", "Amount", "Flow", "Counterparty", "Notes"],
      ["0x1", "01/09/2026 09:00", "01/09/2026", "September", "2026", "🟢 Income", "🏦 BCA", "💼 Salary / Wages", "💰 Active Income", "10.000.000", "Rp 10.000.000", "Company", "Sep salary"],
      ["0x2", "02/09/2026 12:00", "02/09/2026", "September", "2026", "🔴 Spending", "🟢 Gopay", "🍜 Food & Beverage", "🔒 Inelastic (Survival)", "500.000", "-Rp 500.000", "Cafe", "Lunch"],
      ["0x3", "03/10/2026 10:00", "03/10/2026", "Oktober", "2026", "🔁 Transfer Out", "🏦 BCA", "🔁 Internal Transaction", "📈 Capital (Investment)", "2.000.000", "-Rp 2.000.000", "Ajaib", "Fund investment"],
      ["0x4", "03/10/2026 10:00", "03/10/2026", "Oktober", "2026", "🔁 Transfer In", "🔐 Asset Vault", "🔁 Internal Transaction", "📈 Capital (Investment)", "2.000.000", "Rp 2.000.000", "Ajaib", "Fund investment"],
      ["0x5", "04/10/2026 19:00", "04/10/2026", "Oktober", "2026", "🔴 Spending", "🟠 ShopeePay", "🛍️ Shopping & Fashion", "✨ Elastic (Lifestyle)", "300.000", "-Rp 300.000", "Shopee", "Shoes"],
    ],
    fiatHolding: [
      ["ID", "Timestamp", "Custodian / Venue", "Cash Flow Action", "Fiat Currency", "Gross Amount", "Net Settlement", "Notes"],
      ["0xa1", "03/10/2026 10:05", "📈 Ajaib RDN", "💳 Deposit", "💵 IDR Cash Holding", "2.000.000", "Rp 2.000.000", "Deposit"],
      ["0xa2", "04/10/2026 09:00", "📈 Ajaib RDN", "💸 Deploy Cash", "💵 IDR Cash Holding", "1.500.000", "-Rp 1.500.000", "Deploy"],
    ],
    fixedIncome: [
      ["ID", "Timestamp", "Platform", "Placement Action", "Product Name", "Strategy", "Net Capital Placed", "Net Units", "NAV / Unit Price", "Settlement Days", "Notes"],
      ["0xb1", "04/10/2026 09:05", "🟣 Ajaib Reksadana", "🛒 Subscribe", "💸 RDPU_SUCOR", "🛡️ Emergency Reserves", "Rp 2.000.000", "1.000", "2000", "1", "Buy"],
      ["0xb2", "05/10/2026 09:05", "🟣 Ajaib Reksadana", "🎯 Redeem", "💸 RDPU_SUCOR", "💰 Take Profit", "-Rp 1.050.000", "-500", "2100", "1", "Partial redeem"],
    ],
    equities: [
      ["ID", "Timestamp", "Broker / Custodian", "Action", "Instrument Ticker", "Allocation Strategy", "Gross Value", "Broker Fee & Tax", "Net Settlement", "Net Volume", "Match Price", "Notes"],
      ["0xc1", "05/10/2026 10:00", "🟣 Ajaib Sekuritas", "🛒 Buy", "💼 BBCA", "⚖️ Value Investing", "500.000", "750", "-Rp 500.750", "100", "5.000", "Buy BBCA"],
    ],
    crypto: [
      ["ID", "Timestamp", "Network / Wallet", "On-Chain Action", "Asset Ticker", "Capital Strategy", "Fiat Cost Basis", "Exchange Fee", "Native Gas Fee", "Swap Origin", "Net Units", "Entry Price", "TxHash", "Notes"],
      // Closed position: buys then sells at small loss -> open cost resets cleanly!
      ["0xd0", "01/08/2026 10:00", "🟣 Ajaib Crypto", "🛒 Buy", "🪙 SOL", "📊 Mean Reversion", "500.000", "500", "0", "-", "0,5", "999.000", "tx-0", "Old SOL"],
      ["0xd1", "02/08/2026 10:00", "🟣 Ajaib Crypto", "🎯 Sell", "🪙 SOL", "🚨 Risk-Off", "465.420", "500", "0", "-", "-0,5", "930.840", "tx-1", "Closed SOL"],
      // Active SOL position matching Ajaib Spot (costBasis net of fee = 2,754,435, units = 1.493)
      ["0xd2", "20/10/2026 21:38", "🟣 Ajaib Crypto", "🛒 Buy", "🪙 SOL", "📊 Mean Reversion", "2.757.645", "3.210,29", "0", "-", "1,493", "1.844.900", "tx-2", "New SOL"],
    ],
  });

  it("computes Weighted Average Cost positions, realized P&L, and IFRS balance sheet", () => {
    const prices: LivePriceMap = {
      "equity:BBCA": { symbol: "BBCA", priceIdr: 10000, change24h: 2.5, source: "yahoo" },
      "crypto:SOL": { symbol: "SOL", priceIdr: 1103300, change24h: -3.2, source: "coingecko" },
    };

    const analytics = buildFinanceAnalytics(workbook, { month: "all", year: "all", wallet: "all" }, prices);
    const sol = analytics.portfolio.holdings.find((h) => h.symbol === "SOL")!;
    expect(sol.units).toBeCloseTo(1.493, 4);
    expect(Math.round(sol.costBasisIdr)).toBe(2754435);
    expect(Math.round(sol.marketValueIdr)).toBe(Math.round(1.493 * 1103300));

    // RDPU had 1000 units @2000, redeemed 500 units @2100 -> 500 units left, 1,000,000 remaining cost basis, +50,000 realized P&L
    const rdpu = analytics.portfolio.holdings.find((h) => h.symbol === "RDPU_SUCOR")!;
    expect(rdpu.units).toBe(500);
    expect(Math.round(rdpu.costBasisIdr)).toBe(1000000);
    expect(analytics.ifrs.totalAssets).toBeGreaterThan(analytics.summary.netOperationalCash);
  });

  it("supports multi-checkbox value filters, numeric min/max conditions, and distinct facets", () => {
    const page = paginateAndFilterLedger(workbook.allRecords, {
      page: 1,
      pageSize: 10,
      sortDir: "desc",
      filters: { wallet: "in:Gopay||ShopeePay", flow: "range:-600000..-200000" },
    });
    expect(page.totalItems).toBe(2);
    expect(page.facets.wallet?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});
