import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { assignTaskLabel, removeTaskLabel } from "@/server/modules/project-tracker/task-labels";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string; labelId: string }> };
export async function PUT(request: Request, context: Context) {
  return handle(request, async (userId) => {
    const p = await context.params;
    return json(await assignTaskLabel(userId, p.id, p.labelId));
  });
}
export async function DELETE(request: Request, context: Context) {
  return handle(request, async (userId) => {
    const p = await context.params;
    return json(await removeTaskLabel(userId, p.id, p.labelId));
  });
}
