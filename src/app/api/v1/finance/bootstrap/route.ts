import { handle, queryInput } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getFinanceBootstrap } from "@/server/modules/finance/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const query = queryInput(request);
    return json(
      await getFinanceBootstrap(
        userId,
        {
          month: query.month || "all",
          year: query.year || "all",
          wallet: query.wallet || "all",
        },
        query.refreshMarket === "1",
      ),
    );
  });
}
