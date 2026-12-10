import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { deleteNoteCategoryForUser } from "@/server/modules/notes/service";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handle(request, async (userId) => {
    const { id } = await context.params;
    return json(await deleteNoteCategoryForUser(userId, id));
  });
}
