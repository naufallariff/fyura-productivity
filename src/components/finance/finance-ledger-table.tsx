"use client";

import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import {
  getFinanceRecordsClient,
  type FinanceLedgerKey,
} from "@/client/finance";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { formatIdrFull } from "./finance-bento-charts";
import { ColumnFilterMenu } from "./finance-column-filter";

interface ColumnSpec {
  key: string;
  label: string;
  kind?: "text" | "idr" | "number";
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

const DEFAULT_BATCH_SIZE = 10;

export function FinanceLedgerTable() {
  const [ledger, setLedger] = useState<FinanceLedgerKey>("allRecords");
  const [sortBy, setSortBy] = useState<string>("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLTableRowElement | null>(null);

  const activeSpec = LEDGER_TABS.find((t) => t.key === ledger) ?? LEDGER_TABS[0]!;

  const recordsQuery = useInfiniteQuery({
    queryKey: ["finance", "records", ledger, sortBy, sortDir, filters],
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

  useEffect(() => {
    const root = scrollWrapRef.current;
    const target = sentinelRef.current;
    if (!root || !target || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root, rootMargin: "120px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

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

      <div ref={scrollWrapRef} className="finance-table-wrap">
        <table className="finance-table finance-table--explorer">
          <thead>
            <tr>
              {activeSpec.columns.map((col) => (
                <th key={col.key}>
                  <ColumnFilterMenu
                    columnKey={col.key}
                    label={col.label}
                    kind={col.kind}
                    options={facets[col.key] ?? []}
                    activeFilter={filters[col.key] ?? ""}
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onApply={(val) => updateColumnFilter(col.key, val)}
                    onSort={applySort}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row, idx) => (
                <tr key={String(row.id ?? idx)}>
                  {activeSpec.columns.map((col) => {
                    const raw = row[col.key];
                    if (col.kind === "idr") {
                      const num = typeof raw === "number" ? raw : Number(raw ?? 0);
                      const cls =
                        col.key === "flow" || col.key === "netSettlement"
                          ? num >= 0
                            ? "finance-flow-pos"
                            : "finance-flow-neg"
                          : "";
                      return (
                        <td key={col.key} className={cls}>
                          {formatIdrFull(num)}
                        </td>
                      );
                    }
                    if (col.kind === "number") {
                      const num = typeof raw === "number" ? raw : Number(raw ?? 0);
                      return (
                        <td key={col.key}>
                          {new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(num)}
                        </td>
                      );
                    }
                    return <td key={col.key}>{String(raw ?? "-")}</td>;
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={activeSpec.columns.length} className="finance-empty-row">
                  {recordsQuery.isLoading ? "Loading ledger rows…" : "No rows match your filters."}
                </td>
              </tr>
            )}
            {hasNextPage && (
              <tr ref={sentinelRef}>
                <td colSpan={activeSpec.columns.length} className="finance-empty-row">
                  {isFetchingNextPage ? "Loading next 10 rows…" : "Scroll for more rows…"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
