import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { moveColumn } from "@/server/modules/project-tracker/board-operations";
export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(request, async (userId) =>
    json(await moveColumn(userId, (await context.params).id, await readBody(request))),
  );
}
