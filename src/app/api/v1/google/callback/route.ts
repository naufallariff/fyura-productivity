import { NextResponse } from "next/server";
import { handle, queryInput } from "@/server/http/handler";
import { env } from "@/server/config/env";
import { verifyGoogleOAuthState } from "@/server/modules/google/crypto";
import { exchangeGoogleAuthCode } from "@/server/modules/google/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const query = queryInput(request);
    const base = new URL(env.APP_URL).origin;

    if (query.error) {
      return NextResponse.redirect(`${base}/finance?google_error=${encodeURIComponent(query.error)}`);
    }

    if (!query.code || !query.state) {
      return NextResponse.redirect(`${base}/finance?google_error=missing_code`);
    }

    const verified = verifyGoogleOAuthState(query.state, userId);
    if (!verified) {
      return NextResponse.redirect(`${base}/finance?google_error=invalid_state`);
    }

    await exchangeGoogleAuthCode(userId, query.code);
    const sep = verified.returnTo.includes("?") ? "&" : "?";
    return NextResponse.redirect(`${base}${verified.returnTo}${sep}google=connected`);
  });
}
