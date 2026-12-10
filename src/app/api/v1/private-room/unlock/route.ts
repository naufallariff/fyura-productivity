import { NextResponse } from "next/server";
import { env } from "@/server/config/env";
import { handle, readBody } from "@/server/http/handler";
import { PRIVATE_UNLOCK_COOKIE, UNLOCK_TTL_MS } from "@/server/modules/private-room/pin";
import { setupOrUnlockPrivateRoom } from "@/server/modules/private-room/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(request, async (userId) => {
    const result = await setupOrUnlockPrivateRoom(userId, await readBody(request));
    const response = NextResponse.json(
      {
        data: {
          locked: result.locked,
          pinConfigured: result.pinConfigured,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
    const secure = env.APP_URL.startsWith("https://");
    if (result.token) {
      response.cookies.set(PRIVATE_UNLOCK_COOKIE, result.token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure,
        maxAge: Math.floor(UNLOCK_TTL_MS / 1000),
      });
    } else {
      response.cookies.set(PRIVATE_UNLOCK_COOKIE, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure,
        maxAge: 0,
      });
    }
    return response;
  });
}
