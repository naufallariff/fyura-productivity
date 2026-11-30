"use server";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/server/auth/auth";
export async function beginGoogleSignIn() {
  try {
    await signIn("google", { redirectTo: "/settings" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=signin");
    throw error;
  }
}
