import { requestJson } from "./http";
import type {
  FinanceAnalyticsResult,
  LedgerPageResult,
  LivePriceMap,
} from "@/shared/finance/analytics";

export type FinanceLedgerKey =
  | "allRecords"
  | "fiatHolding"
  | "fixedIncome"
  | "equities"
  | "crypto";

export interface FinanceBootstrapPayload {
  google: {
    connected: boolean;
    googleEmail: string | null;
    scopes: string[];
    status: "connected" | "needs_reconnect" | "disconnected";
    expiresAt: string | null;
  };
  spreadsheetId: string;
  spreadsheetTitle: string | null;
  lastSyncedAt: string | null;
  syncError: string | null;
  analytics: FinanceAnalyticsResult | null;
  prices: LivePriceMap;
}

export function getFinanceBootstrapClient(
  filters: { month?: string; year?: string; wallet?: string; refreshMarket?: boolean } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (filters.month && filters.month !== "all") params.set("month", filters.month);
  if (filters.year && filters.year !== "all") params.set("year", filters.year);
  if (filters.wallet && filters.wallet !== "all") params.set("wallet", filters.wallet);
  if (filters.refreshMarket) params.set("refreshMarket", "1");
  const qs = params.toString();
  return requestJson<FinanceBootstrapPayload>(
    `/api/v1/finance/bootstrap${qs ? `?${qs}` : ""}`,
    { signal },
  );
}

export function getFinanceRecordsClient(
  params: {
    ledger: FinanceLedgerKey;
    page: number;
    pageSize: number;
    sortBy?: string;
    sortDir?: "asc" | "desc";
    filters?: Record<string, string>;
  },
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams({
    ledger: params.ledger,
    page: String(params.page),
    pageSize: String(params.pageSize),
    sortDir: params.sortDir ?? "desc",
  });
  if (params.sortBy) qs.set("sortBy", params.sortBy);
  if (params.filters) {
    for (const [k, v] of Object.entries(params.filters)) {
      if (v.trim()) qs.set(k, v.trim());
    }
  }
  return requestJson<LedgerPageResult<Record<string, unknown>>>(
    `/api/v1/finance/records?${qs.toString()}`,
    { signal },
  );
}

export function syncFinanceClient() {
  return requestJson<FinanceBootstrapPayload>("/api/v1/finance/sync", {
    method: "POST",
  });
}

export function patchFinanceSettingsClient(spreadsheetInput: string) {
  return requestJson<{ spreadsheetId: string }>("/api/v1/finance/settings", {
    method: "PATCH",
    body: JSON.stringify({ spreadsheetInput }),
  });
}

export function disconnectGoogleClient() {
  return requestJson<{ disconnected: boolean }>("/api/v1/google/disconnect", {
    method: "POST",
  });
}
