import "server-only";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { env } from "@/server/config/env";
import { upsertUserByEmail } from "@/server/db/users";
import { isAllowedEmail } from "./allowlist";
import { logEvent } from "@/server/observability/logger";
import { agentStore } from "@/server/modules/agents/repository";

// Auth.js uses AUTH_URL to establish its canonical, trusted origin in production.
// APP_URL is already validated; no secret file or request Host is used as a fallback.
process.env.AUTH_URL ??= env.APP_URL;

const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;
const ONE_DAY_SECONDS = 60 * 60 * 24;
const useSecureCookies = env.APP_URL.startsWith("https://");

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: { signIn: "/login", error: "/login" },
  useSecureCookies,
  logger: {
    error(error) {
      logEvent("error", "Authentication failed", { name: error.name });
    },
    warn(code) {
      logEvent("warn", "Authentication warning", { warning: code });
    },
  },
  session: {
    strategy: "jwt",
    maxAge: THIRTY_DAYS_SECONDS,
    updateAge: ONE_DAY_SECONDS,
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
  },
  providers: [
    Google({
      clientId: env.AUTH_GOOGLE_ID,
      clientSecret: env.AUTH_GOOGLE_SECRET,
    }),
  ],
  events: {
    async signOut(message) {
      if (
        env.AGENT_PAIRING_ENABLED &&
        "token" in message &&
        typeof message.token?.uid === "string"
      ) {
        await agentStore.revokeAll(message.token.uid, new Date());
      }
    },
  },
  callbacks: {
    // Gate 1: only verified Google accounts on the allowlist may sign in.
    async signIn({ profile }) {
      const p = profile as { email?: unknown; email_verified?: unknown } | undefined;
      if (!p || p.email_verified !== true || typeof p.email !== "string") return false;
      return isAllowedEmail(p.email, env.ALLOWED_EMAILS);
    },

    // Runs on every request, but profile is only present at sign-in.
    // We resolve the database user id once and keep it in the token.
    async jwt({ token, profile }) {
      const p = profile as { email?: unknown; name?: unknown } | undefined;
      if (p && typeof p.email === "string") {
        const userId = await upsertUserByEmail(p.email, typeof p.name === "string" ? p.name : null);
        token.uid = userId;
      }
      return token;
    },

    async session({ session, token }) {
      session.user.id = typeof token.uid === "string" ? token.uid : "";
      return session;
    },
  },
});
