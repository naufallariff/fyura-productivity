"use client";
import { useCallback, useEffect, useState } from "react";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { readAgentPairRequest, type AgentPairRequest } from "@/shared/agents/pairing";

type Grant = {
  id: string;
  name: string;
  canWrite: boolean;
  expiresAt: string;
  revokedAt: string | null;
};
async function request(path: string, body?: unknown) {
  const r = await fetch("/api/v1/agents" + path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok)
    throw Error(
      "Agent settings unavailable. Pairing requires the reviewed database migration and a signed-in account.",
    );
  return (await r.json()).data;
}
export function AgentPairApproval({
  pair,
  approve,
  busy,
}: {
  pair: AgentPairRequest;
  approve: (write: boolean) => void;
  busy: boolean;
}) {
  const [write, setWrite] = useState(false),
    [confirmed, setConfirmed] = useState(false);
  return (
    <Panel
      title="Approve this agent"
      subtitle="Only approve a pairing you started in your terminal"
      className="full-span"
    >
      <p>
        Client: <strong>{pair.name}</strong>. Compare fingerprint{" "}
        <strong>{pair.challenge.slice(0, 8)}</strong> with your terminal.
      </p>
      <p>
        Read access covers projects/cards, recurring weekly slots and job applications. Optional
        write access covers only creating/updating/moving cards, creating/updating slots, and
        creating/updating applications. No delete, Finance, Notes, checklist or Google access.
      </p>
      <label>
        <Input type="checkbox" checked={write} onChange={(e) => setWrite(e.target.checked)} /> Allow
        the seven supported write operations as well as reads
      </label>
      <label>
        <Input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />{" "}
        I started this pairing and the terminal fingerprint matches
      </label>
      <p>
        Expires in seven days. Revoke here at any time; signing out revokes all agent access. No
        session cookie or agent token is shown or stored in this page.
      </p>
      <Button disabled={!confirmed || busy} onClick={() => approve(write)}>
        {busy ? "Approving…" : "Approve pairing"}
      </Button>
    </Panel>
  );
}
export function AgentPairing() {
  const [pair, setPair] = useState<AgentPairRequest | null>(null),
    [grants, setGrants] = useState<Grant[]>([]),
    [enabled, setEnabled] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const status = await request("");
      setGrants(status.grants);
      setEnabled(status.enabled);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        setPair(readAgentPairRequest(new URLSearchParams(window.location.search)));
      } catch (e) {
        setError((e as Error).message);
      }
      void refresh();
    });
  }, [refresh]);
  async function approve(canWrite: boolean) {
    if (!pair) return;
    setBusy(true);
    setError("");
    try {
      const result = await request("/authorize", {
        challenge: pair.challenge,
        callback: pair.callback,
        name: pair.name,
        canWrite,
      });
      const target = new URL(pair.callback);
      target.searchParams.set("code", result.code);
      target.searchParams.set("state", pair.state);
      window.location.replace(target.href);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  async function revoke(body: { id: string } | { all: true }) {
    setBusy(true);
    setError("");
    try {
      await request("/revoke", body);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {pair && <AgentPairApproval pair={pair} approve={approve} busy={busy || !enabled} />}
      <Panel
        title="Paired agents"
        subtitle="Seven-day, user-bound credentials; client connections are not monitored"
        className="full-span"
      >
        {error && <p role="alert">{error}</p>}
        {!enabled && <p>Agent pairing is not enabled for this app yet.</p>}
        <p>
          Start pairing from your local terminal, then approve its fingerprint here. Credentials are
          protected with Windows DPAPI separately for each origin and client profile.
        </p>
        {grants.length === 0 ? (
          <p>No paired agent credentials loaded.</p>
        ) : (
          <ul>
            {grants.map((g) => (
              <li key={g.id}>
                <strong>{g.name}</strong> · {g.canWrite ? "Read + seven writes" : "Read only"} ·
                expires {g.expiresAt.slice(0, 10)}{" "}
                {g.revokedAt ? (
                  "· Revoked"
                ) : (
                  <Button variant="secondary" disabled={busy} onClick={() => revoke({ id: g.id })}>
                    Revoke {g.name}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <Button variant="secondary" disabled={busy} onClick={() => revoke({ all: true })}>
          Revoke all agent access
        </Button>
      </Panel>
    </>
  );
}
