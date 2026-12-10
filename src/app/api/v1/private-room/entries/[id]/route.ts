import { cookies } from "next/headers";
import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { PRIVATE_UNLOCK_COOKIE } from "@/server/modules/private-room/pin";
import { deletePrivateEntry, updatePrivateEntry } from "@/server/modules/private-room/service";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  return handle(request, async (userId) => {
    const [jar, params, body] = await Promise.all([cookies(), context.params, readBody(request)]);
    const token = jar.get(PRIVATE_UNLOCK_COOKIE)?.value;
    return json(await updatePrivateEntry(userId, token, params.id, body));
  });
}

export async function DELETE(request: Request, context: Context) {
  return handle(request, async (userId) => {
    const [jar, params] = await Promise.all([cookies(), context.params]);
    const token = jar.get(PRIVATE_UNLOCK_COOKIE)?.value;
    return json(await deletePrivateEntry(userId, token, params.id));
  });
}
