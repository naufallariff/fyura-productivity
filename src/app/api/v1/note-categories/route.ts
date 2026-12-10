import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { createNoteCategoryForUser } from "@/server/modules/notes/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(request, async (userId) =>
    json(await createNoteCategoryForUser(userId, await readBody(request)), 201),
  );
}
