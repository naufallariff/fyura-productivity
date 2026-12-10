import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { deleteNoteForUser, updateNoteForUser } from "@/server/modules/notes/service";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handle(request, async (userId) => {
    const { id } = await context.params;
    return json(await updateNoteForUser(userId, id, await readBody(request)));
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handle(request, async (userId) => {
    const { id } = await context.params;
    return json(await deleteNoteForUser(userId, id));
  });
}
