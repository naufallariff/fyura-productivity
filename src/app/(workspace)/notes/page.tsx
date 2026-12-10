import type { Metadata } from "next";
import { requireAccount } from "@/server/auth/account";
import { NotesView } from "@/components/notes/notes-view";

export const metadata: Metadata = { title: "Notes" };

export default async function NotesPage() {
  const { profile } = await requireAccount();
  return <NotesView timezone={profile.timezone} />;
}
