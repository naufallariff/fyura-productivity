"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { listJobs, jobCommand, writeJob } from "@/client/job-tracker";
import type { Application, JobEvent } from "@/shared/job-tracker/model";
import { localDate, localClock } from "@/shared/daily-tracker/model";
import { EffectiveDate, eventInstant, wallNow } from "./application-editor";

export function Timeline({
  application,
  timezone,
  onApplicationChanged,
  onBusyChange,
}: {
  application: Application;
  timezone: string;
  onApplicationChanged: () => Promise<void>;
  onBusyChange: (busy: boolean) => void;
}) {
  const [events, setEvents] = useState<JobEvent[]>([]),
    [error, setError] = useState(""),
    [loadedRevision, setLoadedRevision] = useState(-1),
    [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<JobEvent | null>(null),
    [kind, setKind] = useState("NOTE"),
    [notes, setNotes] = useState(""),
    [wall, setWall] = useState(() => wallNow(timezone));
  const [nextDate, setNextDate] = useState(""),
    [busy, setBusy] = useState(false),
    [review, setReview] = useState(false),
    [removing, setRemoving] = useState<string | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    void listJobs<JobEvent>("job-events", controller.signal, { applicationId: application.id })
      .then((rows) => {
        if (!controller.signal.aborted) {
          setEvents(
            rows.toSorted(
              (a, b) =>
                b.occurredAt.localeCompare(a.occurredAt) ||
                b.createdAt.localeCompare(a.createdAt) ||
                a.id.localeCompare(b.id),
            ),
          );
          setError("");
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedRevision(revision);
      });
    return () => controller.abort();
  }, [application.id, revision]);
  const loading = loadedRevision !== revision;
  function reset() {
    setEditing(null);
    setNotes("");
    setWall(wallNow(timezone));
    setReview(false);
    setRemoving(null);
    setKind("NOTE");
    setNextDate("");
  }
  async function run(action: () => Promise<unknown>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    onBusyChange(true);
    setError("");
    try {
      await action();
      reset();
      setRevision((n) => n + 1);
      await onApplicationChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save event.");
    } finally {
      lock.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }
  function save() {
    return run(async () => {
      const originalWall = editing
        ? `${localDate(new Date(editing.occurredAt), timezone)}T${localClock(editing.occurredAt, timezone)}`
        : null;
      const occurredAt =
        editing && wall === originalWall ? editing.occurredAt : eventInstant(wall, timezone);
      if (editing)
        return writeJob("job-events", "PATCH", { occurredAt, notes: notes || null }, editing.id);
      if (kind === "FOLLOW_UP")
        return jobCommand(`job-applications/${application.id}/follow-up`, {
          expectedFollowUpOn: application.followUpOn,
          followUpOn: nextDate || null,
          occurredAt,
          notes: notes || null,
        });
      return writeJob("job-events", "POST", {
        applicationId: application.id,
        kind,
        occurredAt,
        notes: notes || null,
      });
    });
  }
  return (
    <section className="job-timeline">
      <header className="job-toolbar">
        <h3>Timeline</h3>
        <Button
          variant="secondary"
          disabled={busy || loading}
          onClick={() => setRevision((n) => n + 1)}
        >
          Reload timeline
        </Button>
      </header>
      <p className="job-muted">
        Events record what you enter. Correcting or deleting an event does not replay the current
        status or follow-up date.
      </p>
      {loading ? (
        <p role="status">Loading timeline…</p>
      ) : (
        <ol className="job-events">
          {events.map((event) => (
            <li key={event.id}>
              <strong>{event.kind.replaceAll("_", " ")}</strong>
              <time dateTime={event.occurredAt}>
                {new Intl.DateTimeFormat("en-GB", {
                  timeZone: timezone,
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(event.occurredAt))}
              </time>
              {event.kind === "STATUS_CHANGED" && (
                <p>
                  {event.fromStatus} → {event.toStatus}
                </p>
              )}
              {event.notes && <p>{event.notes}</p>}
              <div className="job-actions">
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    setEditing(event);
                    setNotes(event.notes ?? "");
                    setWall(
                      `${localDate(new Date(event.occurredAt), timezone)}T${localClock(event.occurredAt, timezone)}`,
                    );
                    setReview(false);
                    setRemoving(null);
                  }}
                >
                  Edit event
                </Button>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    setRemoving(event.id);
                    setReview(false);
                  }}
                >
                  Delete event
                </Button>
              </div>
              {removing === event.id && (
                <div className="job-review">
                  <p>Delete this event? Current application details will stay as saved.</p>
                  <div className="job-actions">
                    <Button variant="secondary" disabled={busy} onClick={() => setRemoving(null)}>
                      Keep event
                    </Button>
                    <Button
                      variant="danger"
                      disabled={busy}
                      onClick={() =>
                        void run(() => writeJob("job-events", "DELETE", undefined, event.id))
                      }
                    >
                      Confirm delete event
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {!loading && events.length === 0 && <p>No timeline events recorded.</p>}
      <form
        className="job-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (review) void save();
          else setReview(true);
        }}
      >
        <h3>{editing ? "Correct event" : "Record an event"}</h3>
        {!editing && (
          <Field label="Event type" htmlFor="job-event-kind">
            <Select
              id="job-event-kind"
              disabled={busy || review}
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "NOTE", label: "Note" },
                { value: "FOLLOW_UP", label: "Follow-up performed" },
                { value: "APPLICATION_SUBMITTED", label: "Submission actually performed" },
              ]}
            />
          </Field>
        )}
        <EffectiveDate
          value={wall}
          onChange={setWall}
          timezone={timezone}
          disabled={busy || review}
        />
        {kind === "FOLLOW_UP" && !editing && (
          <Field
            label="Next follow-up date"
            htmlFor="job-next-follow"
            hint={`Previous schedule: ${application.followUpOn ?? "none"}. Leave blank to clear it. The application stage stays ${application.status}.`}
          >
            <Input
              id="job-next-follow"
              type="text"
              inputMode="numeric"
              pattern="\d{4}-\d{2}-\d{2}"
              placeholder="YYYY-MM-DD"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
              disabled={busy || review}
            />
          </Field>
        )}
        <Field label="Event notes" htmlFor="job-event-notes">
          <textarea
            id="job-event-notes"
            className="field-input"
            rows={3}
            maxLength={kind === "FOLLOW_UP" && !editing ? 9000 : 10000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={busy || review}
          />
        </Field>
        {review && (
          <p className="job-review">
            Confirm {editing ? "event correction" : kind.replaceAll("_", " ").toLowerCase()} at{" "}
            {wall.replace("T", " ")} ({timezone})
            {kind === "FOLLOW_UP" && !editing ? `; next follow-up: ${nextDate || "none"}` : ""}?
          </p>
        )}
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <div className="job-actions">
          <Button
            variant="secondary"
            disabled={busy}
            onClick={review ? () => setReview(false) : reset}
          >
            {review ? "Back" : "Clear editor"}
          </Button>
          <Button type="submit" disabled={busy || loading}>
            {busy ? "Saving…" : review ? "Confirm event" : "Review event"}
          </Button>
        </div>
      </form>
    </section>
  );
}
