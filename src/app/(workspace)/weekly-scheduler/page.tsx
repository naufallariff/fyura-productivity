import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { ScheduleView } from "@/components/weekly-scheduler/schedule-view";
export const metadata: Metadata = { title: "Weekly scheduler" };
export default async function WeeklySchedulerPage() {
  const account = await requireAccount();
  return <ScheduleView timezone={account.profile.timezone} />;
}
