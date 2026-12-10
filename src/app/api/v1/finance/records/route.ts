import { handle, queryInput } from "@/server/http/handler";
import { json } from "@/server/http/response";
import {
  getFinanceRecordsPage,
  type FinanceLedgerKey,
} from "@/server/modules/finance/service";

export const runtime = "nodejs";

const VALID_LEDGERS = new Set<FinanceLedgerKey>([
  "allRecords",
  "fiatHolding",
  "fixedIncome",
  "equities",
  "crypto",
]);

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const q = queryInput(request);
    const ledger: FinanceLedgerKey = VALID_LEDGERS.has(q.ledger as FinanceLedgerKey)
      ? (q.ledger as FinanceLedgerKey)
      : "allRecords";
    const page = Math.max(1, Number.parseInt(q.page || "1", 10) || 1);
    const pageSize = Math.max(10, Math.min(100, Number.parseInt(q.pageSize || "25", 10) || 25));
    const sortDir = q.sortDir === "asc" ? "asc" : "desc";
    const sortBy = q.sortBy || undefined;

    const reserved = new Set(["ledger", "page", "pageSize", "sortBy", "sortDir"]);
    const filters: Record<string, string> = {};
    for (const [k, v] of Object.entries(q)) {
      if (!reserved.has(k) && v.trim()) {
        filters[k] = v;
      }
    }

    return json(
      await getFinanceRecordsPage(userId, {
        ledger,
        page,
        pageSize,
        sortBy,
        sortDir,
        filters,
      }),
    );
  });
}
