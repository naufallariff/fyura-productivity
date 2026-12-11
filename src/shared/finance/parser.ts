export interface FinanceRecord {
  id: string;
  timestamp: string;
  date: string;
  month: string;
  year: string;
  type: string;
  wallet: string;
  category: string;
  label: string;
  amount: number;
  flow: number;
  counterparty: string;
  notes: string;
}

export interface FiatHoldingRow {
  id: string;
  timestamp: string;
  venue: string;
  action: string;
  currency: string;
  grossAmount: number;
  netSettlement: number;
  notes: string;
}

export interface FixedIncomeRow {
  id: string;
  timestamp: string;
  platform: string;
  action: string;
  productName: string;
  strategy: string;
  netCapitalPlaced: number;
  netUnits: number;
  navPrice: number;
  settlementDays: number;
  notes: string;
}

export interface EquityRow {
  id: string;
  timestamp: string;
  broker: string;
  action: string;
  ticker: string;
  strategy: string;
  grossValue: number;
  feeTax: number;
  netSettlement: number;
  netVolume: number;
  matchPrice: number;
  notes: string;
}

export interface CryptoRow {
  id: string;
  timestamp: string;
  network: string;
  action: string;
  ticker: string;
  strategy: string;
  fiatCostBasis: number;
  exchangeFee: number;
  nativeGasFee: number;
  swapOrigin: string;
  netUnits: number;
  entryPrice: number;
  txHash: string;
  notes: string;
}

export interface FinanceWorkbookSnapshot {
  syncedAtIso?: string;
  allRecords: FinanceRecord[];
  fiatHolding: FiatHoldingRow[];
  fixedIncome: FixedIncomeRow[];
  equities: EquityRow[];
  crypto: CryptoRow[];
}

export interface RawWorkbookSheets {
  allRecords?: string[][];
  fiatHolding?: string[][];
  fixedIncome?: string[][];
  equities?: string[][];
  crypto?: string[][];
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9-_]{20,100}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]{20,100})/);
  return match?.[1] ?? null;
}

export function parseIdrNumber(raw: string | undefined | null): number {
  if (!raw) return 0;
  let text = String(raw).trim();
  if (!text || text === "-") return 0;

  const isNegative = text.startsWith("-") || text.includes("-Rp") || text.includes("(-");
  text = text.replace(/rp/gi, "").replace(/%/g, "").replace(/[()+\s-]/g, "");
  if (!text) return 0;

  // Indonesian format: '.' is thousand separator, ',' is decimal separator
  if (text.includes(",") && text.includes(".")) {
    text = text.replace(/\./g, "").replace(",", ".");
  } else if (text.includes(",")) {
    text = text.replace(",", ".");
  } else if (text.includes(".")) {
    const parts = text.split(".");
    if (parts.length > 2 || (parts[1]?.length ?? 0) === 3) {
      text = text.replace(/\./g, "");
    }
  }

  const num = Number.parseFloat(text);
  if (!Number.isFinite(num)) return 0;
  return isNegative ? -Math.abs(num) : num;
}

function cleanText(raw: string | undefined): string {
  return (raw ?? "").trim();
}

function isLedgerRow(row: string[], idx: number): boolean {
  if (idx === 0) return false;
  const first = stripLeadingEmoji(cleanText(row[0])).toLowerCase();
  if (!first) return false;
  if (first === "id" || first === "tx_id" || first === "record id" || first === "no") {
    return false;
  }
  const colDate = stripLeadingEmoji(cleanText(row[2])).toLowerCase();
  const colYear = stripLeadingEmoji(cleanText(row[4])).toLowerCase();
  const colType = stripLeadingEmoji(cleanText(row[5])).toLowerCase();
  const colWallet = stripLeadingEmoji(cleanText(row[6])).toLowerCase();
  if (colDate === "date" || colYear === "year" || colType === "type" || colWallet === "wallet") {
    return false;
  }
  return true;
}

export function stripLeadingEmoji(text: string): string {
  return text.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\u2600-\u27BF\uFE0F]+\s*/u, "").trim();
}

export function parseFinanceWorkbook(sheets: RawWorkbookSheets): FinanceWorkbookSnapshot {
  const allRecords: FinanceRecord[] = [];
  for (const [idx, row] of (sheets.allRecords ?? []).entries()) {
    if (!isLedgerRow(row, idx)) continue;
    allRecords.push({
      id: cleanText(row[0]),
      timestamp: cleanText(row[1]),
      date: cleanText(row[2]),
      month: cleanText(row[3]),
      year: cleanText(row[4]),
      type: cleanText(row[5]),
      wallet: cleanText(row[6]),
      category: cleanText(row[7]),
      label: cleanText(row[8]),
      amount: Math.abs(parseIdrNumber(row[9])),
      flow: parseIdrNumber(row[10]),
      counterparty: cleanText(row[11]),
      notes: cleanText(row[12]),
    });
  }

  const fiatHolding: FiatHoldingRow[] = [];
  for (const [idx, row] of (sheets.fiatHolding ?? []).entries()) {
    if (!isLedgerRow(row, idx) || !cleanText(row[0]).startsWith("0x")) continue;
    fiatHolding.push({
      id: cleanText(row[0]),
      timestamp: cleanText(row[1]),
      venue: cleanText(row[2]),
      action: cleanText(row[3]),
      currency: cleanText(row[4]),
      grossAmount: Math.abs(parseIdrNumber(row[5])),
      netSettlement: parseIdrNumber(row[6]),
      notes: cleanText(row[7]),
    });
  }

  const fixedIncome: FixedIncomeRow[] = [];
  for (const [idx, row] of (sheets.fixedIncome ?? []).entries()) {
    if (!isLedgerRow(row, idx) || !cleanText(row[0]).startsWith("0x")) continue;
    fixedIncome.push({
      id: cleanText(row[0]),
      timestamp: cleanText(row[1]),
      platform: cleanText(row[2]),
      action: cleanText(row[3]),
      productName: cleanText(row[4]),
      strategy: cleanText(row[5]),
      netCapitalPlaced: parseIdrNumber(row[6]),
      netUnits: parseIdrNumber(row[7]),
      navPrice: parseIdrNumber(row[8]),
      settlementDays: parseIdrNumber(row[9]),
      notes: cleanText(row[10]),
    });
  }

  const equities: EquityRow[] = [];
  for (const [idx, row] of (sheets.equities ?? []).entries()) {
    if (!isLedgerRow(row, idx) || !cleanText(row[0]).startsWith("0x")) continue;
    equities.push({
      id: cleanText(row[0]),
      timestamp: cleanText(row[1]),
      broker: cleanText(row[2]),
      action: cleanText(row[3]),
      ticker: cleanText(row[4]),
      strategy: cleanText(row[5]),
      grossValue: parseIdrNumber(row[6]),
      feeTax: parseIdrNumber(row[7]),
      netSettlement: parseIdrNumber(row[8]),
      netVolume: parseIdrNumber(row[9]),
      matchPrice: parseIdrNumber(row[10]),
      notes: cleanText(row[11]),
    });
  }

  const crypto: CryptoRow[] = [];
  for (const [idx, row] of (sheets.crypto ?? []).entries()) {
    if (!isLedgerRow(row, idx) || !cleanText(row[0]).startsWith("0x")) continue;
    crypto.push({
      id: cleanText(row[0]),
      timestamp: cleanText(row[1]),
      network: cleanText(row[2]),
      action: cleanText(row[3]),
      ticker: cleanText(row[4]),
      strategy: cleanText(row[5]),
      fiatCostBasis: parseIdrNumber(row[6]),
      exchangeFee: parseIdrNumber(row[7]),
      nativeGasFee: parseIdrNumber(row[8]),
      swapOrigin: cleanText(row[9]),
      netUnits: parseIdrNumber(row[10]),
      entryPrice: parseIdrNumber(row[11]),
      txHash: cleanText(row[12]),
      notes: cleanText(row[13]),
    });
  }

  return {
    allRecords,
    fiatHolding,
    fixedIncome,
    equities,
    crypto,
  };
}
