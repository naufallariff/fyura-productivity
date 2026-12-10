import "server-only";
import { withUser } from "@/server/db/tx";
import { env } from "@/server/config/env";
import { DomainError } from "@/server/core/errors";
import { createGoogleOAuthState, decryptToken, encryptToken } from "./crypto";
import { resolveGoogleScopes, type GoogleFeatureKey } from "./scopes";
import * as repository from "./repository";

export interface GoogleConnectionPublicStatus {
  connected: boolean;
  googleEmail: string | null;
  scopes: string[];
  status: "connected" | "needs_reconnect" | "disconnected";
  expiresAt: string | null;
}

export function getGoogleCallbackUrl(): string {
  return `${new URL(env.APP_URL).origin}/api/v1/google/callback`;
}

export async function getGoogleConnectionStatus(
  userId: string,
): Promise<GoogleConnectionPublicStatus> {
  const row = await withUser(userId, (tx) => repository.findGoogleConnection(tx, userId));
  if (!row) {
    return {
      connected: false,
      googleEmail: null,
      scopes: [],
      status: "disconnected",
      expiresAt: null,
    };
  }
  return {
    connected: row.status === "connected",
    googleEmail: row.googleEmail ?? null,
    scopes: row.scopes ?? [],
    status: row.status === "needs_reconnect" ? "needs_reconnect" : "connected",
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
  };
}

export function buildGoogleConnectUrl(
  userId: string,
  features: GoogleFeatureKey[],
  returnTo = "/finance",
): string {
  const scopes = resolveGoogleScopes(features);
  const state = createGoogleOAuthState(userId, returnTo);
  const params = new URLSearchParams({
    client_id: env.AUTH_GOOGLE_ID,
    redirect_uri: getGoogleCallbackUrl(),
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    scope: scopes.join(" "),
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  error?: string;
  error_description?: string;
}

export async function exchangeGoogleAuthCode(userId: string, code: string) {
  const body = new URLSearchParams({
    code,
    client_id: env.AUTH_GOOGLE_ID,
    client_secret: env.AUTH_GOOGLE_SECRET,
    redirect_uri: getGoogleCallbackUrl(),
    grant_type: "authorization_code",
  });

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const tokenData = (await tokenRes.json()) as TokenResponse;
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new DomainError(
      "UNAUTHORIZED",
      tokenData.error_description || "Failed to connect Google account.",
    );
  }

  let googleEmail: string | null = null;
  try {
    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (userRes.ok) {
      const info = (await userRes.json()) as { email?: string };
      googleEmail = info.email ?? null;
    }
  } catch {
    // Email lookup is informational only
  }

  const expiresAt = tokenData.expires_in
    ? new Date(Date.now() + tokenData.expires_in * 1000)
    : null;
  const scopes = tokenData.scope ? tokenData.scope.split(/\s+/).filter(Boolean) : [];

  await withUser(userId, (tx) =>
    repository.upsertGoogleConnection(tx, userId, {
      googleEmail,
      scopes,
      accessTokenEncrypted: encryptToken(tokenData.access_token!),
      ...(tokenData.refresh_token
        ? { refreshTokenEncrypted: encryptToken(tokenData.refresh_token) }
        : {}),
      expiresAt,
      status: "connected",
    }),
  );
}

export async function getValidGoogleAccessToken(userId: string): Promise<string> {
  const row = await withUser(userId, (tx) => repository.findGoogleConnection(tx, userId));
  if (!row) {
    throw new DomainError("UNAUTHORIZED", "Connect your Google account first to sync.");
  }

  const stillValid =
    row.status === "connected" &&
    row.expiresAt &&
    row.expiresAt.getTime() > Date.now() + 60_000;

  if (stillValid) {
    return decryptToken(row.accessTokenEncrypted);
  }

  if (!row.refreshTokenEncrypted) {
    await withUser(userId, (tx) =>
      repository.updateGoogleConnectionStatus(tx, userId, { status: "needs_reconnect" }),
    );
    throw new DomainError("UNAUTHORIZED", "Google session expired. Please reconnect Google.");
  }

  const refreshToken = decryptToken(row.refreshTokenEncrypted);
  const body = new URLSearchParams({
    client_id: env.AUTH_GOOGLE_ID,
    client_secret: env.AUTH_GOOGLE_SECRET,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const refreshRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const refreshData = (await refreshRes.json()) as TokenResponse;

  if (!refreshRes.ok || !refreshData.access_token) {
    await withUser(userId, (tx) =>
      repository.updateGoogleConnectionStatus(tx, userId, { status: "needs_reconnect" }),
    );
    throw new DomainError(
      "UNAUTHORIZED",
      "Google authorization expired. Click Reconnect Google to refresh access.",
    );
  }

  const nextExpiresAt = refreshData.expires_in
    ? new Date(Date.now() + refreshData.expires_in * 1000)
    : null;

  await withUser(userId, (tx) =>
    repository.updateGoogleConnectionStatus(tx, userId, {
      accessTokenEncrypted: encryptToken(refreshData.access_token!),
      expiresAt: nextExpiresAt,
      status: "connected",
    }),
  );

  return refreshData.access_token;
}

export async function disconnectGoogle(userId: string) {
  await withUser(userId, (tx) => repository.deleteGoogleConnection(tx, userId));
}
