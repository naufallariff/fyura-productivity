import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { PrivateRoomView } from "@/components/private-room/private-room-view";

export const metadata: Metadata = { title: "Private room" };

export default async function PrivateRoomPage() {
  const { profile } = await requireAccount();
  return <PrivateRoomView timezone={profile.timezone} />;
}
