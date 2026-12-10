import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { EmailView } from "@/components/google/email-view";

export const metadata: Metadata = { title: "Email" };

export default async function EmailPage() {
  const { profile } = await requireAccount();
  return <EmailView timezone={profile.timezone} />;
}
