import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { getProjectsBootstrap } from "@/server/modules/project-tracker/bootstrap";
import { ProjectView } from "@/components/project-tracker/project-view";
import Loading from "../loading";

export const metadata: Metadata = { title: "Project tracker" };

async function ProjectsContent({ userId, timezone }: { userId: string; timezone: string }) {
  const initialData = await getProjectsBootstrap(userId);
  return <ProjectView timezone={timezone} initialData={initialData} />;
}

export default async function ProjectsPage() {
  const { profile } = await requireAccount();
  return (
    <Suspense fallback={<Loading />}>
      <ProjectsContent userId={profile.id} timezone={profile.timezone} />
    </Suspense>
  );
}
