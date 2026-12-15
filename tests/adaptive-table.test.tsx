import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DataTable, type DataTableColumn } from "../src/components/ui/data-table";
import { financeColumnPriority } from "../src/components/finance/finance-ledger-table";

const columns: DataTableColumn<{ id: string }>[] = [
  { key: "name", label: "Company", priority: 1, render: (r) => r.id },
  { key: "salary", label: "Salary", priority: 3, render: () => "$40/hr" },
];
describe("Adaptive table", () => {
  it("keeps ledger transaction identity visible alongside the amount", () => {
    for (const key of ["date", "label", "flow"]) expect(financeColumnPriority(key)).toBe(1);
    expect(financeColumnPriority("wallet")).toBe(2);
    expect(financeColumnPriority("notes")).toBe(3);
  });
  it("starts with six records and exposes a load-more fallback", () => {
    const html = renderToStaticMarkup(
      <DataTable
        columns={columns}
        rows={Array.from({ length: 9 }, (_, i) => ({ id: `record-${i}` }))}
        getRowKey={(r) => r.id}
        ariaLabel="Applications"
      />,
    );
    expect(html).toContain("record-5");
    expect(html).not.toContain("record-6");
    expect(html).toContain("Show more");
    expect(html).toContain("Compact");
    expect(html).toContain("Comfortable");
  });
  it("retains header relationships and offers hidden-column disclosure", () => {
    const html = renderToStaticMarkup(
      <DataTable
        columns={columns}
        rows={[{ id: "row-1" }]}
        getRowKey={(r) => r.id}
        ariaLabel="Applications"
      />,
    );
    expect(html).toContain('data-priority="3"');
    expect(html).toContain('data-label="Salary"');
    expect(html).toContain('role="table"');
    expect(html).toContain('headers="');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("More fields");
  });
  it("limits already-cached server pages to six displayed rows without extra fetches", () => {
    const html = renderToStaticMarkup(
      <DataTable
        columns={columns}
        rows={Array.from({ length: 10 }, (_, i) => ({ id: `server-${i}` }))}
        getRowKey={(r) => r.id}
        ariaLabel="Ledger"
        onSort={() => {}}
        onFilterChange={() => {}}
        hasMore
      />,
    );
    expect(html).toContain("server-5");
    expect(html).not.toContain("server-6");
  });
});
