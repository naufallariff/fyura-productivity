import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { withUser } from "@/server/db/tx";
import { DomainError } from "@/server/core/errors";
import { parse } from "@/server/core/validation";
import {
  getGoogleConnectionStatus,
  getValidGoogleAccessToken,
  getGoogleCallbackUrl,
} from "../google/service";
import * as repository from "./sheets-repository";
import { assertSyncReady, keyOf, parseWorkbook, reconcile } from "./sheets-rules";
import { createJobSheetsTransport, JOB_SPREADSHEET_ID } from "./sheets-transport";

const WRITE_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const syncInput = z
  .object({
    resolutions: z
      .record(z.string().max(200), z.enum(["app", "sheet"]))
      .refine((value) => Object.keys(value).length <= 100)
      .default({}),
  })
  .strict();
export async function getJobSheetStatus(userId: string) {
  const [state, google] = await Promise.all([
    withUser(userId, (tx) => repository.findState(tx, userId)),
    getGoogleConnectionStatus(userId),
  ]);
  return {
    enabled: state?.enabled ?? false,
    writeAccess: google.connected && google.scopes.includes(WRITE_SCOPE),
    spreadsheetId: JOB_SPREADSHEET_ID,
    appOrigin: new URL(getGoogleCallbackUrl()).origin,
    lastSyncedAt: state?.lastSyncedAt?.toISOString() ?? null,
    lastAttemptAt: state?.lastAttemptAt?.toISOString() ?? null,
    conflicts: state?.conflicts ?? [],
  };
}
export async function configureJobSheets(userId: string, input: unknown) {
  const { enabled } = parse(z.object({ enabled: z.boolean() }).strict(), input);
  if (enabled) {
    const google = await getGoogleConnectionStatus(userId);
    if (!google.connected || !google.scopes.includes(WRITE_SCOPE))
      throw new DomainError(
        "UNAUTHORIZED",
        "Reconnect Google with Job Sheets write access before linking.",
      );
  }
  await withUser(userId, async (tx) => {
    const state = await repository.findState(tx, userId, true);
    if (state?.leaseUntil && state.leaseUntil.getTime() > Date.now())
      throw new DomainError("CONFLICT", "A Job Sheets sync is in progress.");
    await repository.setEnabled(tx, userId, enabled, JOB_SPREADSHEET_ID);
  });
  return getJobSheetStatus(userId);
}
export async function syncJobSheets(userId: string, input: unknown = {}) {
  const { resolutions } = parse(syncInput, input);
  const google = await getGoogleConnectionStatus(userId);
  if (!google.connected || !google.scopes.includes(WRITE_SCOPE))
    throw new DomainError(
      "UNAUTHORIZED",
      "Reconnect Google with Job Sheets write access before syncing.",
    );
  const leaseToken = randomUUID();
  await withUser(userId, async (tx) => {
    const state = await repository.findState(tx, userId, true);
    if (!state?.enabled)
      throw new DomainError("VALIDATION_FAILED", "Link Job Sheets before syncing.");
    const now = Date.now();
    assertSyncReady(
      state.lastAttemptAt?.getTime() ?? null,
      state.leaseUntil?.getTime() ?? null,
      now,
    );
    await repository.updateState(tx, userId, {
      leaseToken,
      leaseUntil: new Date(now + 180000),
      lastAttemptAt: new Date(now),
    });
  });
  try {
    const token = await getValidGoogleAccessToken(userId);
    const sheets = createJobSheetsTransport(token);
    return await withUser(userId, async (tx) => {
      const state = await repository.findState(tx, userId, true);
      if (!state?.enabled || state.leaseToken !== leaseToken)
        throw new DomainError(
          "CONFLICT",
          "Job Sheets configuration changed. Refresh and sync again.",
        );
      const local = await repository.readLocked(tx, userId);
      const capacity = await sheets.metadata();
      const ranges = await sheets.read();
      const remote = parseWorkbook(ranges);
      const allowed = new Set([...local, ...remote].map(keyOf));
      if (Object.keys(resolutions).some((key) => !allowed.has(key)))
        throw new DomainError(
          "CONFLICT",
          "A conflict target is no longer available. Refresh sync status.",
        );
      const plan = reconcile(local, remote, state.baseline, resolutions);
      if (plan.push.length || plan.pull.length) {
        const preflight = await sheets.read();
        if (JSON.stringify(preflight) !== JSON.stringify(ranges))
          throw new DomainError(
            "CONFLICT",
            "Job Sheets changed during sync. No changes were written; sync again after the cooldown.",
          );
        await repository.applyPull(tx, userId, plan.pull);
        const fresh = plan.pull.length ? await repository.readLocked(tx, userId) : local;
        const pushed = plan.push.map((row) => ({
          ...(fresh.find((item) => keyOf(item) === keyOf(row)) ?? row),
          ...(row.row ? { row: row.row } : {}),
        }));
        await sheets.write(
          pushed,
          remote,
          ranges.map((rows) => rows.length),
          capacity,
        );
      }
      const conflicts = plan.conflicts.map((key) => {
        const app = local.find((row) => keyOf(row) === key),
          sheet = remote.find((row) => keyOf(row) === key),
          row = app ?? sheet;
        const label = String(
          row?.values.company ??
            row?.values.name ??
            (row?.kind === "events" ? "Application history" : row?.id) ??
            key,
        );
        const changes = [
          ...new Set([...Object.keys(app?.values ?? {}), ...Object.keys(sheet?.values ?? {})]),
        ]
          .filter(
            (field) =>
              JSON.stringify(app?.values[field] ?? null) !==
              JSON.stringify(sheet?.values[field] ?? null),
          )
          .map((field) => ({
            field,
            app: String(app?.values[field] ?? "(empty)"),
            sheet: String(sheet?.values[field] ?? "(empty)"),
          }));
        return { key, label, app: !!app, sheet: !!sheet, changes };
      });
      const lastSyncedAt = new Date();
      await repository.updateState(
        tx,
        userId,
        { baseline: plan.baseline, conflicts, lastSyncedAt, leaseToken: null, leaseUntil: null },
        leaseToken,
      );
      return {
        pulled: plan.pull.length,
        pushed: plan.push.length,
        conflicts,
        lastSyncedAt: lastSyncedAt.toISOString(),
      };
    });
  } finally {
    await withUser(userId, (tx) =>
      repository.updateState(tx, userId, { leaseToken: null, leaseUntil: null }, leaseToken),
    );
  }
}
