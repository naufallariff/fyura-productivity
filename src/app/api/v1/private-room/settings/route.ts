import { cookies } from "next/headers";
import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getAccount } from "@/server/modules/user/service";
import { PRIVATE_UNLOCK_COOKIE } from "@/server/modules/private-room/pin";
import { updatePrivateSettings } from "@/server/modules/private-room/service";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  return handle(request, async (userId) => {
    const [jar, account, body] = await Promise.all([
      cookies(),
      getAccount(userId),
      readBody(request),
    ]);
    const token = jar.get(PRIVATE_UNLOCK_COOKIE)?.value;
    return json(await updatePrivateSettings(userId, token, body, account.profile.timezone));
  });
}
