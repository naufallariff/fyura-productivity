"use client";

import { ScrollHistory } from "@/components/ui/scroll-history";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, Pencil, Trash2 } from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { ModuleAmbientBar } from "@/components/foundation/module-ambient-bar";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Switch } from "@/components/ui/field";
import {
  createPrivateEntryClient,
  updatePrivateEntryClient,
  type PrivateEntryInput,
  deletePrivateEntryClient,
  getPrivateRoomBootstrap,
  getPrivateRoomStatus,
  patchPrivateSettings,
  postPrivateUnlock,
  type PrivateRoomBootstrapPayload,
} from "@/client/private-room";
import {
  BRAIN_REGIONS,
  entryOccurrences,
  type BrainRegionId,
  type PrivateEntry,
} from "@/shared/private-room/model";
import { localDate, minuteClock } from "@/shared/daily-tracker/model";
import { KIND_LABELS, PrivateEntryForm } from "./private-entry-form";
import { HabitTimeline } from "./habit-timeline";
import "./private-room.css";

const Brain3D = dynamic(() => import("./brain-3d").then((m) => m.Brain3D), {
  ssr: false,
  loading: () => (
    <div className="private-brain-fallback">
      <p>Preparing 3D brain view…</p>
    </div>
  ),
});

const REGION_COPY: Record<BrainRegionId, { name: string; role: string; prompt: string }> = {
  pfc: {
    name: "Pause and choose",
    role: "The front of the brain helps you plan and pause before acting.",
    prompt: "What helped you take a moment before responding?",
  },
  nac: {
    name: "Reward and motivation",
    role: "This area helps you notice and seek things that feel rewarding.",
    prompt: "What other activity felt rewarding today?",
  },
  amygdala: {
    name: "Stress and emotion",
    role: "This area helps you notice things that feel important or threatening.",
    prompt: "Were you stressed, tired or worried when the urge showed up?",
  },
  acc: {
    name: "Cues and routines",
    role: "Several areas help you notice conflict and learn which situations cue a routine.",
    prompt: "Was there a time, place or app that set off the habit?",
  },
};

export function PrivateRoomView({ timezone }: { timezone: string }) {
  const queryClient = useQueryClient();

  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [pinBusy, setPinBusy] = useState(false);

  const [blurOverride, setBlurOverride] = useState<boolean | null>(null);
  const [autoBlurOnLeave, setAutoBlurOnLeave] = useState(true);
  const [selectedRegion, setSelectedRegion] = useState<BrainRegionId>("pfc");

  const [editingEntry, setEditingEntry] = useState<PrivateEntry | null>(null);
  const [entryBusy, setEntryBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [statusNote, setStatusNote] = useState("");

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [nextPin, setNextPin] = useState("");
  const lockRef = useRef(false);

  const statusQuery = useQuery({
    queryKey: ["private-room", "status"],
    queryFn: ({ signal }) => getPrivateRoomStatus(signal),
    staleTime: 10_000,
  });

  const unlocked = Boolean(statusQuery.data?.unlocked);
  const pinConfigured = Boolean(statusQuery.data?.pinConfigured);
  const blurred = blurOverride ?? statusQuery.data?.blurMode ?? false;

  const bootstrapQuery = useQuery({
    queryKey: ["private-room", "bootstrap"],
    queryFn: ({ signal }) => getPrivateRoomBootstrap(signal),
    enabled: unlocked,
  });

  // Privacy auto-blur when tab loses visibility or user presses Alt+B
  useEffect(() => {
    const onVisibility = () => {
      if (autoBlurOnLeave && document.hidden) setBlurOverride(true);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setBlurOverride((curr) => !(curr ?? statusQuery.data?.blurMode ?? false));
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [autoBlurOnLeave, statusQuery.data?.blurMode]);

  const data = bootstrapQuery.data;
  const entries = useMemo(() => data?.entries ?? [], [data?.entries]);
  const today = data?.today ?? localDate(new Date(), timezone);

  const activeRegionMeta = REGION_COPY[selectedRegion];

  async function handlePinSubmit(event: FormEvent) {
    event.preventDefault();
    if (pinBusy || !pinInput.trim()) return;
    setPinBusy(true);
    setPinError("");
    try {
      await postPrivateUnlock({
        mode: pinConfigured ? "unlock" : "setup",
        pin: pinInput.trim(),
      });
      setPinInput("");
      await queryClient.invalidateQueries({ queryKey: ["private-room"] });
    } catch (error) {
      setPinError(error instanceof Error ? error.message : "Wrong passcode. Try again.");
    } finally {
      setPinBusy(false);
    }
  }

  async function handleLockNow() {
    if (lockRef.current) return;
    await postPrivateUnlock({ mode: "lock" });
    setEditingEntry(null);
    setBlurOverride(null);
    queryClient.removeQueries({ queryKey: ["private-room", "bootstrap"] });
    await queryClient.invalidateQueries({ queryKey: ["private-room", "status"] });
  }

  function toggleBlur(next: boolean) {
    setBlurOverride(next);
    void patchPrivateSettings({ blurMode: next }).catch(() => {
      // Keep client-side blur even if settings sync fails momentarily
    });
  }

  async function saveEntry(input: PrivateEntryInput, id?: string) {
    if (lockRef.current) throw new Error("Please wait for the current change to finish.");
    lockRef.current = true;
    setEntryBusy(true);
    setStatusNote("");
    try {
      const saved = id
        ? await updatePrivateEntryClient(id, input)
        : await createPrivateEntryClient(input);
      queryClient.setQueryData<PrivateRoomBootstrapPayload>(
        ["private-room", "bootstrap"],
        (current) => {
          if (!current) return current;
          const nextEntries = [saved, ...current.entries.filter((item) => item.id !== saved.id)];
          nextEntries.sort(
            (a, b) =>
              b.loggedOn.localeCompare(a.loggedOn) || b.occurredAt.localeCompare(a.occurredAt),
          );
          return { ...current, entries: nextEntries };
        },
      );
      if (id) setEditingEntry(null);
      setStatusNote(id ? "Entry updated." : "Entry saved privately.");
    } finally {
      lockRef.current = false;
      setEntryBusy(false);
    }
  }

  async function handleDeleteEntry(id: string) {
    if (lockRef.current) return;
    lockRef.current = true;
    setEntryBusy(true);
    setActionError("");
    setStatusNote("");
    try {
      await deletePrivateEntryClient(id);
      queryClient.setQueryData<PrivateRoomBootstrapPayload>(
        ["private-room", "bootstrap"],
        (current) =>
          current
            ? { ...current, entries: current.entries.filter((item) => item.id !== id) }
            : current,
      );
      setStatusNote("Entry deleted.");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not delete this entry.");
    } finally {
      lockRef.current = false;
      setEntryBusy(false);
    }
  }

  async function handleChangePin(event: FormEvent) {
    event.preventDefault();
    setPinBusy(true);
    setPinError("");
    try {
      await postPrivateUnlock({
        mode: "change",
        currentPin: currentPin.trim(),
        newPin: nextPin.trim(),
      });
      setCurrentPin("");
      setNextPin("");
      setPinModalOpen(false);
      setStatusNote("Passcode updated.");
    } catch (error) {
      setPinError(
        error instanceof Error
          ? error.message
          : "Could not change passcode. Check your current passcode and try again.",
      );
    } finally {
      setPinBusy(false);
    }
  }

  const heroBanner = (
    <Panel tone="ink" className="private-intro">
      <HeroOrbits variant="daily" />
      <div>
        <span className="eyebrow">PRIVATE SANCTUARY</span>
        <h2>Your private journal</h2>
        <p>Review your habits, urges and triggers in a passcode-locked journal.</p>
      </div>
      <span className="private-intro-icon" aria-hidden="true">
        <ShieldCheck size={34} />
      </span>
    </Panel>
  );

  if (statusQuery.isLoading) {
    return (
      <div className="private-workspace">
        <PageHeading
          eyebrow="Private space"
          title="Private room"
          description="Locked personal journal and habit tracker."
        />
        {heroBanner}
        <Panel>
          <p>Checking lock status…</p>
        </Panel>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="private-workspace">
        <PageHeading
          eyebrow="Private space"
          title="Private room"
          description="Locked personal journal and habit tracker, separate from everything else."
        />
        {heroBanner}
        <Panel tone="ink" className="private-lock-card">
          <div className="private-actions">
            <ShieldCheck size={24} />
            <h2>{pinConfigured ? "Enter your private passcode" : "Set a private passcode"}</h2>
          </div>
          <p className="field-hint">
            {pinConfigured
              ? "This lock is separate from your Google sign-in. Your entries stay hidden until unlocked."
              : "Pick a 4–12 character passcode to keep this room private."}
          </p>
          <form onSubmit={(e) => void handlePinSubmit(e)} className="private-lock-form">
            <Field label={pinConfigured ? "Passcode" : "New passcode"} htmlFor="private-pin">
              <Input
                id="private-pin"
                type="password"
                autoComplete="off"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                minLength={4}
                maxLength={12}
                required
                autoFocus
                disabled={pinBusy}
              />
            </Field>
            {pinError && (
              <p role="alert" className="field-error">
                {pinError}
              </p>
            )}
            <Button type="submit" disabled={pinBusy || pinInput.trim().length < 4}>
              <Lock size={16} aria-hidden="true" />
              {pinBusy
                ? "Checking…"
                : pinConfigured
                  ? "Unlock Private Room"
                  : "Save Passcode & Enter"}
            </Button>
          </form>
        </Panel>
      </div>
    );
  }

  return (
    <div className="private-workspace">
      <PageHeading
        eyebrow="Private & separate"
        title="Private room"
        description="Review your check-ins, triggers and progress over time."
      />

      {heroBanner}

      <ModuleAmbientBar caption="Protected & isolated." timezone={timezone} />

      <div className="private-hero-actions">
        <Button
          variant={blurred ? "primary" : "secondary"}
          onClick={() => toggleBlur(!blurred)}
          aria-pressed={blurred}
          title="Hide numbers and text right away (Alt+B)"
        >
          {blurred ? <Eye size={16} /> : <EyeOff size={16} />}
          {blurred ? "Show screen" : "Blur / Hide"}
        </Button>
        <Button variant="secondary" onClick={() => setPinModalOpen(true)}>
          <KeyRound size={16} />
          Passcode
        </Button>
        <Button variant="ghost" onClick={() => void handleLockNow()}>
          <Lock size={16} />
          Lock now
        </Button>
      </div>

      {actionError && (
        <div role="alert" className="notice">
          {actionError}
        </div>
      )}

      {statusNote && (
        <p role="status" className="field-hint">
          {statusNote}
        </p>
      )}
      {blurred || !data ? (
        <Panel title="Habit analytics">
          <p role="status">
            {blurred
              ? "Show screen to see your reports."
              : bootstrapQuery.isError
                ? "Reports unavailable."
                : "Loading reports..."}
          </p>
        </Panel>
      ) : (
        <HabitTimeline entries={entries} today={today} />
      )}

      <div className="private-stage-grid">
        <Panel
          tone="ink"
          title="3D Brain"
          subtitle="Drag to rotate. Select a spot to learn what it does."
          className="private-brain-panel"
        >
          <div className="private-brain-stage">
            <Brain3D
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              blurred={blurred}
            />
          </div>
          <div className="private-region-pills" role="group" aria-label="Brain topics">
            {BRAIN_REGIONS.map(({ id }) => (
              <button
                key={id}
                type="button"
                className={`private-region-pill ${selectedRegion === id ? "is-active" : ""}`}
                aria-pressed={selectedRegion === id}
                onClick={() => setSelectedRegion(id)}
              >
                {REGION_COPY[id].name}
              </button>
            ))}
          </div>
          <div className="private-region-detail">
            <strong>{activeRegionMeta.name}</strong>
            <p>{activeRegionMeta.role}</p>
            <p>{activeRegionMeta.prompt}</p>
          </div>
          <small className="field-hint">
            Educational illustration. The colors mark areas you can explore.
          </small>
        </Panel>

        <Panel
          title="Quick daily log"
          subtitle="Choose the entry type that matches what happened."
          className="private-log-panel"
        >
          {blurred && <p className="field-hint">Show screen to log an entry.</p>}
          <div hidden={blurred}>
            <PrivateEntryForm
              today={today}
              disabled={!data || blurred || entryBusy}
              onSave={(input) => saveEntry(input)}
            />
          </div>
        </Panel>
      </div>

      <Panel
        title="Private log history"
        subtitle="Only visible after unlocking here. Never mixed into Dashboard or other pages."
      >
        <Switch
          label="Auto-blur when switching tabs"
          checked={autoBlurOnLeave}
          onChange={(event) => setAutoBlurOnLeave(event.target.checked)}
        />
        {blurred ? (
          <p className="field-hint">Show screen to see or edit entries.</p>
        ) : entries.length ? (
          <ScrollHistory
            items={entries}
            label="Private log history"
            className="private-history-list"
          >
            {(entry) => (
              <article key={entry.id} className="private-history-item">
                <div className="private-history-head">
                  <span className={`private-kind-badge private-kind-badge--${entry.entryKind}`}>
                    {KIND_LABELS[entry.entryKind]}
                    {entry.entryKind !== "clean_day" && ` × ${entryOccurrences(entry)}`}
                    {entry.intensity ? ` · ${entry.intensity}/10` : ""}
                  </span>
                  <div className="private-actions">
                    <small>
                      {entry.loggedOn}
                      {entry.happenedMinute == null
                        ? ""
                        : ` · ${minuteClock(entry.happenedMinute)}`}
                    </small>
                    <button
                      type="button"
                      className="private-history-action"
                      disabled={entryBusy}
                      aria-label={`Edit entry from ${entry.loggedOn}`}
                      onClick={() => setEditingEntry(entry)}
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="private-history-action private-history-action--delete"
                      disabled={entryBusy}
                      aria-label={`Delete entry from ${entry.loggedOn}`}
                      onClick={() => void handleDeleteEntry(entry.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {entry.stateTags.length > 0 && (
                  <small>
                    Feeling: {entry.stateTags.map((tag) => tag.replaceAll("_", " ")).join(", ")}
                  </small>
                )}
                {entry.cueTrigger && <p>Trigger: {entry.cueTrigger}</p>}
                {entry.strategy && <p>Action: {entry.strategy}</p>}
                {entry.notes && <p>{entry.notes}</p>}
              </article>
            )}
          </ScrollHistory>
        ) : (
          <p className="field-hint">Nothing logged yet. Add today’s check-in when you are ready.</p>
        )}
      </Panel>

      {editingEntry && (
        <Dialog
          open={!blurred}
          onClose={() => {
            if (!entryBusy) setEditingEntry(null);
          }}
          title="Edit private log"
        >
          <PrivateEntryForm
            key={editingEntry.id}
            today={today}
            initial={editingEntry}
            disabled={blurred}
            onSave={(input) => saveEntry(input, editingEntry.id)}
            onCancel={() => setEditingEntry(null)}
          />
        </Dialog>
      )}

      <Dialog open={pinModalOpen} onClose={() => setPinModalOpen(false)} title="Change passcode">
        <form onSubmit={(e) => void handleChangePin(e)} className="private-lock-form">
          <Field label="Current passcode" htmlFor="current-private-pin">
            <Input
              id="current-private-pin"
              type="password"
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value)}
              minLength={4}
              maxLength={12}
              required
            />
          </Field>
          <Field label="New passcode" htmlFor="next-private-pin">
            <Input
              id="next-private-pin"
              type="password"
              value={nextPin}
              onChange={(e) => setNextPin(e.target.value)}
              minLength={4}
              maxLength={12}
              required
            />
          </Field>
          {pinError && (
            <p role="alert" className="field-error">
              {pinError}
            </p>
          )}
          <div className="dialog-actions">
            <Button variant="secondary" onClick={() => setPinModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pinBusy}>
              Save new passcode
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
