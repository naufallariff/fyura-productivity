import { describe, expect, it } from "vitest";
import {
  APP_HEADERS,
  MASTER_HEADERS,
  EVENT_HEADERS,
  fingerprint,
  reconcile,
  parseWorkbook,
  assertSyncReady,
  type SyncRecord,
} from "../src/server/modules/job-tracker/sheets-rules";
import { resolveGoogleScopes } from "../src/server/modules/google/scopes";
const id = "00000000-0000-4000-8000-000000000001";
const record = (company: string): SyncRecord => ({ kind: "applications", id, values: { company } });
describe("Three-way Job Sheets reconciliation", () => {
  it("enforces cooldown and an in-flight lease before making Google calls", () => {
    expect(() => assertSyncReady(1000, null, 2000)).toThrow(/wait/i);
    expect(() => assertSyncReady(null, 90000, 1000)).toThrow(/progress/i);
    expect(() => assertSyncReady(1000, null, 61000)).not.toThrow();
  });
  it("converges equal records and ignores timestamps", () => {
    const a = record("A"),
      b = { ...record("A"), updatedAt: "2026-12-13T10:00:00Z" };
    expect(fingerprint(a)).toBe(fingerprint(b));
    expect(reconcile([a], [b], {})).toMatchObject({ pull: [], push: [], conflicts: [] });
  });
  it("propagates one-sided changes and rejects divergent edits", () => {
    const base = { ["applications:" + id]: fingerprint(record("A")) };
    expect(reconcile([record("B")], [record("A")], base).push).toHaveLength(1);
    expect(reconcile([record("A")], [record("B")], base).pull).toHaveLength(1);
    expect(reconcile([record("B")], [record("C")], base).conflicts).toEqual(["applications:" + id]);
  });
  it("treats row removals and differing first-link records as conflicts", () => {
    const base = { ["applications:" + id]: fingerprint(record("A")) };
    expect(reconcile([record("A")], [], base).conflicts).toHaveLength(1);
    expect(reconcile([], [], base).baseline).not.toHaveProperty("applications:" + id);
    expect(reconcile([record("A")], [record("B")], {}).conflicts).toHaveLength(1);
  });
  it("resolves a divergent edit only toward the explicit chosen side", () => {
    const key = "applications:" + id,
      base = { [key]: fingerprint(record("A")) };
    expect(
      reconcile([record("B")], [record("C")], base, { [key]: "sheet" }).pull[0]?.values.company,
    ).toBe("C");
    expect(() => reconcile([], [record("C")], base, { [key]: "app" })).toThrow();
  });
});
describe("Workbook import boundary", () => {
  const app: unknown[] = [
    id,
    "Example",
    "Analyst",
    "Applied",
    "Remote",
    "Global",
    "https://example.com",
    null,
    "CV General",
    "$5/hr",
    "2026-03-09",
  ];
  const workbook = (rows: unknown[][]) => [
    [APP_HEADERS, ...rows],
    [MASTER_HEADERS, ["Applied", "open", 1]],
    [EVENT_HEADERS],
  ];
  it("validates application fields and reads only status master columns", () => {
    const result = parseWorkbook(workbook([app]));
    expect(result.find((r) => r.kind === "applications")?.values.appliedOn).toBe("2026-03-09");
    expect(result.find((r) => r.kind === "statuses")?.values).toEqual({
      name: "Applied",
      outcome: "open",
      position: 1,
    });
  });
  it("assigns missing IDs and normalizes real Sheets serial dates", () => {
    const row = [...app];
    row[0] = "";
    row[10] = 46090;
    const result = parseWorkbook(workbook([row])).find((r) => r.kind === "applications")!;
    expect(result.id).toMatch(/^[a-f0-9-]{36}$/);
    expect(result.assignedId).toBe(true);
    expect(result.values.appliedOn).toMatch(/^2026-/);
  });
  it("serializes validated timestamps consistently for DB persistence and retry comparison", () => {
    const row = [...app];
    row[16] = "2026-12-13T00:00:00Z";
    expect(
      parseWorkbook(workbook([row])).find((r) => r.kind === "applications")?.values.archivedAt,
    ).toBe("2026-12-13T00:00:00.000Z");
  });
  it("rejects duplicate IDs, ambiguous dates, unsafe links and invalid headers", () => {
    expect(() => parseWorkbook(workbook([app, app]))).toThrow(/duplicate/i);
    expect(() => parseWorkbook(workbook([[...app.slice(0, 10), "03/09/26"]]))).toThrow();
    const unsafe = [...app];
    unsafe[6] = "javascript:alert(1)";
    expect(() => parseWorkbook(workbook([unsafe]))).toThrow();
    expect(() => parseWorkbook([[["wrong"]], ...workbook([]).slice(1)])).toThrow(/header/i);
  });
  it("rejects orphan history and unknown statuses", () => {
    const w = workbook([app]);
    w[2]!.push([
      "00000000-0000-4000-8000-000000000002",
      "00000000-0000-4000-8000-000000000003",
      "NOTE",
      "2026-12-13T00:00:00Z",
    ]);
    expect(() => parseWorkbook(w)).toThrow(/application/i);
    const missing = [...app];
    missing[3] = "Unconfigured";
    expect(() => parseWorkbook(workbook([missing]))).toThrow(/status/i);
  });
});
it("requests Sheets write consent separately from Finance read-only", () => {
  expect(resolveGoogleScopes(["jobSheets"])).toContain(
    "https://www.googleapis.com/auth/spreadsheets",
  );
  expect(resolveGoogleScopes(["sheets"])).not.toContain(
    "https://www.googleapis.com/auth/spreadsheets",
  );
});
