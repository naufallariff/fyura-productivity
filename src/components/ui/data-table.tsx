"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDownAZ, ArrowUpZA, Check, ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./data-table.css";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  kind?: "text" | "idr" | "number";
  filterable?: boolean;
  getValue?: (row: T) => string | number | null | undefined;
  render: (row: T) => ReactNode;
  cellClassName?: (row: T) => string | undefined;
  headerClassName?: string;
}

interface FilterPopoverProps {
  columnKey: string;
  label: string;
  kind?: "text" | "idr" | "number";
  options: readonly string[];
  activeFilter: string;
  sortBy: string;
  sortDir: "asc" | "desc";
  onApply: (nextFilter: string) => void;
  onSort: (colKey: string, dir: "asc" | "desc") => void;
}

export function TableColumnFilterMenu({
  columnKey,
  label,
  kind = "text",
  options,
  activeFilter,
  sortBy,
  sortDir,
  onApply,
  onSort,
}: FilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [valueSearch, setValueSearch] = useState("");
  const isNumeric = kind === "idr" || kind === "number";

  const [selectedSet, setSelectedSet] = useState<Set<string>>(() => new Set(options));
  const [minVal, setMinVal] = useState("");
  const [maxVal, setMaxVal] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  function handleToggleOpen() {
    if (!open) {
      if (isNumeric) {
        if (activeFilter.startsWith("range:")) {
          const [, mn = "", mx = ""] = activeFilter.split(":");
          setMinVal(mn);
          setMaxVal(mx);
        } else {
          setMinVal("");
          setMaxVal("");
        }
      } else if (activeFilter.startsWith("in:")) {
        const items = activeFilter.slice(3).split("|").filter(Boolean);
        setSelectedSet(new Set(items));
      } else {
        setSelectedSet(new Set(options));
      }
    }
    setOpen((v) => !v);
  }

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const visibleOptions = options.filter((opt) =>
    opt.toLowerCase().includes(valueSearch.trim().toLowerCase()),
  );

  const isSorted = sortBy === columnKey;
  const hasFilter = Boolean(activeFilter.trim());

  function toggleValue(val: string) {
    setSelectedSet((curr) => {
      const next = new Set(curr);
      if (next.has(val)) next.delete(val);
      else next.add(val);
      return next;
    });
  }

  function applyOk() {
    if (isNumeric) {
      if (!minVal.trim() && !maxVal.trim()) onApply("");
      else onApply(`range:${minVal.trim()}:${maxVal.trim()}`);
    } else if (selectedSet.size === 0 || selectedSet.size === options.length) {
      onApply("");
    } else {
      onApply(`in:${[...selectedSet].join("|")}`);
    }
    setOpen(false);
  }

  return (
    <div ref={wrapRef} className="ui-col-filter">
      <button
        type="button"
        className={`ui-th-trigger ${hasFilter || isSorted ? "is-active" : ""}`}
        onClick={handleToggleOpen}
        aria-expanded={open}
        aria-label={`Filter and sort ${label}`}
      >
        <span>{label}</span>
        <ListFilter size={13} aria-hidden="true" />
      </button>

      {open && (
        <div className="ui-filter-popover" role="dialog" aria-label={`${label} options`}>
          <div className="ui-filter-sort-group">
            <button
              type="button"
              className={isSorted && sortDir === "asc" ? "is-selected" : ""}
              onClick={() => {
                onSort(columnKey, "asc");
                setOpen(false);
              }}
            >
              <ArrowDownAZ size={14} aria-hidden="true" />
              Sort A to Z
            </button>
            <button
              type="button"
              className={isSorted && sortDir === "desc" ? "is-selected" : ""}
              onClick={() => {
                onSort(columnKey, "desc");
                setOpen(false);
              }}
            >
              <ArrowUpZA size={14} aria-hidden="true" />
              Sort Z to A
            </button>
          </div>

          <hr className="ui-filter-divider" />

          {isNumeric ? (
            <div className="ui-filter-range">
              <span>Filter by condition (Range)</span>
              <input
                type="number"
                placeholder="Min value"
                value={minVal}
                onChange={(e) => setMinVal(e.target.value)}
              />
              <input
                type="number"
                placeholder="Max value"
                value={maxVal}
                onChange={(e) => setMaxVal(e.target.value)}
              />
            </div>
          ) : (
            <div className="ui-filter-values">
              <div className="ui-filter-bulk">
                <div>
                  <button type="button" onClick={() => setSelectedSet(new Set(visibleOptions))}>
                    Select all {visibleOptions.length}
                  </button>
                  <span> · </span>
                  <button type="button" onClick={() => setSelectedSet(new Set())}>
                    Clear
                  </button>
                </div>
                <small>Displaying {visibleOptions.length}</small>
              </div>

              <input
                type="search"
                className="ui-filter-search"
                placeholder="Search…"
                value={valueSearch}
                onChange={(e) => setValueSearch(e.target.value)}
              />

              <div className="ui-filter-checklist">
                {visibleOptions.length ? (
                  visibleOptions.map((opt) => {
                    const checked = selectedSet.has(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        className="ui-filter-check-row"
                        onClick={() => toggleValue(opt)}
                      >
                        <span className={`ui-check-box ${checked ? "is-checked" : ""}`}>
                          {checked && <Check size={11} aria-hidden="true" />}
                        </span>
                        <span className="ui-check-label">{opt}</span>
                      </button>
                    );
                  })
                ) : (
                  <small className="field-hint">No matching values</small>
                )}
              </div>
            </div>
          )}

          <div className="ui-filter-actions">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={applyOk}>OK</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Standardized DataTable with Google Sheets-style column filter popovers
 * and 10-row progressive Infinite Scroll (supporting both client and server mode).
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  ariaLabel,
  batchSize = 10,
  hasMore,
  loading = false,
  loadingMore = false,
  onLoadMore,
  sortBy: externalSortBy,
  sortDir: externalSortDir,
  filters: externalFilters,
  facets: externalFacets,
  onSort: externalOnSort,
  onFilterChange: externalOnFilterChange,
  emptyMessage = "No matching records.",
  tableClassName = "",
}: {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  ariaLabel: string;
  batchSize?: number;
  hasMore?: boolean;
  loading?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  filters?: Record<string, string>;
  facets?: Record<string, string[]>;
  onSort?: (key: string, dir: "asc" | "desc") => void;
  onFilterChange?: (key: string, value: string) => void;
  emptyMessage?: string;
  tableClassName?: string;
}) {
  const [localSortBy, setLocalSortBy] = useState("");
  const [localSortDir, setLocalSortDir] = useState<"asc" | "desc">("asc");
  const [localFilters, setLocalFilters] = useState<Record<string, string>>({});
  const [localLimit, setLocalLimit] = useState(batchSize);

  const sortBy = externalSortBy ?? localSortBy;
  const sortDir = externalSortDir ?? localSortDir;
  const filters = externalFilters ?? localFilters;
  const isServerDriven = Boolean(externalOnSort && externalOnFilterChange);

  const computedFacets = useMemo(() => {
    if (externalFacets) return externalFacets;
    const map: Record<string, string[]> = {};
    for (const col of columns) {
      if (col.filterable === false || !col.getValue) continue;
      const set = new Set<string>();
      for (const row of rows) {
        const val = String(col.getValue(row) ?? "").trim();
        if (val) set.add(val);
      }
      map[col.key] = [...set].sort((a, b) => a.localeCompare(b));
    }
    return map;
  }, [columns, externalFacets, rows]);

  const processedRows = useMemo(() => {
    if (isServerDriven) return rows;
    let next = [...rows];
    for (const col of columns) {
      const rule = filters[col.key];
      if (!rule || !col.getValue) continue;
      if (rule.startsWith("in:")) {
        const allowed = new Set(rule.slice(3).split("|"));
        next = next.filter((r) => allowed.has(String(col.getValue!(r) ?? "").trim()));
      } else if (rule.startsWith("range:")) {
        const [, mn = "", mx = ""] = rule.split(":");
        const minN = mn ? Number(mn) : -Infinity;
        const maxN = mx ? Number(mx) : Infinity;
        next = next.filter((r) => {
          const val = Number(col.getValue!(r) ?? 0);
          return val >= minN && val <= maxN;
        });
      }
    }
    if (sortBy) {
      const sortCol = columns.find((c) => c.key === sortBy);
      if (sortCol?.getValue) {
        next.sort((a, b) => {
          const av = String(sortCol.getValue!(a) ?? "");
          const bv = String(sortCol.getValue!(b) ?? "");
          const cmp = av.localeCompare(bv, undefined, { numeric: true });
          return sortDir === "asc" ? cmp : -cmp;
        });
      }
    }
    return next;
  }, [columns, filters, isServerDriven, rows, sortBy, sortDir]);

  const displayedRows = isServerDriven ? processedRows : processedRows.slice(0, localLimit);
  const canLoadMore = isServerDriven ? Boolean(hasMore) : processedRows.length > localLimit;

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    const root = wrapRef.current;
    const target = sentinelRef.current;
    if (!root || !target || !canLoadMore || !isServerDriven) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        if (!loadingMore) onLoadMore?.();
      },
      { root, rootMargin: "120px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [batchSize, canLoadMore, isServerDriven, loadingMore, onLoadMore]);

  return (
    <div
      ref={wrapRef}
      className={`ui-table-wrap ${!isServerDriven ? "ui-table-wrap--local" : ""}`}
      tabIndex={0}
      role="region"
      aria-label={ariaLabel}
      onScroll={({ currentTarget }) => {
        if (
          !isServerDriven &&
          canLoadMore &&
          currentTarget.scrollTop > 0 &&
          currentTarget.scrollHeight - currentTarget.clientHeight - currentTarget.scrollTop <= 24
        ) {
          setLocalLimit((count) => count + batchSize);
        }
      }}
    >
      <table className={`ui-table ${tableClassName}`}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" className={col.headerClassName}>
                {col.filterable === false ? (
                  col.label
                ) : (
                  <TableColumnFilterMenu
                    columnKey={col.key}
                    label={col.label}
                    kind={col.kind}
                    options={computedFacets[col.key] ?? []}
                    activeFilter={filters[col.key] ?? ""}
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onApply={(val) => {
                      if (externalOnFilterChange) externalOnFilterChange(col.key, val);
                      else {
                        setLocalFilters((curr) => ({ ...curr, [col.key]: val }));
                        setLocalLimit(batchSize);
                        if (wrapRef.current) wrapRef.current.scrollTop = 0;
                      }
                    }}
                    onSort={(k, dir) => {
                      if (externalOnSort) externalOnSort(k, dir);
                      else {
                        setLocalSortBy(k);
                        setLocalSortDir(dir);
                        setLocalLimit(batchSize);
                        if (wrapRef.current) wrapRef.current.scrollTop = 0;
                      }
                    }}
                  />
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayedRows.length > 0 ? (
            displayedRows.map((row) => (
              <tr key={getRowKey(row)}>
                {columns.map((col) => (
                  <td key={col.key} className={col.cellClassName?.(row)}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length} className="ui-table-empty">
                {loading ? "Loading rows…" : emptyMessage}
              </td>
            </tr>
          )}
          {canLoadMore && (
            <tr ref={sentinelRef}>
              <td colSpan={columns.length} className="ui-table-empty">
                {loadingMore ? `Loading next ${batchSize} rows…` : "Scroll for more rows…"}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
