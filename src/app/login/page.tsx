import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Columns3, BriefcaseBusiness, LockKeyhole, ArrowUpRight } from "lucide-react";
import { currentAccount } from "@/server/auth/account";
import { Brand } from "@/components/brand/brand";
import { GoogleSignInButton, LoginThemeToggle } from "@/components/auth/login-controls";
import { beginGoogleSignIn } from "./actions";
export const metadata: Metadata = { title: "Welcome" };
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await currentAccount()) redirect("/settings");
  const { error } = await searchParams;
  return (
    <div className="login-page">
      <header className="login-top">
        <Brand />
        <div>
          <Link href="/foundation" className="button button--ghost">
            Explore the studio
            <ArrowUpRight size={15} />
          </Link>
          <LoginThemeToggle />
        </div>
      </header>
      <main className="login-main">
        <section className="login-intro">
          <p className="eyebrow">A LITTLE MORE ROOM FOR YOU</p>
          <h1>
            Your everyday.
            <br />
            <span>With more life.</span>
          </h1>
          <p>
            Plan with intention. Notice your progress.
            <br />
            Keep the little things close.
          </p>
          <div className="login-features">
            <div className="login-feature">
              <CalendarDays size={24} strokeWidth={1.4} aria-hidden="true" />
              <span>Your days</span>
            </div>
            <div className="login-feature">
              <Columns3 size={24} strokeWidth={1.4} aria-hidden="true" />
              <span>Your projects</span>
            </div>
            <div className="login-feature">
              <BriefcaseBusiness size={24} strokeWidth={1.4} aria-hidden="true" />
              <span>Your next step</span>
            </div>
          </div>
        </section>
        <section className="login-card" data-tone="ink">
          <span className="empty-icon">
            <LockKeyhole size={21} />
          </span>
          <h2>Welcome to your space.</h2>
          <p>
            A place for your plans, your work,
            <br />
            and the person behind them.
          </p>
          {error && (
            <p className="login-error" role="alert">
              We couldn’t sign you in. Please use your permitted Google account and try again.
            </p>
          )}
          <form action={beginGoogleSignIn}>
            <GoogleSignInButton />
          </form>
          <p className="login-assurance">Your permitted Google account. That’s all you need.</p>
          <div className="login-divider" />
          <p className="login-footnote">
            A personal sign-in, not a connection to your email, calendar, or files.
          </p>
        </section>
      </main>
      <footer className="login-footer">
        <span>Fyura · Personal workspace</span>
        <span>A little intention. A little clarity. Every day.</span>
      </footer>
    </div>
  );
}
