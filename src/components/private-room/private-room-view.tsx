"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { ModuleAmbientBar } from "@/components/foundation/module-ambient-bar";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Switch } from "@/components/ui/field";
import {
  createPrivateEntryClient,
  deletePrivateEntryClient,
  getPrivateRoomBootstrap,
  getPrivateRoomStatus,
  patchPrivateSettings,
  postPrivateUnlock,
  type PrivateRoomBootstrapPayload,
} from "@/client/private-room";
import {
  BRAIN_REGIONS,
  STATE_TAGS,
  computeRecoveryState,
  summarizeTriggers,
  type BrainRegionId,
  type EntryKind,
  type PrivateEntry,
  type RecoveryPhase,
} from "@/shared/private-room/model";
import { localDate } from "@/shared/daily-tracker/model";
import "./private-room.css";

const Brain3D = dynamic(() => import("./brain-3d").then((m) => m.Brain3D), {
  ssr: false,
  loading: () => (
    <div className="private-brain-fallback">
      <p>Preparing 3D brain view…</p>
    </div>
  ),
});

const KIND_LABELS: Record<EntryKind, string> = {
  clean_day: "Clean day",
  urge_resisted: "Resisted urge",
  lapse: "Slipped once",
};

const PHASE_LABELS: Record<RecoveryPhase, string> = {
  acute: "Stage 1 · Early Reset (Days 1–30)",
  stabilization: "Stage 2 · Settling Down (1–3 mo)",
  release: "Stage 3 · Natural Joy Returning (3–6 mo)",
  consolidation: "Stage 4 · Deep Rewiring (6–12 mo)",
  restored: "Fully Restored · 2027 Goal (100%)",
};

const REGION_COPY: Record<
  BrainRegionId,
  { name: string; shortLabel: string; role: string; impactNote: string; recoveryNote: string }
> = {
  pfc: {
    name: "Front Brain (Self-Control & Focus)",
    shortLabel: "Front Brain",
    role: "Helps you pause before acting and stick to long-term goals.",
    impactNote:
      "When stressed or exhausted, this mental brake gets tired and impulsive choices feel louder.",
    recoveryNote: "Gets stronger with every clean day and every urge you say no to.",
  },
  nac: {
    name: "Reward Center (Dopamine)",
    shortLabel: "Reward Hub",
    role: "Controls motivation, pleasure, and how strongly you crave quick hits.",
    impactNote: "Strong habits numb everyday joy, so normal activities feel boring at first.",
    recoveryNote: "Across months 2 to 6, natural enjoyment of simple daily things steadily returns.",
  },
  amygdala: {
    name: "Stress & Emotion Alarm",
    shortLabel: "Stress Alarm",
    role: "Reacts when you feel stressed, tired, lonely, or anxious.",
    impactNote: "When overactive, small discomfort quickly turns into a strong urge to escape.",
    recoveryNote:
      "Between months 3 and 12, emotional swings calm down and stress triggers lose power.",
  },
  acc: {
    name: "Habit & Trigger Radar",
    shortLabel: "Habit Radar",
    role: "Connects times of day, places, or boredom with automatic routines.",
    impactNote: "Makes certain situations trigger an automatic habit loop before you notice.",
    recoveryNote: "Every time you pick a different action, the old habit pathway weakens.",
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

  const [entryKind, setEntryKind] = useState<EntryKind>("clean_day");
  const [loggedOn, setLoggedOn] = useState(() => localDate(new Date(), timezone));
  const [intensity, setIntensity] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [cueTrigger, setCueTrigger] = useState("");
  const [strategy, setStrategy] = useState("");
  const [notes, setNotes] = useState("");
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
  const settings = data?.settings;
  const today = data?.today ?? localDate(new Date(), timezone);

  const recovery = useMemo(
    () =>
      data
        ? computeRecoveryState(entries, {
            today,
            targetReleaseDays: settings?.targetReleaseDays ?? 180,
            targetFullDays: settings?.targetFullDays ?? 365,
          })
        : null,
    [data, entries, today, settings?.targetReleaseDays, settings?.targetFullDays],
  );

  const triggers = useMemo(() => summarizeTriggers(entries), [entries]);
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
    await postPrivateUnlock({ mode: "lock" });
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

  function handleCreateEntry(event: FormEvent) {
    event.preventDefault();
    if (lockRef.current) return;
    lockRef.current = true;
    setActionError("");
    setStatusNote("");

    const tempId = `temp-${Date.now()}`;
    const optimisticEntry: PrivateEntry = {
      id: tempId,
      loggedOn,
      entryKind,
      intensity: entryKind === "clean_day" ? null : intensity,
      stateTags: selectedTags,
      cueTrigger: cueTrigger.trim() || null,
      strategy: strategy.trim() || null,
      notes: notes.trim() || null,
      occurredAt: new Date().toISOString(),
    };

    const previous = queryClient.getQueryData<PrivateRoomBootstrapPayload>([
      "private-room",
      "bootstrap",
    ]);

    queryClient.setQueryData<PrivateRoomBootstrapPayload>(["private-room", "bootstrap"], (curr) =>
      curr ? { ...curr, entries: [optimisticEntry, ...curr.entries] } : curr,
    );

    setCueTrigger("");
    setStrategy("");
    setNotes("");
    setSelectedTags([]);
    setStatusNote("Saved privately.");

    void createPrivateEntryClient({
      loggedOn,
      entryKind,
      intensity: optimisticEntry.intensity,
      stateTags: optimisticEntry.stateTags,
      cueTrigger: optimisticEntry.cueTrigger,
      strategy: optimisticEntry.strategy,
      notes: optimisticEntry.notes,
      occurredAt: optimisticEntry.occurredAt,
    })
      .then((saved) => {
        queryClient.setQueryData<PrivateRoomBootstrapPayload>(["private-room", "bootstrap"], (curr) =>
          curr
            ? { ...curr, entries: curr.entries.map((item) => (item.id === tempId ? saved : item)) }
            : curr,
        );
      })
      .catch((error) => {
        if (previous) queryClient.setQueryData(["private-room", "bootstrap"], previous);
        setActionError(
          error instanceof Error ? error.message : "Could not save this entry. Try again.",
        );
      })
      .finally(() => {
        lockRef.current = false;
      });
  }

  function handleDeleteEntry(id: string) {
    const previous = queryClient.getQueryData<PrivateRoomBootstrapPayload>([
      "private-room",
      "bootstrap",
    ]);
    queryClient.setQueryData<PrivateRoomBootstrapPayload>(["private-room", "bootstrap"], (curr) =>
      curr ? { ...curr, entries: curr.entries.filter((item) => item.id !== id) } : curr,
    );
    void deletePrivateEntryClient(id).catch((error) => {
      if (previous) queryClient.setQueryData(["private-room", "bootstrap"], previous);
      setActionError(error instanceof Error ? error.message : "Could not delete this entry.");
    });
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
        <h2>
          Quiet the noise.
          <br />
          Rebuild your clarity.
        </h2>
        <p>
          A passcode-locked space to understand triggers, track daily wins, and watch your brain
          recover over 6 to 12 months—kept completely separate from the rest of your workspace.
        </p>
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
          description="Locked personal journal and brain recovery tracker."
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
          description="Locked personal journal and brain recovery tracker, separate from everything else."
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
              {pinBusy ? "Checking…" : pinConfigured ? "Unlock Private Room" : "Save Passcode & Enter"}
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
        description="Understand your triggers, track daily wins, and watch your brain recover over time."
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

      {recovery && (
        <section className="private-kpi-strip" aria-label="Brain clarity and milestones">
          <Panel
            tone="neutral"
            className="private-kpi-tile private-kpi-tile--lime"
            title="Shows how far your focus and self-control have recovered."
          >
            <span>Brain clarity</span>
            <strong className={blurred ? "is-blurred-content" : ""}>
              {recovery.clarityPercent}%
            </strong>
            <small>{PHASE_LABELS[recovery.phase]}</small>
          </Panel>
          <Panel tone="neutral" className="private-kpi-tile">
            <span>6-month release goal</span>
            <strong className={blurred ? "is-blurred-content" : ""}>
              {recovery.releaseProgressPercent}%
            </strong>
            <small>
              {recovery.effectiveCleanDays} / {settings?.targetReleaseDays ?? 180} effective days
            </small>
            <div className="private-progress-bar" aria-hidden="true">
              <span style={{ width: `${recovery.releaseProgressPercent}%` }} />
            </div>
          </Panel>
          <Panel tone="neutral" className="private-kpi-tile">
            <span>2027 full goal (1 year)</span>
            <strong className={blurred ? "is-blurred-content" : ""}>
              {recovery.fullYearProgressPercent}%
            </strong>
            <small>
              {recovery.effectiveCleanDays} / {settings?.targetFullDays ?? 365} effective days
            </small>
            <div className="private-progress-bar" aria-hidden="true">
              <span style={{ width: `${recovery.fullYearProgressPercent}%` }} />
            </div>
          </Panel>
          <Panel tone="neutral" className="private-kpi-tile">
            <span>Streak & urges resisted</span>
            <strong className={blurred ? "is-blurred-content" : ""}>
              {recovery.currentStreak}d · {recovery.resistedCount} resisted
            </strong>
            <small>Best streak: {recovery.longestStreak} days</small>
          </Panel>
        </section>
      )}

      <div className="private-stage-grid">
        <Panel
          tone="ink"
          title="3D Brain Recovery View"
          subtitle="Drag to rotate, scroll to zoom, and click any glowing spot to see how it recovers."
          icon={Sparkles}
          className="private-brain-panel"
        >
          <div className="private-brain-stage">
            {recovery && (
              <Brain3D
                burdenPercent={recovery.burdenPercent}
                clarityPercent={recovery.clarityPercent}
                regionHealth={recovery.regionHealth}
                selectedRegion={selectedRegion}
                onSelectRegion={setSelectedRegion}
                blurred={blurred}
              />
            )}
            <div className="private-brain-overlay">
              <span>Habit burden: {blurred ? "••%" : `${recovery?.burdenPercent ?? 100}%`}</span>
              <div className="private-brain-legend">
                <span className="private-brain-dot private-brain-dot--low">Strained</span>
                <span className="private-brain-dot private-brain-dot--mid">Stabilizing</span>
                <span className="private-brain-dot private-brain-dot--high">Healthy</span>
              </div>
              <span>Inspecting: {activeRegionMeta.shortLabel}</span>
            </div>
          </div>

          <div className="private-region-pills" role="group" aria-label="Brain regions">
            {BRAIN_REGIONS.map((region) => {
              const regionCopy = REGION_COPY[region.id];
              return (
                <button
                  key={region.id}
                  type="button"
                  className={`private-region-pill ${selectedRegion === region.id ? "is-active" : ""}`}
                  onClick={() => setSelectedRegion(region.id)}
                >
                  {regionCopy.shortLabel} ·{" "}
                  {blurred ? "••%" : `${recovery?.regionHealth[region.id] ?? 0}%`}
                </button>
              );
            })}
          </div>

          <div className="private-region-detail">
            <strong>{activeRegionMeta.name}</strong>
            <p>{activeRegionMeta.role}</p>
            <p>
              <strong>Why it feels hard:</strong> {activeRegionMeta.impactNote}
            </p>
            <p>
              <strong>How it heals:</strong> {activeRegionMeta.recoveryNote}
            </p>
          </div>
        </Panel>

        <Panel
          title="Quick daily log"
          subtitle="Log honestly without beating yourself up. If you stay clean 3 days and slip on day 4, your progress does not reset to zero, it only steps back a little."
          className="private-log-panel"
        >
          <form onSubmit={handleCreateEntry} className="private-lock-form">
            <div className="private-kind-grid" role="group" aria-label="Entry type">
              {(["clean_day", "urge_resisted", "lapse"] as EntryKind[]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={`private-kind-button ${entryKind === kind ? "is-active" : ""}`}
                  onClick={() => setEntryKind(kind)}
                >
                  {KIND_LABELS[kind]}
                </button>
              ))}
            </div>

            <Field label="Date" htmlFor="private-log-date">
              <Input
                id="private-log-date"
                type="date"
                value={loggedOn}
                onChange={(e) => setLoggedOn(e.target.value)}
                required
              />
            </Field>

            {entryKind !== "clean_day" && (
              <Field
                label={`How strong was the urge? (${intensity}/10)`}
                htmlFor="private-intensity"
              >
                <Input
                  id="private-intensity"
                  type="range"
                  min={1}
                  max={10}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                />
              </Field>
            )}

            <div className="field">
              <label>How were you feeling?</label>
              <div className="private-tag-grid">
                {STATE_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      className={`private-tag ${active ? "is-active" : ""}`}
                      onClick={() =>
                        setSelectedTags((curr) =>
                          active ? curr.filter((x) => x !== tag.id) : [...curr, tag.id],
                        )
                      }
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Field label="What triggered it? (optional)" htmlFor="private-cue">
              <Input
                id="private-cue"
                placeholder="Time of day, room, app, or thought…"
                value={cueTrigger}
                onChange={(e) => setCueTrigger(e.target.value)}
                maxLength={300}
              />
            </Field>

            <Field label="What helped you respond? (optional)" htmlFor="private-strategy">
              <Input
                id="private-strategy"
                placeholder="Walked away, cold water, put phone down, deep breath…"
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
                maxLength={500}
              />
            </Field>

            <Field label="Short note (optional)" htmlFor="private-notes">
              <textarea
                id="private-notes"
                className="field-input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={10000}
                placeholder="What happened right before, and what can help next time?"
              />
            </Field>

            <Button type="submit" disabled={bootstrapQuery.isLoading}>
              Save entry
            </Button>
            {statusNote && (
              <p role="status" className="field-hint">
                {statusNote}
              </p>
            )}
          </form>
        </Panel>
      </div>

      <div className="private-bottom-grid">
        <Panel
          title="Your trigger patterns"
          subtitle="Feelings and situations that show up most before urges or slips."
        >
          <div className={`private-bars ${blurred ? "is-blurred-content" : ""}`}>
            <Switch
              label="Auto-blur when switching tabs"
              checked={autoBlurOnLeave}
              onChange={(event) => setAutoBlurOnLeave(event.target.checked)}
            />
            {triggers.topStates.length ? (
              triggers.topStates.map((item) => (
                <div key={item.tag} className="private-bar-row">
                  <div className="private-bar-meta">
                    <span>{item.tag.replaceAll("_", " ")}</span>
                    <strong>{item.count}x</strong>
                  </div>
                  <div className="private-bar-track">
                    <div
                      className="private-bar-fill"
                      style={{
                        width: `${Math.min(100, (item.count / Math.max(1, triggers.topStates[0]!.count)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="field-hint">No urge or slip triggers logged yet.</p>
            )}
            {triggers.topCues.length > 0 && (
              <p className="field-hint">
                Common cues: {triggers.topCues.map((c) => `${c.cue} (${c.count})`).join(" · ")}
              </p>
            )}
          </div>
        </Panel>

        <Panel
          title="Private log history"
          subtitle="Only visible after unlocking here. Never mixed into Dashboard or other pages."
        >
          <div className={`private-history-list ${blurred ? "is-blurred-content" : ""}`}>
            {entries.length ? (
              entries.slice(0, 40).map((entry) => (
                <article key={entry.id} className="private-history-item">
                  <div className="private-history-head">
                    <span className={`private-kind-badge private-kind-badge--${entry.entryKind}`}>
                      {KIND_LABELS[entry.entryKind]}
                      {entry.intensity ? ` · ${entry.intensity}/10` : ""}
                    </span>
                    <div className="private-actions">
                      <small>{entry.loggedOn}</small>
                      <button
                        type="button"
                        aria-label={`Delete entry from ${entry.loggedOn}`}
                        onClick={() => handleDeleteEntry(entry.id)}
                      >
                        <Trash2 size={14} />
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
              ))
            ) : (
              <p className="field-hint">Nothing logged yet. Add today’s check-in when you are ready.</p>
            )}
          </div>
        </Panel>
      </div>

      <Dialog
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title="Change passcode"
      >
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
