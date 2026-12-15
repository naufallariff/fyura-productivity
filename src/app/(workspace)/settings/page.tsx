import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/settings-view";
export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <SettingsView agentPair={(await searchParams).agent_pair === "1"} />;
}
