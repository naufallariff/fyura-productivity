import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getPreferences, savePreferences } from "@/server/modules/user/service";
export const runtime = "nodejs";
export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getPreferences(userId)));
}
export async function PATCH(request: Request) {
  return handle(request, async (userId) =>
    json(await savePreferences(userId, await readBody(request))),
  );
}
