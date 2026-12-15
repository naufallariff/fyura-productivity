export type GoogleFeatureKey = "sheets" | "jobSheets" | "calendar" | "gmail";

export const GOOGLE_FEATURE_SCOPES: Record<GoogleFeatureKey, string[]> = {
  sheets: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  jobSheets: ["https://www.googleapis.com/auth/spreadsheets"],
  calendar: ["https://www.googleapis.com/auth/calendar"],
  gmail: [
    "https://www.googleapis.com/auth/gmail.modify",
    "https://www.googleapis.com/auth/gmail.send",
  ],
};

export const GOOGLE_BASE_SCOPES = ["openid", "https://www.googleapis.com/auth/userinfo.email"];

export function resolveGoogleScopes(features: GoogleFeatureKey[]): string[] {
  const set = new Set<string>(GOOGLE_BASE_SCOPES);
  for (const feature of features) {
    for (const scope of GOOGLE_FEATURE_SCOPES[feature] ?? []) {
      set.add(scope);
    }
  }
  return [...set];
}
