import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { FinanceView } from "@/components/finance/finance-view";

export const metadata: Metadata = { title: "Portfolio & Markets · Finance" };

export default async function FinancePortfolioPage() {
  const { profile } = await requireAccount();
  return <FinanceView timezone={profile.timezone} initialTab="portfolio" hideTabs />;
}
