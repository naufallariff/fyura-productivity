import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { FinanceView } from "@/components/finance/finance-view";

export const metadata: Metadata = { title: "Executive Overview · Finance" };

export default async function FinancePage() {
  const { profile } = await requireAccount();
  return <FinanceView timezone={profile.timezone} initialTab="overview" hideTabs />;
}
