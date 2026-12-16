"use client";

import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { getFinanceRecordsClient, type FinanceLedgerKey } from "@/client/finance";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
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
      { key: "platform", label: "Platform" },
      { key: "action", label: "Action" },
      { key: "ticker", label: "Coin" },
      { key: "strategy", label: "Strategy" },
      { key: "netTokenAmount", label: "Tokens", kind: "number" },
      { key: "executionPriceIdr", label: "Price IDR", kind: "idr" },
      { key: "netSettlement", label: "Settlement", kind: "idr" },
      { key: "notes", label: "Notes" },
    ],
  },
];

export function FinanceLedgerTable() {
  const [ledger, setLedger] = useState<FinanceLedgerKey>("allRecords");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [filters, setFilters] = useState<Record<string, string>>({});

  const activeSpec = LEDGER_TABS.find((t) => t.key === ledger) ?? LEDGER_TABS[0]!;

  const recordsQuery = useInfiniteQuery({
    queryKey: ["finance", "records", ledger, search, sortBy, sortDir, filters],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => {
      const mergedFilters: Record<string, string> = { ...filters };
      if (search.trim()) mergedFilters.q = search.trim();
      return getFinanceRecordsClient(
        {
          ledger,
          page: pageParam,
          pageSize: 6,
          sortBy,
          sortDir,
          filters: Object.keys(mergedFilters).length ? mergedFilters : undefined,
        },
        signal,
      );
    },
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });

  const rows = recordsQuery.data?.pages.flatMap((p) => p.rows) ?? [];
  const totalCount = recordsQuery.data?.pages[0]?.totalItems ?? 0;
  const facets = recordsQuery.data?.pages[0]?.facets ?? {};
  const filteredFlowSum = recordsQuery.data?.pages[0]?.totalFlow ?? 0;

  const columns: DataTableColumn<Record<string, unknown>>[] = activeSpec.columns.map((col) => ({
    key: col.key,
    label: col.label,
    kind: col.kind ?? "text",
    priority: financeColumnPriority(col.key),
    sortable: true,
    filterable: true,
    filterOptions: facets[col.key] ?? [],
    render: (row) => {
      const val = row[col.key];
      if (col.kind === "idr" && typeof val === "number") {
        const cls = val > 0 ? "fin-lime" : val < 0 ? "fin-rose" : "";
        return <span className={`fin-num ${cls}`}>{formatIdrFull(val)}</span>;
      }
      if (col.kind === "number" && typeof val === "number") {
        return (
          <span className="fin-num">
            {val.toLocaleString("id-ID", { maximumFractionDigits: 6 })}
          </span>
        );
      }
      return <span>{String(val ?? "-")}</span>;
    },
  }));

  function switchLedger(nextKey: FinanceLedgerKey) {
    setLedger(nextKey);
    setFilters({});
    setSortBy(nextKey === "allRecords" ? "date" : "timestamp");
    setSortDir("desc");
  }

  return (
    <section className="fin-card fin-ledger-card" aria-label="Transactions">
      <div className="fin-ledger-head">
        <h2>Transactions</h2>

        <div className="fin-ledger-search-wrap">
          <input
            type="search"
            className="fin-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions..."
            aria-label="Search synced finance records"
          />
          {Object.keys(filters).length > 0 && (
            <Button variant="ghost" onClick={() => setFilters({})}>
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="fin-ledger-tabs-row">
        <div className="fin-subtabs" role="tablist" aria-label="Finance sub-ledgers">
          {LEDGER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={ledger === tab.key}
              className={ledger === tab.key ? "is-active" : ""}
              onClick={() => switchLedger(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="fin-muted fin-num">
          Showing {rows.length} of {totalCount} rows · Net flow:{" "}
          <strong className={filteredFlowSum >= 0 ? "fin-lime" : "fin-rose"}>
            {formatIdrFull(filteredFlowSum)}
          </strong>
        </span>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(row) =>
          String(
            row.id ??
              `${String(row.date ?? row.timestamp ?? "")}:${String(row.notes ?? row.counterparty ?? row.ticker ?? "")}`,
          )
        }
        ariaLabel={`${activeSpec.label} ledger table`}
        emptyMessage={
          recordsQuery.isLoading
            ? "Loading ledger records..."
            : "No records match the current filters."
        }
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={(col, dir) => {
          setSortBy(col);
          setSortDir(dir);
        }}
        filters={filters}
        onFilterChange={(col, val) => {
          setFilters((prev) => {
            const next = { ...prev };
            if (!val) delete next[col];
            else next[col] = val;
            return next;
          });
        }}
        hasMore={recordsQuery.hasNextPage}
        loadingMore={recordsQuery.isFetchingNextPage}
        onLoadMore={() => {
          void recordsQuery.fetchNextPage();
        }}
      />
    </section>
  );
}
