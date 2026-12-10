import { cookies } from "next/headers";
import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { PRIVATE_UNLOCK_COOKIE } from "@/server/modules/private-room/pin";
import { createPrivateEntry } from "@/server/modules/private-room/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(request, async (userId) => {
    const token = (await cookies()).get(PRIVATE_UNLOCK_COOKIE)?.value;
    return json(await createPrivateEntry(userId, token, await readBody(request)), 201);
  });
}
