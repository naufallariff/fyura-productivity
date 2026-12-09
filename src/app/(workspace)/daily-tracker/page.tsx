import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { localDate } from "@/shared/daily-tracker/model";
import { getDailyBootstrap } from "@/server/modules/daily-tracker/bootstrap";
import { DailyView } from "@/components/daily-tracker/daily-view";
import Loading from "../loading";

export const metadata: Metadata = { title: "Daily tracker" };

async function DailyContent({
  userId,
  timezone,
  initialDate,
}: {
  userId: string;
  timezone: string;
  initialDate: string;
}) {
  const initialData = await getDailyBootstrap(userId, timezone, initialDate);
  return (
    <DailyView
      userId={userId}
      timezone={timezone}
      initialDate={initialDate}
      initialData={initialData}
    />
  );
}

export default async function DailyTrackerPage() {
  const { profile } = await requireAccount();
  const initialDate = localDate(new Date(), profile.timezone);
  return (
    <Suspense fallback={<Loading />}>
      <DailyContent userId={profile.id} timezone={profile.timezone} initialDate={initialDate} />
    </Suspense>
  );
}
