import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { FinanceView } from "@/components/finance/finance-view";

export const metadata: Metadata = { title: "Ledger Explorer · Finance" };

export default async function FinanceExplorerPage() {
  const { profile } = await requireAccount();
  return <FinanceView timezone={profile.timezone} initialTab="explorer" hideTabs />;
}
