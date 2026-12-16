import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { MobileHomeLauncher } from "@/components/shell/mobile-home-launcher";

export const metadata: Metadata = { title: "Home" };

export default async function HomeLauncherPage() {
  const account = await requireAccount();
  const displayName = account.profile.name?.trim() || "Fyura";
  return <MobileHomeLauncher displayName={displayName} />;
}
