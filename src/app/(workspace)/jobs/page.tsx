import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { JobView } from "@/components/job-tracker/job-view";
export const metadata: Metadata = { title: "Job tracker" };
export default async function JobsPage() {
  const { profile } = await requireAccount();
  return <JobView timezone={profile.timezone} />;
}
