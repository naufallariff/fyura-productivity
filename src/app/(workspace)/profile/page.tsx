import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { ProfileView } from "@/components/profile/profile-view";
export const metadata: Metadata = { title: "Profile" };
export default async function ProfilePage() {
  const account = await requireAccount();
  return (
    <ProfileView
      referenceTime={new Date().toISOString()}
      profile={{
        name: account.profile.name,
        email: account.profile.email,
        timezone: account.profile.timezone,
        photoVersion: account.profile.photoVersion,
      }}
    />
  );
}
