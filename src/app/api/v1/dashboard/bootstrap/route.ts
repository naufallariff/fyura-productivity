import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getDashboardBootstrap } from "@/server/modules/dashboard/bootstrap";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getDashboardBootstrap(userId)));
}
