import { cookies } from "next/headers";
import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { PRIVATE_UNLOCK_COOKIE } from "@/server/modules/private-room/pin";
import { getPrivateRoomStatus } from "@/server/modules/private-room/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const token = (await cookies()).get(PRIVATE_UNLOCK_COOKIE)?.value;
    return json(await getPrivateRoomStatus(userId, token));
  });
}
