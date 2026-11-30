import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { profile } = await requireAccount();
  return <DashboardView timezone={profile.timezone} />;
}
