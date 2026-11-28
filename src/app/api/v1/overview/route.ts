import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getOverview } from "@/server/modules/dashboard/overview";
export const runtime = "nodejs";
export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getOverview(userId)));
}
