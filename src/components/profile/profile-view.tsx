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
import { PhotoEditor } from "./photo-editor";
import { requestJson } from "@/client/http";
import { PageHeading } from "@/components/foundation/page-heading";
import { Panel } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function ProfileView({
  profile,
  referenceTime,
}: {
  referenceTime: string;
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
        description="Manage your identity, time zone and workspace access."
      />
      <PhotoEditor name={profile.name} email={profile.email} version={profile.photoVersion} />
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
          className="access-card access-card--lime"
          tone="lime"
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
        </Panel>
        <Panel
          title="Reporting time zone"
          subtitle="Preview the selected time zone before saving."
          icon={Globe2}
        >
          <dl className="profile-report-facts">
            <div>
              <dt>Saved time zone</dt>
              <dd>{profile.timezone}</dd>
            </div>
            <div>
              <dt>Selected zone at page load</dt>
              <dd>
                {new Intl.DateTimeFormat("en-GB", {
                  timeZone: timezone,
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(referenceTime))}
              </dd>
            </div>
            <div>
              <dt>Weekly agenda reset</dt>
              <dd>Monday at 00:00 local time</dd>
            </div>
          </dl>
          <p className="panel-note">
            Dashboard, Daily Tracker and calendar dates use your saved time zone.
          </p>
        </Panel>
        <Panel title="Workspace controls" subtitle="Manage settings in the section that owns them.">
          <div className="profile-control-links">
            <Link href="/settings" className="button button--secondary">
              Appearance & report density <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/private-room" className="button button--secondary">
              Private Room passcode & blur <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
