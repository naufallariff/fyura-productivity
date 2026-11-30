import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getProfile, updateProfile } from "@/server/modules/user/service";
export const runtime = "nodejs";
export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getProfile(userId)));
}
export async function PATCH(request: Request) {
  return handle(request, async (userId) =>
    json(await updateProfile(userId, await readBody(request))),
  );
}
