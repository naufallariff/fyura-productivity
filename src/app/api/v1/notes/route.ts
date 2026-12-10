import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { createNoteForUser } from "@/server/modules/notes/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(request, async (userId) =>
    json(await createNoteForUser(userId, await readBody(request)), 201),
  );
}
