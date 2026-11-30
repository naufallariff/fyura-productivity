import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/shell/shell";
import { SettingsView } from "@/components/settings/settings-view";
import { ComponentStudio } from "@/components/foundation/component-studio";

export const metadata: Metadata = { title: "Foundation studio" };

export default function FoundationPage() {
  return (
    <WorkspaceShell profile={null}>
      <SettingsView studio />
      <ComponentStudio />
    </WorkspaceShell>
  );
}
