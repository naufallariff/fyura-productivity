import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/config/env", () => ({
  env: {
    AUTH_SECRET: "0123456789abcdef0123456789abcdef",
    APP_URL: "http://localhost:3000",
    AUTH_GOOGLE_ID: "google-id",
    AUTH_GOOGLE_SECRET: "google-secret",
  },
}));

import {
  createGoogleOAuthState,
  decryptToken,
  encryptToken,
  verifyGoogleOAuthState,
} from "@/server/modules/google/crypto";

describe("google token encryption & OAuth state", () => {
  it("encrypts and decrypts OAuth tokens and rejects tampered ciphertext", () => {
    const plain = "ya29.a0AfH6SMBxTestAccessTokenValue";
    const encrypted = encryptToken(plain);
    expect(encrypted).not.toContain(plain);
    expect(decryptToken(encrypted)).toBe(plain);

    const tampered = `${encrypted.slice(0, -4)}ffff`;
    expect(() => decryptToken(tampered)).toThrow();
  });

  it("creates and verifies user-scoped OAuth state tokens", () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    const state = createGoogleOAuthState(userId, "/finance");
    const parsed = verifyGoogleOAuthState(state, userId);
    expect(parsed?.returnTo).toBe("/finance");

    expect(verifyGoogleOAuthState(state, "22222222-2222-4222-8222-222222222222")).toBeNull();
  });
});
