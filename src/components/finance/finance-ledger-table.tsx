"use client";

import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { getFinanceRecordsClient, type FinanceLedgerKey } from "@/client/finance";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Panel } from "@/components/ui/panel";
import { formatIdrFull } from "./finance-bento-charts";

interface ColumnSpec {
  key: string;
  label: string;
  kind?: "text" | "idr" | "number";
}
export function financeColumnPriority(key: string): 1 | 2 | 3 {
  if (
    [
      "date",
      "timestamp",
      "label",
      "flow",
      "netSettlement",
      "ticker",
      "productName",
      "currency",
    ].includes(key)
  )
    return 1;
  if (["month", "strategy", "notes", "counterparty"].includes(key)) return 3;
  return 2;
}

const LEDGER_TABS: { key: FinanceLedgerKey; label: string; columns: ColumnSpec[] }[] = [
  {
    key: "allRecords",
    label: "All Records",
    columns: [
      { key: "date", label: "Date" },
      { key: "month", label: "Month" },
      { key: "type", label: "Type" },
      { key: "wallet", label: "Wallet" },
      { key: "category", label: "Category" },
      { key: "label", label: "Label" },
      { key: "flow", label: "Flow", kind: "idr" },
      { key: "counterparty", label: "Counterparty" },
      { key: "notes", label: "Notes" },
    ],
  },
  {
    key: "fiatHolding",
    label: "Fiat Holding",
    columns: [
      { key: "timestamp", label: "Timestamp" },
      { key: "venue", label: "Venue" },
      { key: "action", label: "Action" },
      { key: "currency", label: "Currency" },
      { key: "grossAmount", label: "Gross", kind: "idr" },
      { key: "netSettlement", label: "Settlement", kind: "idr" },
      { key: "notes", label: "Notes" },
    ],
  },
  {
    key: "fixedIncome",
    label: "Money Market",
    columns: [
      { key: "timestamp", label: "Timestamp" },
      { key: "platform", label: "Platform" },
      { key: "action", label: "Action" },
      { key: "productName", label: "Fund" },
      { key: "strategy", label: "Strategy" },
      { key: "netCapitalPlaced", label: "Capital", kind: "idr" },
      { key: "netUnits", label: "Units", kind: "number" },
      { key: "navPrice", label: "NAV", kind: "idr" },
      { key: "notes", label: "Notes" },
    ],
  },
  {
    key: "equities",
    label: "Equities (Stocks)",
    columns: [
      { key: "timestamp", label: "Timestamp" },
      { key: "broker", label: "Broker" },
      { key: "action", label: "Action" },
      { key: "ticker", label: "Ticker" },
      { key: "strategy", label: "Strategy" },
      { key: "netVolume", label: "Shares", kind: "number" },
      { key: "matchPrice", label: "Match Price", kind: "idr" },
      { key: "netSettlement", label: "Settlement", kind: "idr" },
      { key: "notes", label: "Notes" },
    ],
  },
  {
    key: "crypto",
    label: "Crypto Assets",
    columns: [
      { key: "timestamp", label: "Timestamp" },
      { key: "network", label: "Wallet" },
      { key: "action", label: "Action" },
      { key: "ticker", label: "Asset" },
      { key: "strategy", label: "Strategy" },
      { key: "fiatCostBasis", label: "Fiat Value", kind: "idr" },
      { key: "netUnits", label: "Units", kind: "number" },
      { key: "entryPrice", label: "Price", kind: "idr" },
      { key: "notes", label: "Notes" },
    ],
  },
];

const DEFAULT_BATCH_SIZE = 6;

export function FinanceLedgerTable() {
  const [ledger, setLedger] = useState<FinanceLedgerKey>("allRecords");
  const [sortBy, setSortBy] = useState<string>("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [filters, setFilters] = useState<Record<string, string>>({});

  const activeSpec = LEDGER_TABS.find((t) => t.key === ledger) ?? LEDGER_TABS[0]!;

  const recordsQuery = useInfiniteQuery({
    queryKey: [
      "finance",
      "records",
      "adaptive-v1",
      ledger,
      DEFAULT_BATCH_SIZE,
      sortBy,
      sortDir,
      filters,
    ],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getFinanceRecordsClient(
        {
          ledger,
          page: pageParam,
          pageSize: DEFAULT_BATCH_SIZE,
          sortBy: sortBy || undefined,
          sortDir,
          filters,
        },
        signal,
      ),
    getNextPageParam: (lastPage, allPages) =>
      allPages.length < lastPage.totalPages ? allPages.length + 1 : undefined,
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = recordsQuery;

  const tableColumns: DataTableColumn<Record<string, unknown>>[] = activeSpec.columns.map(
    (col) => ({
      key: col.key,
      label: col.label,
      priority: financeColumnPriority(col.key),
      kind: col.kind,
      cellClassName: (row) => {
        if (col.kind !== "idr") return undefined;
        if (col.key !== "flow" && col.key !== "netSettlement") return undefined;
        const raw = row[col.key];
        const num = typeof raw === "number" ? raw : Number(raw ?? 0);
        return num >= 0 ? "finance-flow-pos" : "finance-flow-neg";
      },
      render: (row) => {
        const raw = row[col.key];
        if (col.kind === "idr") {
          const num = typeof raw === "number" ? raw : Number(raw ?? 0);
          return formatIdrFull(num);
        }
        if (col.kind === "number") {
          const num = typeof raw === "number" ? raw : Number(raw ?? 0);
          return new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(num);
        }
        return String(raw ?? "-");
      },
    }),
  );

  function switchLedger(next: FinanceLedgerKey) {
    setLedger(next);
    setSortBy("");
    setSortDir("desc");
    setFilters({});
  }

  function updateColumnFilter(colKey: string, val: string) {
    setFilters((curr) => ({ ...curr, [colKey]: val }));
  }

  function applySort(colKey: string, dir: "asc" | "desc") {
    setSortBy(colKey);
    setSortDir(dir);
  }

  const firstPage = recordsQuery.data?.pages[0];
  const rows = recordsQuery.data?.pages.flatMap((p) => p.rows) ?? [];
  const facets = firstPage?.facets ?? {};
  const totalItems = firstPage?.totalItems ?? 0;

  return (
    <Panel
      title="Multi-Ledger Explorer"
      subtitle="Click any column header to sort A–Z or filter by checkboxes and numeric ranges."
      className="finance-explorer-panel"
    >
      <div className="finance-explorer-top">
        <div className="finance-ledger-tabs" role="tablist" aria-label="Finance ledgers">
          {LEDGER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={ledger === tab.key}
              className={`finance-tab-btn ${ledger === tab.key ? "is-active" : ""}`}
              onClick={() => switchLedger(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="finance-explorer-meta">
          <span>
            Showing {rows.length} of {totalItems} rows · Filtered net flow:{" "}
            <strong>{formatIdrFull(firstPage?.totalFlow ?? 0)}</strong>
          </span>
          {(Object.values(filters).some((v) => v.trim()) || sortBy) && (
            <Button
              variant="ghost"
              onClick={() => {
                setFilters({});
                setSortBy("");
                setSortDir("desc");
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset table
            </Button>
          )}
        </div>
      </div>

      <DataTable
        ariaLabel={`${activeSpec.label} ledger table`}
        tableClassName="finance-table finance-table--explorer"
        columns={tableColumns}
        rows={rows as Record<string, unknown>[]}
        getRowKey={(row) => String(row.id ?? Math.random())}
        getRowLabel={(row) => String(row.date ?? row.timestamp ?? row.id)}
        batchSize={DEFAULT_BATCH_SIZE}
        hasMore={Boolean(hasNextPage)}
        loading={recordsQuery.isLoading}
        loadingMore={isFetchingNextPage}
        onLoadMore={() => void fetchNextPage()}
        sortBy={sortBy}
        sortDir={sortDir}
        filters={filters}
        facets={facets}
        onSort={applySort}
        onFilterChange={updateColumnFilter}
        emptyMessage="No rows match your filters."
      />
    </Panel>
  );
}
