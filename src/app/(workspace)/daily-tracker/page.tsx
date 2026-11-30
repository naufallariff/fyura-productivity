import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { localDate } from "@/shared/daily-tracker/model";
import { DailyView } from "@/components/daily-tracker/daily-view";

export const metadata: Metadata = { title: "Daily tracker" };
export default async function DailyTrackerPage() {
  const { profile } = await requireAccount();
  return (
    <DailyView
      userId={profile.id}
      timezone={profile.timezone}
      initialDate={localDate(new Date(), profile.timezone)}
    />
  );
}
