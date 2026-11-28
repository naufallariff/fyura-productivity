import Link from "next/link";
import { notFound } from "next/navigation";
import { Sparkles, ArrowUpRight } from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { Panel } from "@/components/ui/panel";
const modules: Record<string, string> = {
  dashboard: "Dashboard",
  "daily-tracker": "Daily tracker",
  projects: "Project tracker",
  jobs: "Job tracker",
};
export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  if (!Object.hasOwn(modules, module)) notFound();
  return (
    <>
      <PageHeading
        title={modules[module]!}
        description="A little more space for the things that matter."
      />
      <Panel className="coming-panel">
        <div>
          <span className="empty-icon">
            <Sparkles size={28} />
          </span>
          <h2>Good things are taking shape.</h2>
          <p>
            This part of your workspace is on its way. In the meantime, make yourself comfortable.
          </p>
          <Link href="/settings" className="button button--primary">
            Personalize your space
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </Panel>
    </>
  );
}
