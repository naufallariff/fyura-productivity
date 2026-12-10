import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getNotesBootstrap } from "@/server/modules/notes/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getNotesBootstrap(userId)));
}
