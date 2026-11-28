import { handle, queryInput } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getTimeSummary } from "@/server/modules/daily-tracker/summary";
export const runtime = "nodejs";
export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getTimeSummary(userId, queryInput(request))));
}
