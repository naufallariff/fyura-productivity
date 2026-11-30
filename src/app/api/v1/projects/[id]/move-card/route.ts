import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { moveCard } from "@/server/modules/project-tracker/board-operations";
export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(request, async (userId) =>
    json(await moveCard(userId, (await context.params).id, await readBody(request))),
  );
}
