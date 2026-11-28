"use client";
import { Button } from "@/components/ui/button";
export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <section className="panel coming-panel" role="alert">
      <div>
        <h1>A small pause.</h1>
        <p>We couldn’t load this part of your workspace. Your saved information is still yours.</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </section>
  );
}
