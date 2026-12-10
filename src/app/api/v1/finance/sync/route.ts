import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { syncFinanceFromGoogle } from "@/server/modules/finance/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(request, async (userId) => json(await syncFinanceFromGoogle(userId)));
}
