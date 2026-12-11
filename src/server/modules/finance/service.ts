import "server-only";
import { z } from "zod";
import { withUser } from "@/server/db/tx";
import { DomainError } from "@/server/core/errors";
import {
  extractSpreadsheetId,
  parseFinanceWorkbook,
  stripLeadingEmoji,
  type FinanceWorkbookSnapshot,
  type RawWorkbookSheets,
} from "@/shared/finance/parser";
import {
  buildFinanceAnalytics,
  extractAssetTickers,
  paginateAndFilterLedger,
  type DashboardSliceFilters,
  type FinanceAnalyticsResult,
  type LedgerPageResult,
  type LivePriceMap,
} from "@/shared/finance/analytics";
import {
  getGoogleConnectionStatus,
  getValidGoogleAccessToken,
  type GoogleConnectionPublicStatus,
} from "@/server/modules/google/service";
import { fetchLiveMarketQuotes } from "./market";
import * as repository from "./repository";

const DEFAULT_SPREADSHEET_ID = "16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ";
const SYNC_COOLDOWN_MS = 15_000;

export type FinanceLedgerKey =
  | "allRecords"
  | "fiatHolding"
  | "fixedIncome"
  | "equities"
  | "crypto";

export interface FinanceBootstrapData {
  google: GoogleConnectionPublicStatus;
  spreadsheetId: string;
  spreadsheetTitle: string | null;
  lastSyncedAt: string | null;
  syncError: string | null;
  analytics: FinanceAnalyticsResult | null;
  prices: LivePriceMap;
}

const settingsSchema = z
  .object({
    spreadsheetInput: z.string().trim().min(10).max(500),
  })
  .strict();

function normalizeStoredSnapshot(raw: unknown): FinanceWorkbookSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<FinanceWorkbookSnapshot>;
  if (!Array.isArray(obj.allRecords)) return null;
  return {
    allRecords: obj.allRecords.filter((r) => {
      const t = stripLeadingEmoji(r.type ?? "").toLowerCase();
      const w = stripLeadingEmoji(r.wallet ?? "").toLowerCase();
      const y = stripLeadingEmoji(r.year ?? "").toLowerCase();
      return t !== "type" && w !== "wallet" && y !== "year";
    }),
    fiatHolding: Array.isArray(obj.fiatHolding) ? obj.fiatHolding : [],
    fixedIncome: Array.isArray(obj.fixedIncome) ? obj.fixedIncome : [],
    equities: Array.isArray(obj.equities) ? obj.equities : [],
    crypto: Array.isArray(obj.crypto) ? obj.crypto : [],
  };
}

export async function getFinanceBootstrap(
  userId: string,
  filters: DashboardSliceFilters = { month: "all", year: "all", wallet: "all" },
  forceMarketRefresh = false,
): Promise<FinanceBootstrapData> {
  const [google, row] = await Promise.all([
    getGoogleConnectionStatus(userId),
    withUser(userId, (tx) => repository.findFinanceSnapshot(tx, userId)),
  ]);

  const snapshot = normalizeStoredSnapshot(row?.snapshot);
  let prices: LivePriceMap = {};
  let analytics: FinanceAnalyticsResult | null = null;

  if (snapshot) {
    const tickers = extractAssetTickers(snapshot);
    prices = await fetchLiveMarketQuotes(tickers, forceMarketRefresh);
    analytics = buildFinanceAnalytics(snapshot, filters, prices);
  }

  return {
    google,
    spreadsheetId: row?.spreadsheetId ?? DEFAULT_SPREADSHEET_ID,
    spreadsheetTitle: row?.spreadsheetTitle ?? null,
    lastSyncedAt: row?.lastSyncedAt ? row.lastSyncedAt.toISOString() : null,
    syncError: row?.syncError ?? null,
    analytics,
    prices,
  };
}

export async function getFinanceRecordsPage(
  userId: string,
  params: {
    ledger: FinanceLedgerKey;
    page: number;
    pageSize: number;
    sortBy?: string;
    sortDir?: "asc" | "desc";
    filters: Record<string, string>;
  },
): Promise<LedgerPageResult<Record<string, unknown>>> {
  const row = await withUser(userId, (tx) => repository.findFinanceSnapshot(tx, userId));
  const snapshot = normalizeStoredSnapshot(row?.snapshot);
  if (!snapshot) {
    return {
      rows: [],
      page: 1,
      pageSize: params.pageSize,
      totalItems: 0,
      totalPages: 1,
      totalFlow: 0,
      facets: {},
    };
  }

  const rows = snapshot[params.ledger] as unknown as Record<string, unknown>[];
  return paginateAndFilterLedger(rows, {
    page: params.page,
    pageSize: params.pageSize,
    sortBy: params.sortBy,
    sortDir: params.sortDir ?? "desc",
    filters: params.filters,
  });
}

export async function updateFinanceSettings(
  userId: string,
  body: unknown,
): Promise<{ spreadsheetId: string }> {
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    throw new DomainError(
      "VALIDATION_FAILED",
      "Invalid Google Sheets URL or spreadsheet ID.",
    );
  }
  const id = extractSpreadsheetId(parsed.data.spreadsheetInput);
  if (!id) {
    throw new DomainError(
      "VALIDATION_FAILED",
      "Invalid Google Sheets URL or spreadsheet ID.",
    );
  }
  await withUser(userId, (tx) =>
    repository.upsertFinanceSnapshot(tx, userId, {
      spreadsheetId: id,
      syncError: null,
    }),
  );
  return { spreadsheetId: id };
}

function matchTabTitle(titles: string[], keyword: string): string | undefined {
  const lower = keyword.toLowerCase();
  return titles.find((title) => title.toLowerCase().includes(lower));
}

export async function syncFinanceFromGoogle(userId: string): Promise<FinanceBootstrapData> {
  const existing = await withUser(userId, (tx) => repository.findFinanceSnapshot(tx, userId));
  const spreadsheetId = existing?.spreadsheetId ?? DEFAULT_SPREADSHEET_ID;

  if (existing?.lastSyncedAt) {
    const elapsed = Date.now() - existing.lastSyncedAt.getTime();
    if (elapsed < SYNC_COOLDOWN_MS) {
      const waitSec = Math.max(1, Math.ceil((SYNC_COOLDOWN_MS - elapsed) / 1000));
      throw new DomainError(
        "RATE_LIMITED",
        `Recently synced. Wait ${waitSec}s before syncing again.`,
      );
    }
  }

  try {
    const accessToken = await getValidGoogleAccessToken(userId);
    const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId,
    )}?fields=properties.title,sheets.properties.title`;
    const metaRes = await fetch(metaUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!metaRes.ok) {
      const errBody = (await metaRes.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      throw new DomainError(
        metaRes.status === 401 || metaRes.status === 403 ? "UNAUTHORIZED" : "SERVICE_UNAVAILABLE",
        errBody.error?.message || "Could not read spreadsheet metadata from Google Sheets.",
      );
    }

    const meta = (await metaRes.json()) as {
      properties?: { title?: string };
      sheets?: { properties?: { title?: string } }[];
    };

    const spreadsheetTitle = meta.properties?.title ?? "Fyuraa Finance";
    const sheetTitles = (meta.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t));

    // Sync the 5 core ledgers only (excludes Reconciliation & Audit)
    const targets: { key: keyof RawWorkbookSheets; title: string; range: string }[] = [];
    const mapping: [keyof RawWorkbookSheets, string, string][] = [
      ["allRecords", "all records", "A1:M"],
      ["fiatHolding", "fiat holding", "A1:H"],
      ["fixedIncome", "fixed income", "A1:K"],
      ["equities", "equity", "A1:L"],
      ["crypto", "crypto", "A1:N"],
    ];

    for (const [key, keyword, cols] of mapping) {
      const found = matchTabTitle(sheetTitles, keyword);
      if (found) {
        targets.push({ key, title: found, range: `'${found.replaceAll("'", "''")}'!${cols}` });
      }
    }

    if (targets.length === 0) {
      throw new DomainError(
        "VALIDATION_FAILED",
        "No matching Fyuraa Finance ledger tabs found in this spreadsheet.",
      );
    }

    const batchParams = new URLSearchParams();
    for (const t of targets) batchParams.append("ranges", t.range);
    batchParams.set("valueRenderOption", "FORMATTED_VALUE");

    const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId,
    )}/values:batchGet?${batchParams.toString()}`;
    const batchRes = await fetch(batchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!batchRes.ok) {
      throw new DomainError("SERVICE_UNAVAILABLE", "Failed to fetch sheet rows from Google Sheets.");
    }

    const batchData = (await batchRes.json()) as {
      valueRanges?: { values?: string[][] }[];
    };

    const rawSheets: RawWorkbookSheets = {};
    targets.forEach((t, idx) => {
      rawSheets[t.key] = batchData.valueRanges?.[idx]?.values ?? [];
    });

    const parsed = parseFinanceWorkbook(rawSheets);
    const now = new Date();
    parsed.syncedAtIso = now.toISOString();

    await withUser(userId, (tx) =>
      repository.upsertFinanceSnapshot(tx, userId, {
        spreadsheetId,
        spreadsheetTitle,
        lastSyncedAt: now,
        syncError: null,
        snapshot: parsed as unknown as Record<string, unknown>,
      }),
    );

    return getFinanceBootstrap(userId, { month: "all", year: "all", wallet: "all" }, true);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed.";
    await withUser(userId, (tx) =>
      repository.upsertFinanceSnapshot(tx, userId, {
        spreadsheetId,
        syncError: message,
      }),
    ).catch(() => {});
    throw error;
  }
}
