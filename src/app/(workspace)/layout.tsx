import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { requireAccount } from "@/server/auth/account";
import { WorkspaceShell } from "@/components/shell/shell";
export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const account = await requireAccount();
  const jar = await cookies();
  return (
    <WorkspaceShell
      profile={{
        name: account.profile.name,
        email: account.profile.email,
        timezone: account.profile.timezone,
        photoVersion: account.profile.photoVersion,
      }}
      collapsedInitially={jar.get("fyura-sidebar")?.value === "closed"}
    >
      {children}
    </WorkspaceShell>
  );
}
