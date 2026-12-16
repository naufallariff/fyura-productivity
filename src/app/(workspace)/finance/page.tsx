import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { FinanceView } from "@/components/finance/finance-view";

export const metadata: Metadata = {
  title: "Personal finance · Fyura",
};

export default async function FinancePage() {
  const account = await requireAccount();
  return <FinanceView timezone={account.profile.timezone} />;
}
