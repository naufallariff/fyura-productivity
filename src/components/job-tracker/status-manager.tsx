"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { jobCommand, writeJob } from "@/client/job-tracker";
import type { JobStatus, Outcome } from "@/shared/job-tracker/model";
export function StatusManager({
  statuses,
  onChanged,
  onBusyChange,
}: {
  statuses: JobStatus[];
  onChanged: () => Promise<void>;
  onBusyChange: (busy: boolean) => void;
}) {
  const [editing, setEditing] = useState<JobStatus | null>(null),
    [name, setName] = useState(""),
    [outcome, setOutcome] = useState<Outcome>("open"),
    [position, setPosition] = useState(0);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<"save" | "delete" | "defaults" | null>(null);
  const lock = useRef(false);
  async function run() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    onBusyChange(true);
    setError("");
    try {
      if (confirm === "defaults") await jobCommand("job-statuses/initialize", {});
      if (confirm === "save")
        await writeJob(
          "job-statuses",
          editing ? "PATCH" : "POST",
          { name: name.trim(), outcome, position },
          editing?.id,
        );
      if (confirm === "delete" && editing)
        await writeJob("job-statuses", "DELETE", undefined, editing.id);
      setEditing(null);
      setName("");
      setOutcome("open");
      setPosition(0);
      setConfirm(null);
      await onChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to update statuses.");
    } finally {
      lock.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }
  return (
    <div className="job-form">
      <p className="job-muted">
        Moves between stages are unrestricted. Classification powers counts; names do not imply an
        outcome.
      </p>
      {statuses.length === 0 && (
        <Button variant="secondary" disabled={busy} onClick={() => setConfirm("defaults")}>
          Use standard statuses
        </Button>
      )}
      <ul className="job-status-list">
        {statuses
          .toSorted((a, b) => a.position - b.position || a.name.localeCompare(b.name))
          .map((status) => (
            <li key={status.id}>
              <span>
                {status.name}
                <small>
                  {status.outcome} · order {status.position}
                </small>
              </span>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  setEditing(status);
                  setName(status.name);
                  setOutcome(status.outcome);
                  setPosition(status.position);
                  setConfirm(null);
                }}
              >
                Edit {status.name}
              </Button>
            </li>
          ))}
      </ul>
      <form
        className="job-form"
        onSubmit={(e) => {
          e.preventDefault();
          setConfirm("save");
        }}
      >
        <h3>{editing ? "Edit status" : "Add status"}</h3>
        <Field label="Status name" htmlFor="status-name">
          <Input
            id="status-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
            disabled={busy || !!confirm}
          />
        </Field>
        <Field label="Classification" htmlFor="status-outcome">
          <Select
            id="status-outcome"
            value={outcome}
            onValueChange={(v) => setOutcome(v as Outcome)}
            disabled={busy || !!confirm}
            options={[
              { value: "open", label: "Open" },
              { value: "successful", label: "Successful" },
              { value: "unsuccessful", label: "Unsuccessful" },
              { value: "withdrawn", label: "Withdrawn" },
            ]}
          />
        </Field>
        <Field label="Order" htmlFor="status-position">
          <Input
            id="status-position"
            type="number"
            min={0}
            max={2147483647}
            required
            value={position}
            onChange={(e) => setPosition(e.target.valueAsNumber)}
            disabled={busy || !!confirm}
          />
        </Field>
        <div className="job-actions">
          <Button type="submit" disabled={busy || !!confirm}>
            Review status
          </Button>
          {editing && (
            <>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  setEditing(null);
                  setName("");
                  setConfirm(null);
                }}
              >
                New status
              </Button>
              <Button
                variant="danger"
                disabled={busy || !!confirm}
                onClick={() => setConfirm("delete")}
              >
                Remove from choices
              </Button>
            </>
          )}
        </div>
      </form>
      {confirm && (
        <div className="job-review">
          <p>
            {confirm === "defaults"
              ? "Create Saved, Applied, Screening, Interview, Offer, Rejected and Withdrawn? Only Offer starts successful; all classifications remain editable."
              : confirm === "delete"
                ? `Remove ${editing?.name} from choices? Existing applications and history keep their text. Their metrics become unclassified until you assign another status.`
                : `Save ${name}? Renaming updates current application labels in one transaction. Historical event text stays unchanged; no stage-change event is invented for a vocabulary edit.`}
          </p>
          <div className="job-actions">
            <Button variant="secondary" disabled={busy} onClick={() => setConfirm(null)}>
              Cancel confirmation
            </Button>
            <Button disabled={busy} onClick={() => void run()}>
              Confirm status {confirm === "delete" ? "removal" : "save"}
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
