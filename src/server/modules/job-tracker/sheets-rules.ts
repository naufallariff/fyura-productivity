export type SyncKind = "applications" | "statuses" | "events";
export interface SyncRecord {
  kind: SyncKind;
  id: string;
  values: Record<string, unknown>;
  row?: number;
  assignedId?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
export interface SyncPlan {
  pull: SyncRecord[];
  push: SyncRecord[];
  conflicts: string[];
  baseline: Record<string, string>;
}
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { applicationsCreate, statusCreate } from "./schemas";
import { uuid, instant } from "@/server/core/validation";
import { DomainError } from "@/server/core/errors";

export const keyOf = (record: SyncRecord) => `${record.kind}:${record.id}`;
export function assertSyncReady(
  lastAttempt: number | null,
  leaseUntil: number | null,
  now: number,
): void {
  if (leaseUntil && leaseUntil > now)
    throw new DomainError("CONFLICT", "A Job Sheets sync is already in progress.");
  if (lastAttempt !== null && now - lastAttempt < 60000)
    throw new DomainError(
      "RATE_LIMITED",
      `Wait ${Math.ceil((60000 - now + lastAttempt) / 1000)}s before syncing again.`,
    );
}
export const APP_FIELDS = [
  "company",
  "role",
  "status",
  "workArrangement",
  "location",
  "listingUrl",
  "descriptionArchiveUrl",
  "cvVersion",
  "expectedSalary",
  "appliedOn",
  "followUpOn",
  "recruiterName",
  "recruiterContact",
  "notes",
  "postMortem",
  "archivedAt",
] as const;
export const EVENT_FIELDS = [
  "applicationId",
  "kind",
  "occurredAt",
  "fromStatus",
  "toStatus",
  "notes",
] as const;
export function fingerprint(record: SyncRecord): string {
  return createHash("sha256")
    .update(
      JSON.stringify(
        Object.fromEntries(
          Object.keys(record.values)
            .sort()
            .map((key) => [key, record.values[key] ?? null]),
        ),
      ),
    )
    .digest("hex");
}
export function reconcile(
  local: SyncRecord[],
  remote: SyncRecord[],
  base: Record<string, string>,
  resolutions: Record<string, "app" | "sheet"> = {},
): SyncPlan {
  const a = new Map(local.map((row) => [keyOf(row), row])),
    b = new Map(remote.map((row) => [keyOf(row), row]));
  const plan: SyncPlan = { pull: [], push: [], conflicts: [], baseline: { ...base } };
  for (const key of new Set([...a.keys(), ...b.keys(), ...Object.keys(base)])) {
    const left = a.get(key),
      right = b.get(key),
      old = base[key];
    if (!left && !right) {
      delete plan.baseline[key];
      continue;
    }
    const lh = left ? fingerprint(left) : null,
      rh = right ? fingerprint(right) : null;
    if (lh === rh) {
      plan.baseline[key] = lh!;
      continue;
    }
    if (resolutions[key]) {
      const selected = resolutions[key] === "app" ? left : right;
      if (!selected)
        throw new DomainError(
          "CONFLICT",
          "The selected conflict side no longer exists. Refresh sync status.",
        );
      if (resolutions[key] === "app")
        plan.push.push({ ...selected, ...(right?.row ? { row: right.row } : {}) });
      else {
        plan.pull.push(selected);
        if (selected.assignedId) plan.push.push(selected);
      }
      plan.baseline[key] = fingerprint(selected);
      continue;
    }
    if (old && (!left || !right)) {
      plan.conflicts.push(key);
      continue;
    }
    if (!old && left && right) {
      plan.conflicts.push(key);
      continue;
    }
    if (right && (!left || lh === old)) {
      plan.pull.push(right);
      if (right.assignedId) plan.push.push(right);
      plan.baseline[key] = rh!;
    } else if (left && (!right || rh === old)) {
      plan.push.push({ ...left, ...(right?.row ? { row: right.row } : {}) });
      plan.baseline[key] = lh!;
    } else plan.conflicts.push(key);
  }
  return plan;
}

const reject = (message: string): never => {
  throw new DomainError("VALIDATION_FAILED", message);
};
const cell = (value: unknown) =>
  value == null || String(value).trim() === "" ? null : String(value).trim();
function dateCell(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value))
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000)
      .toISOString()
      .slice(0, 10);
  const text = String(value).trim();
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(text) ||
    !Number.isFinite(Date.parse(text)) ||
    new Date(text).toISOString().slice(0, 10) !== text
  )
    reject("Use ISO dates (YYYY-MM-DD) or native Sheets dates.");
  return text;
}
function timeCell(value: unknown): string | null {
  if (value == null || value === "") return null;
  const text =
    typeof value === "number"
      ? new Date(Date.UTC(1899, 11, 30) + value * 86400000).toISOString()
      : String(value).trim();
  const parsed = instant.safeParse(text);
  if (!parsed.success) reject("Use an ISO timestamp with timezone.");
  return new Date(text).toISOString();
}
const eventSchema = z
  .object({
    applicationId: uuid,
    kind: z.enum(["NOTE", "APPLICATION_SUBMITTED", "STATUS_CHANGED", "FOLLOW_UP"]),
    occurredAt: instant,
    fromStatus: z.string().min(1).max(80).nullable(),
    toStatus: z.string().min(1).max(80).nullable(),
    notes: z.string().max(10000).nullable(),
  })
  .strict()
  .refine(
    (row) =>
      row.kind !== "STATUS_CHANGED" || (row.toStatus !== null && row.toStatus !== row.fromStatus),
    "Invalid status history",
  );
export function parseWorkbook(ranges: unknown[][][]): SyncRecord[] {
  if (ranges.length !== 3) reject("Three Job tabs are required.");
  const expected = [APP_HEADERS, MASTER_HEADERS, EVENT_HEADERS];
  for (const [i, header] of expected.entries()) {
    if (header.some((name, col) => String(ranges[i]?.[0]?.[col] ?? "").trim() !== name))
      reject(`Unexpected header in ${SHEET_TABS[i]}.`);
    if ((ranges[i]?.length ?? 0) > 5001) reject("Job sync supports at most 5000 rows per tab.");
  }
  const result: SyncRecord[] = [];
  const ids = new Set<string>();
  const add = (row: SyncRecord) => {
    const key = keyOf(row);
    if (ids.has(key)) reject(`Duplicate Job row ID/name: ${key}`);
    ids.add(key);
    result.push(row);
  };
  for (const [offset, row] of ranges[1]!.slice(1).entries()) {
    if (!row.slice(0, 3).some((v) => cell(v) !== null)) continue;
    const parsed = statusCreate.safeParse({
      name: cell(row[0]),
      outcome: cell(row[1]) ?? "open",
      position: Number(row[2] ?? offset),
    });
    if (!parsed.success) reject(`Invalid status master row ${offset + 2}.`);
    add({ kind: "statuses", id: parsed.data!.name, values: parsed.data!, row: offset + 2 });
  }
  const statuses = new Set(result.map((r) => r.id));
  for (const [offset, row] of ranges[0]!.slice(1).entries()) {
    if (!row.some((v) => cell(v) !== null)) continue;
    const values = Object.fromEntries(
      APP_FIELDS.map((key, index) => [
        key,
        key === "appliedOn" || key === "followUpOn"
          ? dateCell(row[index + 1])
          : key === "archivedAt"
            ? timeCell(row[index + 1])
            : cell(row[index + 1]),
      ]),
    );
    for (const key of ["company", "role", "status"]) if (values[key] === null) values[key] = "-";
    const parsed = applicationsCreate.safeParse(values);
    if (!parsed.success)
      reject(`Invalid application row ${offset + 2}; check fields, URLs and dates.`);
    if (!statuses.has(String(parsed.data!.status)))
      reject(`Application row ${offset + 2} uses an unknown status.`);
    const id = cell(row[0]) ?? randomUUID();
    if (!uuid.safeParse(id).success) reject("Invalid application ID.");
    add({
      kind: "applications",
      id,
      values: JSON.parse(JSON.stringify(parsed.data)),
      row: offset + 2,
      assignedId: !cell(row[0]),
      ...(row[17] ? { createdAt: timeCell(row[17])! } : {}),
      ...(row[18] ? { updatedAt: timeCell(row[18])! } : {}),
    });
  }
  const applications = new Set(result.filter((r) => r.kind === "applications").map((r) => r.id));
  for (const [offset, row] of ranges[2]!.slice(1).entries()) {
    if (!row.some((v) => cell(v) !== null)) continue;
    const values = Object.fromEntries(
      EVENT_FIELDS.map((key, index) => [
        key,
        key === "occurredAt" ? timeCell(row[index + 1]) : cell(row[index + 1]),
      ]),
    );
    const parsed = eventSchema.safeParse(values);
    if (!parsed.success) reject(`Invalid history row ${offset + 2}.`);
    if (!applications.has(String(values.applicationId)))
      reject(`History row ${offset + 2} has an unknown application ID.`);
    const id = cell(row[0]) ?? randomUUID();
    if (!uuid.safeParse(id).success) reject("Invalid event ID.");
    add({
      kind: "events",
      id,
      values: JSON.parse(JSON.stringify(parsed.data)),
      row: offset + 2,
      assignedId: !cell(row[0]),
      ...(row[7] ? { createdAt: timeCell(row[7])! } : {}),
    });
  }
  return result;
}

export const SHEET_TABS = ["Job Applications", "Job Master Data", "Job History"] as const;
export function rowValues(record: SyncRecord): unknown[] {
  if (record.kind === "statuses")
    return [record.values.name, record.values.outcome, record.values.position];
  if (record.kind === "applications")
    return [
      record.id,
      ...APP_FIELDS.map((key) => record.values[key] ?? ""),
      record.createdAt ?? "",
      record.updatedAt ?? "",
    ];
  return [
    record.id,
    ...EVENT_FIELDS.map((key) => record.values[key] ?? ""),
    record.createdAt ?? "",
  ];
}
export const APP_HEADERS = [
  "Application ID",
  "Company",
  "Role",
  "Status",
  "Work Arrangement",
  "Location",
  "Job Listing URL",
  "Description Archive URL",
  "CV Version",
  "Expected Salary",
  "Applied On",
  "Follow Up On",
  "Recruiter Name",
  "Recruiter Contact",
  "Notes",
  "Post Mortem",
  "Archived At",
  "Created At",
  "Updated At",
];
export const MASTER_HEADERS = [
  "Status",
  "Status Outcome",
  "Status Order",
  "Work Arrangement",
  "CV Version",
  "Event Kind",
  "Outcome",
];
export const EVENT_HEADERS = [
  "Event ID",
  "Application ID",
  "Event Kind",
  "Occurred At",
  "From Status",
  "To Status",
  "Notes",
  "Created At",
  "Updated At",
];
