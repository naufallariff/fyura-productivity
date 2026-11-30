import Link from "next/link";
import { ArrowUpRight, CalendarDays, Columns3, BriefcaseBusiness } from "lucide-react";

/** Visual identity specimen, with no fabricated account metrics or activity data. */
export function IdentityPreview() {
  return (
    <section className="identity-preview" aria-label="Fyura visual identity">
      <div className="identity-intro">
        <span className="identity-kicker">EVERY PART OF YOUR EVERYDAY</span>
        <h2>
          Make room.
          <br />
          <span>For all of you.</span>
        </h2>
        <p>Your days, your work, your next move. One personal workspace with a little more life.</p>
        <Link href="/login" className="button button--primary">
          Make it yours <ArrowUpRight size={17} />
        </Link>
        <small>Explore below. Sign in to save to your account.</small>
      </div>
      <div className="identity-composition" aria-hidden="true">
        <div className="identity-orbit">
          <span />
          <span />
          <span />
        </div>
        <div className="identity-tile identity-tile--days">
          <CalendarDays size={25} />
          <span>A little intention.</span>
          <strong>Your days.</strong>
        </div>
        <div className="identity-tile identity-tile--projects">
          <Columns3 size={25} />
          <span>Room to make things.</span>
          <strong>Your work.</strong>
        </div>
        <div className="identity-tile identity-tile--next">
          <BriefcaseBusiness size={25} />
          <span>Keep moving forward.</span>
          <strong>Your next move.</strong>
        </div>
      </div>
    </section>
  );
}

/** A compact companion to the main hero, demonstrating the same visual language. */
export function RhythmPreview() {
  return (
    <section className="rhythm-preview" aria-label="Fyura creative composition">
      <div className="rhythm-copy">
        <span className="identity-kicker">YOUR SPACE. YOUR PACE.</span>
        <h2>
          Big plans.
          <br />
          <span>Small steps.</span>
        </h2>
        <p>Some days move fast. Others take a little room. Make this space your own.</p>
      </div>
      <div className="rhythm-art" aria-hidden="true">
        <span className="rhythm-arc" />
        <div className="rhythm-card rhythm-card--aqua">
          <span>A little clarity.</span>
          <strong>Make space.</strong>
        </div>
        <div className="rhythm-card rhythm-card--pink">
          <span>A little possibility.</span>
          <strong>Keep going.</strong>
        </div>
        <span className="rhythm-pill">
          At your own pace. <ArrowUpRight size={18} />
        </span>
      </div>
    </section>
  );
}
