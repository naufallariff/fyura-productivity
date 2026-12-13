"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { JobSheetStatus } from "@/shared/job-tracker/sheets";
import { requestJson } from "@/client/http";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";

const endpoint = "/api/v1/job-tracker/sheets";
async function sendSync(resolutions: Record<string, "app" | "sheet">) {
  const response = await fetch(endpoint, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resolutions }),
    signal: AbortSignal.timeout(90000),
  });
  const body = await response.json();
  if (!response.ok)
    throw new Error(
      body.error?.message ??
        "Sync was not confirmed. Check the connection and reconcile with Sync now.",
    );
  return body.data as { pulled: number; pushed: number };
}
export function JobSheetsConnection({
  onSynced,
  initialStatus,
}: {
  onSynced: () => Promise<void>;
  initialStatus?: JobSheetStatus;
}) {
  const [status, setStatus] = useState<JobSheetStatus | null>(initialStatus ?? null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState(false);
  const [choices, setChoices] = useState<Record<string, "app" | "sheet">>({});
  const [wrongOrigin, setWrongOrigin] = useState(false);
  const statusRef = useRef(status),
    lock = useRef(false),
    revision = useRef(0),
    schedule = useRef(() => {});
  const id = useId();
  const refresh = useCallback(async () => {
    const next = await requestJson<JobSheetStatus>(endpoint);
    statusRef.current = next;
    setStatus(next);
    setWrongOrigin(!!next.appOrigin && next.appOrigin !== window.location.origin);
    return next;
  }, []);
  const sync = useCallback(
    async (resolutions: Record<string, "app" | "sheet"> = {}) => {
      const current = statusRef.current;
      if (lock.current || !current?.enabled || !current.writeAccess) return;
      if (current.appOrigin && current.appOrigin !== window.location.origin) {
        setError("Open the configured app address before syncing.");
        return;
      }
      lock.current = true;
      setBusy(true);
      setError("");
      const startedRevision = revision.current;
      statusRef.current = { ...current, lastAttemptAt: new Date().toISOString() };
      setStatus(statusRef.current);
      try {
        const result = await sendSync(resolutions);
        const next = await refresh();
        await onSynced();
        setChoices({});
        setMessage(
          `${result.pulled} changes read from Sheets · ${result.pushed} changes sent${next.conflicts.length ? ` · ${next.conflicts.length} conflicts need review` : ""}.`,
        );
        setPending(revision.current !== startedRevision);
      } catch (failure) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Sync could not finish. Use Sync now to reconcile.",
        );
      } finally {
        lock.current = false;
        setBusy(false);
        if (revision.current !== startedRevision) schedule.current();
      }
    },
    [refresh, onSynced],
  );
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const queue = () => {
      const current = statusRef.current;
      if (!current?.enabled || !current.writeAccess || current.conflicts.length) return;
      if (current.appOrigin && current.appOrigin !== window.location.origin) return;
      clearTimeout(timer);
      const since = current.lastAttemptAt
        ? Date.now() - Date.parse(current.lastAttemptAt)
        : Infinity;
      timer = setTimeout(
        () => {
          if (active) void sync();
        },
        Math.max(5000, 61000 - since),
      );
    };
    schedule.current = queue;
    const changed = () => {
      revision.current++;
      setPending(true);
      queue();
    };
    const focused = () => {
      const current = statusRef.current;
      if (
        current?.enabled &&
        (!current.lastAttemptAt || Date.now() - Date.parse(current.lastAttemptAt) >= 300000)
      )
        queue();
    };
    void requestJson<JobSheetStatus>(endpoint)
      .then((next) => {
        if (active) {
          statusRef.current = next;
          setStatus(next);
          setWrongOrigin(!!next.appOrigin && next.appOrigin !== window.location.origin);
          focused();
        }
      })
      .catch((failure) => {
        if (active)
          setError(
            failure instanceof Error ? failure.message : "Could not load Sheets connection.",
          );
      });
    window.addEventListener("fyura-jobs-changed", changed);
    window.addEventListener("focus", focused);
    return () => {
      active = false;
      clearTimeout(timer);
      schedule.current = () => {};
      window.removeEventListener("fyura-jobs-changed", changed);
      window.removeEventListener("focus", focused);
    };
  }, [refresh, sync]);
  async function configure(enabled: boolean) {
    if (wrongOrigin) {
      setError("Open the configured app address before changing the Sheets connection.");
      return;
    }
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const next = await requestJson<JobSheetStatus>(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ enabled }),
      });
      statusRef.current = next;
      setStatus(next);
      if (!enabled) setPending(false);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Could not change the Sheets connection.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
    if (enabled && statusRef.current?.enabled) await sync();
  }
  return (
    <section className="job-sheets-connection" aria-label="Job Sheets connection">
      <div className="job-toolbar">
        <div>
          <h3>Google Sheets</h3>
          <p className="job-muted">
            Saved applications stay available between syncs. Sync changes across the three Job tabs.
          </p>
        </div>
        <div className="job-actions">
          {wrongOrigin && status?.appOrigin && (
            <a className="button button--secondary" href={`${status.appOrigin}/jobs`}>
              Open configured app
            </a>
          )}
          {status && (
            <a
              className="button button--ghost"
              href={`https://docs.google.com/spreadsheets/d/${status.spreadsheetId}/edit#gid=495146129`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open sheet
            </a>
          )}
          {status && !status.writeAccess && (
            <form action="/api/v1/google/connect" method="get">
              <input type="hidden" name="features" value="jobSheets" />
              <input type="hidden" name="returnTo" value="/jobs" />
              <Button type="submit" variant="secondary">
                Enable Sheets access
              </Button>
            </form>
          )}
          {status?.writeAccess && !status.enabled && (
            <Button
              variant="secondary"
              disabled={busy || wrongOrigin}
              onClick={() => void configure(true)}
            >
              Link Job Sheets
            </Button>
          )}
          {status?.enabled && (
            <>
              <Button
                variant="secondary"
                disabled={busy || wrongOrigin || !status.writeAccess}
                onClick={() => void sync(choices)}
              >
                {busy ? "Syncing…" : "Sync now"}
              </Button>
              <Button
                variant="ghost"
                disabled={busy || wrongOrigin}
                onClick={() => void configure(false)}
              >
                Unlink
              </Button>
            </>
          )}
        </div>
      </div>
      <p className="job-muted" role="status">
        {!status
          ? "Checking connection…"
          : !status.writeAccess
            ? "Reconnect Google to allow Sheets writes. No session token is needed here."
            : !status.enabled
              ? "Not linked. Linking starts a comparison before changes are applied."
              : pending
                ? "Database changes are waiting to sync."
                : status.lastSyncedAt
                  ? `Last checked: ${new Date(status.lastSyncedAt).toLocaleString()}`
                  : "Linked. No sync has completed yet."}
      </p>
      {status?.enabled && (
        <p className="job-muted">
          Edits sync after a short delay while this page is open, at most once a minute. Use Sync
          now after editing Sheets. No continuous polling. Archive records instead of deleting rows.
        </p>
      )}
      {wrongOrigin && (
        <p className="job-muted">
          This address differs from the configured sign-in address. Open the configured app to save
          and sync securely.
        </p>
      )}
      {message && (
        <p className="job-muted" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="is-error" role="alert">
          {error}
        </p>
      )}
      {!!status?.conflicts.length && (
        <details className="job-sync-conflicts">
          <summary>{status.conflicts.length} conflicts · review before resolving</summary>
          <ul>
            {status.conflicts.map((conflict, index) => (
              <li key={conflict.key}>
                <strong>{conflict.label}</strong>
                {!conflict.app || !conflict.sheet ? (
                  <p>
                    A record is missing from one side. Choose the existing side to restore it; no
                    deletion is applied automatically.
                  </p>
                ) : null}
                <dl>
                  {conflict.changes?.map((change) => (
                    <div key={change.field}>
                      <dt>{change.field}</dt>
                      <dd>
                        <strong>App:</strong> {change.app}
                        <br />
                        <strong>Sheets:</strong> {change.sheet}
                      </dd>
                    </div>
                  ))}
                </dl>
                <Field label="Keep this version" htmlFor={`${id}-${index}`}>
                  <Select
                    id={`${id}-${index}`}
                    value={choices[conflict.key] ?? ""}
                    onValueChange={(value) =>
                      setChoices((current) => {
                        const next = { ...current };
                        if (value === "app" || value === "sheet") next[conflict.key] = value;
                        else delete next[conflict.key];
                        return next;
                      })
                    }
                    options={[
                      { value: "", label: "Choose a version" },
                      ...(conflict.app ? [{ value: "app", label: "Use app" }] : []),
                      ...(conflict.sheet ? [{ value: "sheet", label: "Use Sheets" }] : []),
                    ]}
                  />
                </Field>
              </li>
            ))}
          </ul>
          <p>Review both versions, choose which to keep, then press Sync now after the cooldown.</p>
        </details>
      )}
    </section>
  );
}
