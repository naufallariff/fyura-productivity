import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { FinanceView } from "@/components/finance/finance-view";

export const metadata: Metadata = { title: "Cashflow & Debt · Finance" };

export default async function FinanceCashflowPage() {
  const { profile } = await requireAccount();
  return <FinanceView timezone={profile.timezone} initialTab="cashflow" hideTabs />;
}
