import type { Metadata } from "next";
import { currentAccount } from "@/server/auth/account";
import { WorkspaceShell } from "@/components/shell/shell";
import { SettingsView } from "@/components/settings/settings-view";
import { ComponentStudio } from "@/components/foundation/component-studio";

export const metadata: Metadata = { title: "Foundation studio" };

export default async function FoundationPage() {
  const account = await currentAccount();
  return (
    <WorkspaceShell profile={account?.profile ?? null}>
      <SettingsView studio />
      <ComponentStudio signedIn={Boolean(account)} />
    </WorkspaceShell>
  );
}
