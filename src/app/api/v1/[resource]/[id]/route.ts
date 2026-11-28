import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { resource } from "@/server/http/resources";
export const runtime = "nodejs";
type Context = { params: Promise<{ resource: string; id: string }> };
export async function GET(request: Request, context: Context) {
  return handle(request, async (userId) => {
    const p = await context.params;
    return json(await resource(p.resource).get(userId, p.id));
  });
}
export async function PATCH(request: Request, context: Context) {
  return handle(request, async (userId) => {
    const p = await context.params;
    return json(await resource(p.resource).update(userId, p.id, await readBody(request)));
  });
}
export async function DELETE(request: Request, context: Context) {
  return handle(request, async (userId) => {
    const p = await context.params;
    return json(await resource(p.resource).remove(userId, p.id));
  });
}
