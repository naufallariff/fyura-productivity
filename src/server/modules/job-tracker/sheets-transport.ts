import { DomainError } from "@/server/core/errors";
import { SHEET_TABS, type SyncRecord, rowValues } from "./sheets-rules";

export const JOB_SPREADSHEET_ID = "16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ";
export const JOB_SHEET_IDS = [495146129, 454698186, 1436410341];
const columns = [19, 7, 9];
export function createJobSheetsTransport(token: string, fetcher: typeof fetch = fetch) {
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${JOB_SPREADSHEET_ID}`;
  let gridRows = [1000, 1000, 1000];
  async function request(path: string, body?: unknown, write = false) {
    const response = await fetcher(base + path, {
      method: body ? "POST" : "GET",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
      headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      let statusLabel = `HTTP ${response.status}`;
      let hint = "";
      let googleStatus: string | undefined;
      let rawMessage: string | undefined;
      try {
        const errorBody = (await response.json()) as {
          error?: { status?: unknown; message?: unknown };
        };
        const code = errorBody?.error?.status;
        if (typeof code === "string" && /^[A-Z_]{3,40}$/.test(code)) {
          googleStatus = code;
          statusLabel = `HTTP ${response.status} ${code}`;
        }
        if (typeof errorBody?.error?.message === "string") {
          rawMessage = errorBody.error.message.slice(0, 300);
          if (/exceeds grid limits/i.test(rawMessage)) hint = " · grid limit exceeded";
          else if (/protected/i.test(rawMessage)) hint = " · protected cell or range";
          else if (/data validation/i.test(rawMessage)) hint = " · data validation rejected";
          else if (/invalid value at/i.test(rawMessage)) hint = " · invalid request field";
          else if (/unable to parse range/i.test(rawMessage)) hint = " · invalid range";
          else if (/range.*exceed/i.test(rawMessage)) hint = " · values exceed matched range";
        }
      } catch {
        // Ignore non-JSON or empty error bodies
      }
      console.error("[job-sheets] Google API error", {
        path,
        write,
        status: response.status,
        googleStatus,
        hint: hint || undefined,
      });
      throw new DomainError(
        response.status === 401 || response.status === 403
          ? "UNAUTHORIZED"
          : response.status === 429
            ? "RATE_LIMITED"
            : "SERVICE_UNAVAILABLE",
        write
          ? `Sheets write was not confirmed (${statusLabel}${hint}). Reconcile with Sync again before retrying any changes.`
          : `Could not read Job Sheets (${statusLabel}${hint}). Check Google access and try syncing later.`,
      );
    }
    return response.json();
  }
  return {
    async metadata(): Promise<number[]> {
      const result = (await request(
        "?fields=sheets.properties(sheetId,title,gridProperties(rowCount,columnCount))",
      )) as {
        sheets?: {
          properties?: {
            sheetId?: number;
            title?: string;
            gridProperties?: { rowCount?: number; columnCount?: number };
          };
        }[];
      };
      const minCols = [19, 3, 8];
      gridRows = SHEET_TABS.map((title, index) => {
        const tab = result.sheets?.find(
          (s) => s.properties?.sheetId === JOB_SHEET_IDS[index],
        )?.properties;
        if (tab?.title !== title)
          throw new DomainError(
            "VALIDATION_FAILED",
            `Expected ${title} at the configured Job tab ID. Other tabs were not changed.`,
          );
        const rows = tab.gridProperties?.rowCount ?? 1000;
        if (rows > 5001)
          throw new DomainError(
            "VALIDATION_FAILED",
            `${title} supports a grid of at most 5000 data rows plus its header. Reduce empty rows or split the data before syncing.`,
          );
        const cols = tab.gridProperties?.columnCount;
        if (typeof cols === "number" && cols < minCols[index]!)
          throw new DomainError(
            "VALIDATION_FAILED",
            `${title} needs at least ${minCols[index]} columns to sync. Add columns before syncing.`,
          );
        return rows;
      });
      return gridRows;
    },
    async read(): Promise<unknown[][][]> {
      const query = {
        valueRenderOption: "UNFORMATTED_VALUE",
        dateTimeRenderOption: "SERIAL_NUMBER",
        dataFilters: JOB_SHEET_IDS.map((sheetId, index) => ({
          gridRange: {
            sheetId,
            startRowIndex: 0,
            endRowIndex: Math.min(gridRows[index]!, 5001),
            startColumnIndex: 0,
            endColumnIndex: columns[index],
          },
        })),
      };
      const result = (await request("/values:batchGetByDataFilter", query)) as {
        valueRanges?: {
          dataFilters?: { gridRange?: { sheetId?: number } }[];
          valueRange?: { values?: unknown[][] };
        }[];
      };
      if (result.valueRanges?.length !== 3)
        throw new DomainError("VALIDATION_FAILED", "Three Job tab ranges are required.");
      return JOB_SHEET_IDS.map((sheetId) => {
        const matches = result.valueRanges!.filter((range) =>
          range.dataFilters?.some((filter) => filter.gridRange?.sheetId === sheetId),
        );
        if (matches.length !== 1)
          throw new DomainError(
            "VALIDATION_FAILED",
            "Job sheet ID did not match the requested range.",
          );
        return matches[0]!.valueRange?.values ?? [];
      });
    },
    async write(
      records: SyncRecord[],
      remote: SyncRecord[],
      lengths: number[],
      capacity: number[],
    ) {
      if (!records.length) return;
      const next = lengths.map((size) => size + 1);
      const data = records.map((record) => {
        const index = record.kind === "applications" ? 0 : record.kind === "statuses" ? 1 : 2;
        const row =
          record.row ??
          remote.find((item) => item.kind === record.kind && item.id === record.id)?.row ??
          next[index]!++;
        if (row < 2 || row > capacity[index]! || row > 5001)
          throw new DomainError(
            "VALIDATION_FAILED",
            `Add empty rows to ${SHEET_TABS[index]} before syncing more records.`,
          );
        const end = index === 0 ? 19 : index === 1 ? 3 : 8;
        return {
          dataFilter: {
            gridRange: {
              sheetId: JOB_SHEET_IDS[index],
              startRowIndex: row - 1,
              endRowIndex: row,
              startColumnIndex: 0,
              endColumnIndex: end,
            },
          },
          majorDimension: "ROWS",
          values: [rowValues(record)],
        };
      });
      if (JSON.stringify(data).length > 1500000)
        throw new DomainError("VALIDATION_FAILED", "Too many Job changes for one sync batch.");
      try {
        await request("/values:batchUpdateByDataFilter", { valueInputOption: "RAW", data }, true);
      } catch (error) {
        if (error instanceof DomainError) throw error;
        throw new DomainError(
          "SERVICE_UNAVAILABLE",
          "Sheets write result is uncertain. Use Sync again to reconcile; no write was retried.",
        );
      }
    },
  };
}
