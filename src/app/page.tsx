import { redirect } from "next/navigation";
import { currentAccount } from "@/server/auth/account";
export default async function Home() {
  redirect((await currentAccount()) ? "/dashboard" : "/login");
}
