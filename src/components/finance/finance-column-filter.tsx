"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownAZ, ArrowUpZA, Check, ListFilter } from "lucide-react";

interface ColumnFilterMenuProps {
  columnKey: string;
  label: string;
  kind?: "text" | "idr" | "number";
  options: string[];
  activeFilter: string;
  sortBy: string;
  sortDir: "asc" | "desc";
  onApply: (nextFilter: string) => void;
  onSort: (colKey: string, dir: "asc" | "desc") => void;
}

export function ColumnFilterMenu({
  columnKey,
  label,
  kind = "text",
  options,
  activeFilter,
  sortBy,
  sortDir,
  onApply,
  onSort,
}: ColumnFilterMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const isNumeric = kind === "idr" || kind === "number";

  const [valueSearch, setValueSearch] = useState("");
  const [selectedSet, setSelectedSet] = useState<Set<string>>(() => new Set(options));
  const [minVal, setMinVal] = useState("");
  const [maxVal, setMaxVal] = useState("");

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  function openMenu() {
    setValueSearch("");
    if (isNumeric) {
      if (activeFilter.startsWith("range:")) {
        const [mn, mx] = activeFilter.slice(6).split("..");
        setMinVal(mn ?? "");
        setMaxVal(mx ?? "");
      } else {
        setMinVal("");
        setMaxVal("");
      }
    } else if (activeFilter.startsWith("in:")) {
      const picked = new Set(activeFilter.slice(3).split("||").filter(Boolean));
      setSelectedSet(picked);
    } else {
      setSelectedSet(new Set(options));
    }
    setOpen((prev) => !prev);
  }

  const visibleOptions = useMemo(() => {
    const q = valueSearch.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, valueSearch]);

  const isFiltered = Boolean(activeFilter.trim());
  const isSorted = sortBy === columnKey;

  function handleSelectAll() {
    setSelectedSet(new Set(visibleOptions));
  }

  function handleClearAll() {
    setSelectedSet(new Set());
  }

  function toggleValue(val: string) {
    setSelectedSet((curr) => {
      const next = new Set(curr);
      if (next.has(val)) next.delete(val);
      else next.add(val);
      return next;
    });
  }

  function handleOk() {
    if (isNumeric) {
      if (!minVal.trim() && !maxVal.trim()) {
        onApply("");
      } else {
        onApply(`range:${minVal.trim()}..${maxVal.trim()}`);
      }
    } else if (selectedSet.size === 0 || selectedSet.size >= options.length) {
      onApply("");
    } else {
      onApply(`in:${[...selectedSet].join("||")}`);
    }
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="finance-col-filter">
      <button
        type="button"
        className={`finance-th-trigger ${isFiltered || isSorted ? "is-active" : ""}`}
        onClick={openMenu}
        aria-expanded={open}
        aria-label={`Filter and sort ${label}`}
      >
        <span>{label}</span>
        <ListFilter size={13} aria-hidden="true" />
      </button>

      {open && (
        <div className="finance-filter-popover" role="dialog" aria-label={`${label} options`}>
          <div className="finance-filter-sort-group">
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

          <hr className="finance-filter-divider" />

          {isNumeric ? (
            <div className="finance-filter-range">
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
            <div className="finance-filter-values">
              <div className="finance-filter-bulk">
                <div>
                  <button type="button" onClick={handleSelectAll}>
                    Select all {visibleOptions.length}
                  </button>
                  <span> · </span>
                  <button type="button" onClick={handleClearAll}>
                    Clear
                  </button>
                </div>
                <small>Displaying {visibleOptions.length}</small>
              </div>

              <input
                type="search"
                className="finance-filter-search"
                placeholder="Search…"
                value={valueSearch}
                onChange={(e) => setValueSearch(e.target.value)}
              />

              <div className="finance-filter-checklist">
                {visibleOptions.length ? (
                  visibleOptions.map((opt) => {
                    const checked = selectedSet.has(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        className="finance-filter-check-row"
                        onClick={() => toggleValue(opt)}
                      >
                        <span className={`finance-check-box ${checked ? "is-checked" : ""}`}>
                          {checked && <Check size={11} aria-hidden="true" />}
                        </span>
                        <span className="finance-check-label">{opt}</span>
                      </button>
                    );
                  })
                ) : (
                  <small className="field-hint">No distinct values found.</small>
                )}
              </div>
            </div>
          )}

          <div className="finance-filter-footer">
            <button type="button" className="finance-btn-cancel" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="button" className="finance-btn-ok" onClick={handleOk}>
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
