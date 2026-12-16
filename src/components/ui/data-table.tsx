"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDownAZ, ArrowUpZA, Check, ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import "@/styles/ui/data-table.css";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  kind?: "text" | "idr" | "number";
  filterable?: boolean;
  getValue?: (row: T) => string | number | null | undefined;
  render: (row: T) => ReactNode;
  cellClassName?: (row: T) => string | undefined;
  headerClassName?: string;
  priority?: 1 | 2 | 3;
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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) triggerRef.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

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
        ref={triggerRef}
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
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          title={`${label} options`}
          className="ui-table-filter-dialog"
        >
          <div className="ui-filter-popover">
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
        </Dialog>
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
  getRowLabel,
  ariaLabel,
  batchSize = 6,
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
  showControls = true,
}: {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  getRowLabel?: (row: T) => string;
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
  showControls?: boolean;
}) {
  const [localSortBy, setLocalSortBy] = useState("");
  const [localSortDir, setLocalSortDir] = useState<"asc" | "desc">("asc");
  const [localFilters, setLocalFilters] = useState<Record<string, string>>({});
  const [windowState, setWindowState] = useState({ key: "", limit: batchSize });
  const [density, setDensity] = useState("compact");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const tableId = useId();
  const priority = (col: DataTableColumn<T>, index: number) => col.priority ?? (index < 2 ? 1 : 3);
  const hasOptional = columns.some((col, index) => priority(col, index) > 1);

  const sortBy = externalSortBy ?? localSortBy;
  const sortDir = externalSortDir ?? localSortDir;
  const filters = externalFilters ?? localFilters;
  const viewKey = `${ariaLabel}|${sortBy}|${sortDir}|${JSON.stringify(filters)}`;
  const localLimit = windowState.key === viewKey ? windowState.limit : batchSize;
  const setLocalLimit = useCallback(
    (next: number | ((count: number) => number)) => {
      setWindowState((current) => {
        const count = current.key === viewKey ? current.limit : batchSize;
        return { key: viewKey, limit: typeof next === "function" ? next(count) : next };
      });
    },
    [viewKey, batchSize],
  );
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

  const displayedRows = processedRows.slice(0, localLimit);
  const bufferedRows = processedRows.length > localLimit;
  const canLoadMore = bufferedRows || (isServerDriven && Boolean(hasMore));

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLTableRowElement | null>(null);
  const requestingMore = useRef(false);
  useEffect(() => {
    if (!loadingMore) requestingMore.current = false;
  }, [loadingMore, rows.length]);
  function showMore() {
    if (bufferedRows) {
      setLocalLimit((count) => count + batchSize);
      return;
    }
    if (isServerDriven && hasMore && !loadingMore && !requestingMore.current) {
      requestingMore.current = true;
      setLocalLimit((count) => count + batchSize);
      onLoadMore?.();
    } else if (!isServerDriven) setLocalLimit((count) => count + batchSize);
  }

  useEffect(() => {
    const root = wrapRef.current;
    const target = sentinelRef.current;
    if (!root || !target || !canLoadMore || !isServerDriven) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || root.scrollTop <= 0) return;
        if (bufferedRows) setLocalLimit((count) => count + batchSize);
        else if (!loadingMore && !requestingMore.current) {
          requestingMore.current = true;
          setLocalLimit((count) => count + batchSize);
          onLoadMore?.();
        }
      },
      { root, rootMargin: "120px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [
    batchSize,
    bufferedRows,
    canLoadMore,
    isServerDriven,
    loadingMore,
    onLoadMore,
    setLocalLimit,
  ]);

  function renderFilter(col: DataTableColumn<T>) {
    return (
      <TableColumnFilterMenu
        columnKey={col.key}
        label={col.label}
        kind={col.kind}
        options={computedFacets[col.key] ?? []}
        activeFilter={filters[col.key] ?? ""}
        sortBy={sortBy}
        sortDir={sortDir}
        onApply={(value) => {
          if (externalOnFilterChange) externalOnFilterChange(col.key, value);
          else {
            setLocalFilters((current) => ({ ...current, [col.key]: value }));
            setLocalLimit(batchSize);
            if (wrapRef.current) wrapRef.current.scrollTop = 0;
          }
        }}
        onSort={(key, direction) => {
          if (externalOnSort) externalOnSort(key, direction);
          else {
            setLocalSortBy(key);
            setLocalSortDir(direction);
            setLocalLimit(batchSize);
            if (wrapRef.current) wrapRef.current.scrollTop = 0;
          }
        }}
      />
    );
  }

  return (
    <div className="ui-data-table" data-density={density}>
      {showControls && (
        <div className="ui-table-controls">
          <span className="field-hint">{displayedRows.length} rows shown</span>
          {columns.some((col) => col.filterable !== false) && (
            <details className="ui-table-all-filters">
              <summary>Filter columns</summary>
              <div>
                {columns
                  .filter((col) => col.filterable !== false)
                  .map((col) => (
                    <div key={col.key}>{renderFilter(col)}</div>
                  ))}
              </div>
            </details>
          )}
          <div role="group" aria-label={`${ariaLabel} density`}>
            {["compact", "comfortable"].map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={density === value}
                onClick={() => setDensity(value)}
              >
                {value === "compact" ? "Compact" : "Comfortable"}
              </button>
            ))}
          </div>
        </div>
      )}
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
        <table role="table" aria-label={ariaLabel} className={`ui-table ${tableClassName}`}>
          <thead role="rowgroup">
            <tr role="row">
              {columns.map((col, index) => (
                <th
                  key={col.key}
                  role="columnheader"
                  id={`${tableId}-${col.key}`}
                  scope="col"
                  aria-label={col.label}
                  data-priority={priority(col, index)}
                  className={col.headerClassName}
                >
                  {col.filterable === false ? col.label : renderFilter(col)}
                </th>
              ))}
              {hasOptional && (
                <th scope="col" className="ui-table-disclosure">
                  Details
                </th>
              )}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {displayedRows.length > 0 ? (
              displayedRows.flatMap((row) => [
                <tr key={getRowKey(row)} role="row" className="ui-table-record">
                  {columns.map((col, index) => (
                    <td
                      key={col.key}
                      role="cell"
                      headers={`${tableId}-${col.key}`}
                      data-label={col.label}
                      data-priority={priority(col, index)}
                      className={col.cellClassName?.(row)}
                    >
                      <span className="ui-cell-label" aria-hidden="true">
                        {col.label}
                      </span>
                      <div className="ui-cell-value">{col.render(row)}</div>
                    </td>
                  ))}
                  {hasOptional && (
                    <td className="ui-table-disclosure">
                      <button
                        type="button"
                        title="More fields"
                        aria-label={`More fields for ${getRowLabel?.(row) ?? getRowKey(row)}`}
                        aria-expanded={!!expanded[getRowKey(row)]}
                        aria-controls={`${tableId}-details-${getRowKey(row)}`}
                        onClick={() =>
                          setExpanded((current) => ({
                            ...current,
                            [getRowKey(row)]: !current[getRowKey(row)],
                          }))
                        }
                      >
                        <span aria-hidden="true">{expanded[getRowKey(row)] ? "−" : "+"}</span>
                        <span className="sr-only">More fields</span>
                      </button>
                    </td>
                  )}
                </tr>,
                hasOptional && (
                  <tr
                    key={`${getRowKey(row)}-details`}
                    id={`${tableId}-details-${getRowKey(row)}`}
                    role="row"
                    className="ui-table-row-details"
                    hidden={!expanded[getRowKey(row)]}
                  >
                    <td role="cell" colSpan={columns.length + 1}>
                      <dl>
                        {columns.map(
                          (col, index) =>
                            priority(col, index) > 1 && (
                              <div key={col.key} data-priority={priority(col, index)}>
                                <dt>{col.label}</dt>
                                <dd>{col.render(row)}</dd>
                              </div>
                            ),
                        )}
                      </dl>
                    </td>
                  </tr>
                ),
              ])
            ) : (
              <tr>
                <td colSpan={columns.length + 1} className="ui-table-empty">
                  {loading ? "Loading rows…" : emptyMessage}
                </td>
              </tr>
            )}
            {canLoadMore && (
              <tr ref={sentinelRef}>
                <td colSpan={columns.length + 1} className="ui-table-empty">
                  <Button
                    variant="ghost"
                    disabled={loadingMore}
                    onClick={() => {
                      showMore();
                    }}
                  >
                    {loadingMore ? `Loading next ${batchSize} rows…` : "Show more"}
                  </Button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
