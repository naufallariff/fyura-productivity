import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { getWeeklyBootstrap } from "@/server/modules/weekly-scheduler/bootstrap";
import { ScheduleView } from "@/components/weekly-scheduler/schedule-view";
import Loading from "../loading";

export const metadata: Metadata = { title: "Weekly scheduler" };

async function WeeklyContent({ userId, timezone }: { userId: string; timezone: string }) {
  const initialData = await getWeeklyBootstrap(userId);
  return <ScheduleView userId={userId} timezone={timezone} initialData={initialData} />;
}

export default async function WeeklySchedulerPage() {
  const account = await requireAccount();
  return (
    <Suspense fallback={<Loading />}>
      <WeeklyContent userId={account.profile.id} timezone={account.profile.timezone} />
    </Suspense>
  );
}
