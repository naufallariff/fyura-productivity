import { describe, expect, it } from "vitest";
import {
  extractSpreadsheetId,
  parseFinanceWorkbook,
  parseIdrNumber,
} from "@/shared/finance/parser";

describe("finance spreadsheet parser (5 ledgers & ID decimal rules)", () => {
  it("parses Indonesian Rupiah and comma decimals without mangling 3-decimal quantities", () => {
    expect(parseIdrNumber("Rp982.153")).toBe(982153);
    expect(parseIdrNumber("-Rp 29.000")).toBe(-29000);
    expect(parseIdrNumber("Rp 17.778.530")).toBe(17778530);
    expect(parseIdrNumber("1.530")).toBe(1530);
    // Crucial: 1,493 SOL in Indonesian sheets means 1.493 units, NOT 1493
    expect(parseIdrNumber("1,493")).toBeCloseTo(1.493, 6);
    expect(parseIdrNumber("0,000228")).toBeCloseTo(0.000228, 6);
    expect(parseIdrNumber("1.977,600041")).toBeCloseTo(1977.600041, 6);
    expect(parseIdrNumber("35,10%")).toBeCloseTo(35.1, 2);
    expect(parseIdrNumber("")).toBe(0);
  });

  it("extracts spreadsheet ID from URL or raw ID", () => {
    expect(
      extractSpreadsheetId(
        "https://docs.google.com/spreadsheets/d/16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ/edit?usp=sharing",
      ),
    ).toBe("16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ");
    expect(extractSpreadsheetId("16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ")).toBe(
      "16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ",
    );
    expect(extractSpreadsheetId("https://example.com/not-a-sheet")).toBeNull();
  });

  it("parses all 5 ledgers cleanly", () => {
    const parsed = parseFinanceWorkbook({
      allRecords: [
        ["ID", "Timestamp", "Date", "Month", "Year", "Type", "Wallet", "Category", "Label", "Amount", "Flow", "Counterparty", "Notes"],
        ["0x111111111111", "01/10/2026 09:00", "01/10/2026", "Oktober", "2026", "🟢 Income", "🏦 BCA", "💼 Salary / Wages", "💰 Active Income", "Rp 10.000.000", "Rp 10.000.000", "Client", "Income"],
      ],
      fiatHolding: [
        ["ID", "Timestamp", "Custodian / Venue", "Cash Flow Action", "Fiat Currency", "Gross Amount", "Net Settlement", "Notes"],
        ["0xaaaa11111111", "03/10/2026 14:05", "📈 Ajaib RDN", "💳 Deposit", "💵 IDR Cash Holding", "2.000.000", "Rp 2.000.000", "Deposit"],
      ],
      fixedIncome: [
        ["ID", "Timestamp", "Platform", "Placement Action", "Product Name", "Strategy", "Net Capital Placed", "Net Units", "NAV / Unit Price", "Settlement Days", "Notes"],
        ["0xbbbb11111111", "04/10/2026 09:00", "🟣 Ajaib Reksadana", "🛒 Subscribe", "💸 RDPU_SUCOR", "🛡️ Emergency Reserves", "Rp 3.000.000", "1.530", "1960,380065", "1", "RDPU"],
      ],
      equities: [
        ["ID", "Timestamp", "Broker / Custodian", "Action", "Instrument Ticker", "Allocation Strategy", "Gross Value", "Broker Fee & Tax", "Net Settlement", "Net Volume", "Match Price", "Notes"],
        ["0xcccc11111111", "05/10/2026 10:00", "🟣 Ajaib Sekuritas", "🛒 Buy", "💼 BBCA", "⚖️ Value Investing", "900.000", "Rp 1.350", "-Rp 901.350", "100", "Rp 9.000", "Buy BBCA"],
      ],
      crypto: [
        ["ID", "Timestamp", "Network / Wallet", "On-Chain Action", "Asset Ticker", "Capital Strategy", "Fiat Cost Basis", "Exchange Fee", "Native Gas Fee", "Swap Origin", "Net Units", "Entry Price", "TxHash", "Notes"],
        ["0xdddd11111111", "06/10/2026 20:00", "🟣 Ajaib Crypto", "🛒 Buy", "🪙 SOL", "📊 Mean Reversion", "2.757.645", "3.210,29", "0", "-", "1,493", "1.844.900", "tx-1", "Buy SOL"],
      ],
    });

    expect(parsed.fixedIncome[0]?.netUnits).toBe(1530);
    expect(parsed.fixedIncome[0]?.navPrice).toBeCloseTo(1960.380065, 4);
    expect(parsed.crypto[0]?.netUnits).toBeCloseTo(1.493, 4);
  });

  it("always excludes row A1 header even when A1 is not literal 'ID'", () => {
    const parsed = parseFinanceWorkbook({
      allRecords: [
        ["TX_ID", "Timestamp", "Date", "Month", "Year", "Type", "Wallet", "Category", "Label", "Amount", "Flow", "Counterparty", "Notes"],
        ["0x111111111111", "01/10/2026 09:00", "01/10/2026", "Oktober", "2026", "Income", "BCA", "Salary", "Active", "100.000", "100.000", "Client", "Pay"],
      ],
    });
    expect(parsed.allRecords).toHaveLength(1);
    expect(parsed.allRecords[0]?.type).toBe("Income");
  });
});
