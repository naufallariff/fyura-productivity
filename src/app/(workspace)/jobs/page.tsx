import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { getJobsBootstrap } from "@/server/modules/job-tracker/bootstrap";
import { JobView } from "@/components/job-tracker/job-view";
import Loading from "../loading";

export const metadata: Metadata = { title: "Job tracker" };

async function JobsContent({ userId, timezone }: { userId: string; timezone: string }) {
  const initialData = await getJobsBootstrap(userId);
  return <JobView timezone={timezone} initialData={initialData} />;
}

export default async function JobsPage() {
  const { profile } = await requireAccount();
  return (
    <Suspense fallback={<Loading />}>
      <JobsContent userId={profile.id} timezone={profile.timezone} />
    </Suspense>
  );
}
