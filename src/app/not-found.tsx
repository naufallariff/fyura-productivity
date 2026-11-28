import Link from "next/link";
import { Brand } from "@/components/brand/brand";
export default function NotFound() {
  return (
    <main className="not-found">
      <section className="panel">
        <Brand />
        <p className="eyebrow">A SMALL DETOUR</p>
        <h1>Let’s find your way back.</h1>
        <p>This page isn’t part of your workspace yet.</p>
        <Link href="/" className="button button--primary">
          Back to Fyura
        </Link>
      </section>
    </main>
  );
}
