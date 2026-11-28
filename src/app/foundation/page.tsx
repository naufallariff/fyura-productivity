import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/shell/shell";
import { SettingsView } from "@/components/settings/settings-view";
import { ComponentStudio } from "@/components/foundation/component-studio";
import { ScheduleView } from "@/components/weekly-scheduler/schedule-view";
import { referenceSchedule } from "@/components/weekly-scheduler/reference-schedule";
export const metadata: Metadata = { title: "Foundation studio" };
export default function FoundationPage() {
  return (
    <WorkspaceShell profile={null}>
      <SettingsView studio />
      <ComponentStudio />
      <ScheduleView timezone="Asia/Jakarta" referenceEntries={referenceSchedule} />
    </WorkspaceShell>
  );
}
