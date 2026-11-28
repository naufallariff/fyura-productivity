"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Globe2,
  Save,
  ShieldCheck,
  UserRound,
  LockKeyhole,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { Avatar } from "./avatar";
import { PhotoEditor } from "./photo-editor";
import { requestJson } from "@/client/http";
import { PageHeading } from "@/components/foundation/page-heading";
import { Panel } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function ProfileView({
  profile,
}: {
  profile: { name: string | null; email: string; timezone: string; photoVersion?: string | null };
}) {
  const router = useRouter();
  const [name, setName] = useState(profile.name ?? "");
  const [timezone, setTimezone] = useState(profile.timezone);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const zones = Array.from(
    new Set([
      profile.timezone,
      "Asia/Jakarta",
      "Asia/Makassar",
      "Asia/Jayapura",
      "Asia/Singapore",
      "Asia/Tokyo",
      "Europe/London",
      "America/New_York",
      "America/Los_Angeles",
      "UTC",
    ]),
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      await requestJson("/api/v1/me", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim() || null, timezone }),
      });
      setMessage("Your profile is saved.");
      router.refresh();
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="profile-workspace">
      <PageHeading
        eyebrow="YOUR ACCOUNT"
        title="Profile"
        description="A familiar face. Your own little corner of the world."
      />
      <section className="identity-card" aria-label="Account identity">
        <Avatar name={profile.name || profile.email} version={profile.photoVersion} />
        <div>
          <h2>{profile.name || "Your workspace"}</h2>
          <p>{profile.email}</p>
        </div>
        <span className="studio-badge">
          <Check size={13} />
          Personal account
        </span>
      </section>
      <PhotoEditor name={profile.name || profile.email} version={profile.photoVersion} />
      <div className="profile-grid">
        <Panel
          title="Your details"
          subtitle="The small things that make it yours."
          icon={UserRound}
        >
          <form className="profile-form" onSubmit={(event) => void submit(event)}>
            <fieldset disabled={busy}>
              <legend className="sr-only">Profile details</legend>
              <Field label="Display name" htmlFor="profile-name">
                <Input
                  id="profile-name"
                  name="name"
                  autoComplete="name"
                  value={name}
                  maxLength={160}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="What should we call you?"
                />
              </Field>
              <Field
                label="Account email"
                htmlFor="profile-email"
                hint="Managed by your Google sign-in account."
              >
                <Input id="profile-email" type="email" value={profile.email} readOnly />
              </Field>
              <Field
                label="Time zone"
                htmlFor="profile-timezone"
                hint="Used for your dates, daily agenda and weekly reset."
              >
                <Select
                  id="profile-timezone"
                  value={timezone}
                  onValueChange={setTimezone}
                  options={zones.map((zone) => ({ value: zone, label: zone }))}
                />
              </Field>
              <Button type="submit" disabled={busy}>
                <Save size={16} />
                {busy ? "Saving…" : "Save profile"}
              </Button>
            </fieldset>
            {message && (
              <p
                className={`save-message ${failed ? "is-error" : "is-success"}`}
                role="status"
                style={{ marginTop: 16 }}
              >
                {message}
              </p>
            )}
          </form>
        </Panel>
        <Panel
          title="Account access"
          subtitle="Personal by design."
          icon={ShieldCheck}
          className="access-card"
          tone="aqua"
        >
          <LockKeyhole size={30} aria-hidden="true" />
          <h3>Google sign-in</h3>
          <p>
            Your identity and your workspace preferences are separate. Signing in does not grant
            access to your email, calendar or files.
          </p>
          <ul>
            <li>
              <Check size={16} />
              Permitted Google account
            </li>
            <li>
              <Globe2 size={16} />
              {profile.timezone}
            </li>
            <li>
              <UserRound size={16} />
              Profile details managed by you
            </li>
          </ul>
          <Link className="button button--secondary profile-personalize" href="/settings">
            Personalize your workspace
            <ArrowUpRight size={15} />
          </Link>
        </Panel>
      </div>
    </div>
  );
}
