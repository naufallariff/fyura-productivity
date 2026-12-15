import { NextResponse } from "next/server";
import { handle, queryInput } from "@/server/http/handler";
import { buildGoogleConnectUrl } from "@/server/modules/google/service";
import type { GoogleFeatureKey } from "@/server/modules/google/scopes";

export const runtime = "nodejs";

const ALLOWED_FEATURES = new Set<GoogleFeatureKey>(["sheets", "jobSheets", "calendar", "gmail"]);

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const query = queryInput(request);
    const rawFeatures = (query.features || "sheets")
      .split(",")
      .map((s) => s.trim())
      .filter((s): s is GoogleFeatureKey => ALLOWED_FEATURES.has(s as GoogleFeatureKey));
    const features: GoogleFeatureKey[] = rawFeatures.length ? rawFeatures : ["sheets"];
    const returnTo = query.returnTo || "/finance";
    const url = buildGoogleConnectUrl(userId, features, returnTo);
    return NextResponse.redirect(url);
  });
}
