import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { ProjectView } from "@/components/project-tracker/project-view";
export const metadata: Metadata = { title: "Project tracker" };
export default async function ProjectsPage() {
  const { profile } = await requireAccount();
  return <ProjectView timezone={profile.timezone} />;
}
