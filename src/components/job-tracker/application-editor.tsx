"use client";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { localDate, localClock, localInstant } from "@/shared/daily-tracker/model";
import { linkOverview, type Application } from "@/shared/job-tracker/model";

export function UrlOverview({ value, label }: { value: string | null; label: string }) {
  const link = linkOverview(value);
  return link ? (
    <a className="job-link" href={link.href} target="_blank" rel="noopener noreferrer">
      <span>{label}</span>
      <strong>{link.host}</strong>
      <small>{link.path}</small>
    </a>
  ) : null;
}
const textFields = [
  ["company", "Company", 160],
  ["role", "Role", 160],
  ["workArrangement", "Work arrangement", 80],
  ["location", "Location / area", 200],
  ["listingUrl", "Job listing URL", 2000],
  ["descriptionArchiveUrl", "Description archive URL", 2000],
  ["cvVersion", "CV version", 200],
  ["expectedSalary", "Expected salary (text)", 500],
  ["appliedOn", "Submission date", 10],
  ["followUpOn", "Next follow-up date", 10],
  ["recruiterName", "Recruiter name", 200],
  ["recruiterContact", "Recruiter contact", 1000],
] as const;
export type ApplicationInput = Omit<Application, "id" | "archivedAt">;
function draftFor(application: Application | undefined, initialStatus: string): ApplicationInput {
  return {
    company: application?.company ?? "",
    role: application?.role ?? "",
    status: application?.status ?? initialStatus,
    ...Object.fromEntries([
      ...textFields.slice(2).map(([key]) => [key, application?.[key] ?? ""]),
      ["notes", application?.notes ?? ""],
      ["postMortem", application?.postMortem ?? ""],
    ]),
  } as ApplicationInput;
}
export function EffectiveDate({
  value,
  onChange,
  timezone,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  timezone: string;
  disabled: boolean;
}) {
  const [datePart = "", timePart = ""] = value.split("T");
  return (
    <Field
      label={`Event date and time (${timezone})`}
      htmlFor="job-effective-date"
      hint="This dates the history event. Saving updates the current record, even for a past date."
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <Input
          id="job-effective-date"
          type="text"
          inputMode="numeric"
          pattern="\d{4}-\d{2}-\d{2}"
          placeholder="YYYY-MM-DD"
          aria-label="Event date (YYYY-MM-DD)"
          required
          value={datePart}
          onChange={(e) => onChange(`${e.target.value}T${timePart || "09:00"}`)}
          disabled={disabled}
        />
        <Input
          id="job-effective-time"
          type="text"
          inputMode="numeric"
          pattern="\d{2}:\d{2}"
          placeholder="HH:MM"
          aria-label="Event time (HH:MM)"
          required
          value={timePart.slice(0, 5)}
          onChange={(e) => onChange(`${datePart}T${e.target.value}`)}
          disabled={disabled}
        />
      </div>
    </Field>
  );
}
export function wallNow(timezone: string) {
  const now = new Date();
  return `${localDate(now, timezone)}T${localClock(now, timezone)}`;
}
export function eventInstant(wall: string, timezone: string) {
  const [date, clock] = wall.split("T");
  const value = localInstant(date ?? "", clock ?? "", timezone);
  if (!value) throw new Error("This local date/time does not exist. Choose another time.");
  return value;
}
export function ApplicationEditor({
  application,
  statuses,
  timezone,
  onSave,
  onCancel,
}: {
  application?: Application;
  statuses: string[];
  timezone: string;
  onSave: (input: ApplicationInput, occurredAt: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(() =>
    draftFor(application, statuses.includes("Applied") ? "Applied" : (statuses[0] ?? "Applied")),
  );
  const [wall, setWall] = useState(() => wallNow(timezone));
  const [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false);
  function update(key: keyof ApplicationInput, value: string) {
    setDraft((d) => ({ ...d, [key]: value }));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!review) {
      setReview(true);
      return;
    }
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const normalized = Object.fromEntries(
        Object.entries(draft).map(([key, val]) => {
          const trimmed = typeof val === "string" ? val.trim() : val;
          if (key === "company" || key === "role" || key === "status") {
            return [key, trimmed || "-"];
          }
          return [key, trimmed || null];
        }),
      ) as ApplicationInput;
      await onSave(normalized, eventInstant(wall, timezone));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save application.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form className="job-form" onSubmit={submit}>
      {review ? (
        <div className="job-review">
          <h3>Confirm application {application ? "changes" : "creation"}</h3>
          <p>
            {draft.company} · {draft.role}
          </p>
          <p>
            Status:{" "}
            {application?.status && application.status !== draft.status
              ? `${application.status} → `
              : ""}
            {draft.status}
          </p>
          <p>
            Next follow-up: {application?.followUpOn ?? "none"} → {draft.followUpOn || "none"}
          </p>
          <p>
            Submission: {draft.appliedOn || "unknown"} · Salary: {draft.expectedSalary || "unknown"}
          </p>
          <p>
            {application
              ? "Status changes and follow-up schedule changes are dated below. Other details update the current record."
              : "Creates a record with a creation note. No past submission or status history is invented."}
          </p>
          {application && (
            <EffectiveDate value={wall} onChange={setWall} timezone={timezone} disabled={busy} />
          )}
        </div>
      ) : (
        <>
          <div className="job-form-grid">
            {textFields.map(([key, label, maxLength]) => (
              <Field
                key={key}
                label={label}
                htmlFor={`job-${key}`}
                hint={
                  key === "expectedSalary"
                    ? "Any currency, range, negotiable, or leave blank."
                    : undefined
                }
              >
                <Input
                  id={`job-${key}`}
                  value={draft[key] ?? ""}
                  onChange={(e) => update(key, e.target.value)}
                  maxLength={maxLength}
                  type={key.endsWith("On") ? "date" : "text"}
                  placeholder={
                    key === "company" || key === "role" ? "Optional (defaults to -)" : "Optional"
                  }
                  autoFocus={key === "company"}
                />
              </Field>
            ))}
          </div>
          <Field
            label="Status"
            htmlFor="job-status"
            hint="Choose a stage, or type any custom stage below."
          >
            <Select
              id="job-status"
              value={draft.status}
              options={[...new Set([...statuses, draft.status])].map((value) => ({
                value,
                label: value,
              }))}
              onValueChange={(v) => update("status", v)}
            />
          </Field>
          <Field label="Custom status" htmlFor="job-custom-status">
            <Input
              id="job-custom-status"
              value={draft.status}
              onChange={(e) => update("status", e.target.value)}
              maxLength={80}
              placeholder="Optional (defaults to -)"
            />
          </Field>
          {(["notes", "postMortem"] as const).map((key) => (
            <Field
              key={key}
              label={key === "notes" ? "Notes" : "Post-mortem"}
              htmlFor={`job-${key}`}
            >
              <textarea
                id={`job-${key}`}
                className="field-input"
                value={draft[key] ?? ""}
                onChange={(e) => update(key, e.target.value)}
                rows={4}
                maxLength={20000}
              />
            </Field>
          ))}
          <div className="job-form-grid">
            <UrlOverview label="Listing overview" value={draft.listingUrl} />
            <UrlOverview label="Archive overview" value={draft.descriptionArchiveUrl} />
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <footer className="job-actions">
        <Button
          variant="secondary"
          onClick={review ? () => setReview(false) : onCancel}
          disabled={busy}
        >
          {review ? "Back to editing" : "Cancel"}
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : review ? "Confirm and save" : "Review changes"}
        </Button>
      </footer>
    </form>
  );
}
