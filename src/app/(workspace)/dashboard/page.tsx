import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { getDashboardBootstrap } from "@/server/modules/dashboard/bootstrap";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import Loading from "../loading";

export const metadata: Metadata = { title: "Dashboard" };

async function DashboardContent({ userId, timezone }: { userId: string; timezone: string }) {
  const initialData = await getDashboardBootstrap(userId, timezone);
  return <DashboardView userId={userId} timezone={timezone} initialData={initialData} />;
}

export default async function DashboardPage() {
  const { profile } = await requireAccount();
  return (
    <Suspense fallback={<Loading />}>
      <DashboardContent userId={profile.id} timezone={profile.timezone} />
    </Suspense>
  );
}
