import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getWeeklyBootstrap } from "@/server/modules/weekly-scheduler/bootstrap";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getWeeklyBootstrap(userId)));
}
