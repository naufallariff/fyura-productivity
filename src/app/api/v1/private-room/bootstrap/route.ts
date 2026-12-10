import { cookies } from "next/headers";
import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getAccount } from "@/server/modules/user/service";
import { PRIVATE_UNLOCK_COOKIE } from "@/server/modules/private-room/pin";
import { getPrivateRoomBootstrap } from "@/server/modules/private-room/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const [jar, account] = await Promise.all([cookies(), getAccount(userId)]);
    const token = jar.get(PRIVATE_UNLOCK_COOKIE)?.value;
    return json(await getPrivateRoomBootstrap(userId, account.profile.timezone, token));
  });
}
