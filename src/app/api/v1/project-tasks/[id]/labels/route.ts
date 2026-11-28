import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { listTaskLabels } from "@/server/modules/project-tracker/task-labels";
export const runtime = "nodejs";
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(request, async (userId) =>
    json(await listTaskLabels(userId, (await context.params).id)),
  );
}
