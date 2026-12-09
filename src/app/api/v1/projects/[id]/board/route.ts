import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { parse, uuid } from "@/server/core/validation";
import { getProjectBoardBootstrap } from "@/server/modules/project-tracker/bootstrap";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  return handle(request, async (userId) => {
    const projectId = parse(uuid, (await context.params).id);
    return json(await getProjectBoardBootstrap(userId, projectId));
  });
}
