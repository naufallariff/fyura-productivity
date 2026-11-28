import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { isAllowedEmail } from "./allowlist";
import { env } from "@/server/config/env";
import { getAccount } from "@/server/modules/user/service";
import { appearanceFields } from "@/shared/appearance/schema";
import { DEFAULT_APPEARANCE, type Appearance } from "@/shared/appearance/model";
import { uuid } from "@/server/core/validation";
import { DomainError } from "@/server/core/errors";

// React.cache only deduplicates this render/request; it never shares user data across requests.
export const currentAccount = cache(async () => {
  const session = await auth();
  if (
    !session?.user?.email ||
    !isAllowedEmail(session.user.email, env.ALLOWED_EMAILS) ||
    !uuid.safeParse(session.user.id).success
  )
    return null;
  const account = await getAccount(session.user.id).catch((error: unknown) => {
    // A valid old JWT may outlive its database account. Require a fresh Google login.
    if (error instanceof DomainError && error.code === "NOT_FOUND") return null;
    throw error;
  });
  if (!account) return null;
  const values = Object.fromEntries(
    Object.keys(DEFAULT_APPEARANCE).map((key) => [
      key,
      account.preferences[key as keyof typeof account.preferences],
    ]),
  );
  const parsed = appearanceFields.safeParse(values);
  return {
    profile: account.profile,
    appearance: (parsed.success ? parsed.data : { ...DEFAULT_APPEARANCE }) as Appearance,
  };
});

export async function requireAccount() {
  const account = await currentAccount();
  if (!account) redirect("/login");
  return account;
}
