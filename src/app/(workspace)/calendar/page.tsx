import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { CalendarView } from "@/components/google/calendar-view";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const { profile } = await requireAccount();
  return <CalendarView timezone={profile.timezone} />;
}
