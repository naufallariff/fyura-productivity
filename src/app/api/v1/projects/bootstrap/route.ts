import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getProjectsBootstrap } from "@/server/modules/project-tracker/bootstrap";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getProjectsBootstrap(userId)));
}
