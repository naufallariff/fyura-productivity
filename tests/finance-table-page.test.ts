import { expect, it, vi } from "vitest";
const query = vi.hoisted(() => vi.fn(async (_user: string, input: unknown) => input));
vi.mock("../src/server/http/handler", () => ({
  handle: async (_request: Request, fn: (user: string) => unknown) => fn("synthetic-owner"),
  queryInput: (request: Request) => Object.fromEntries(new URL(request.url).searchParams),
}));
vi.mock("../src/server/modules/finance/service", () => ({ getFinanceRecordsPage: query }));
import { GET } from "../src/app/api/v1/finance/records/route";
it("honors the six-row adaptive table batch instead of coercing it to ten", async () => {
  await GET(new Request("http://localhost/api/v1/finance/records?ledger=allRecords&pageSize=6"));
  expect(query).toHaveBeenCalledWith("synthetic-owner", expect.objectContaining({ pageSize: 6 }));
});
