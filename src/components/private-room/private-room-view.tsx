"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, Pencil, Trash2 } from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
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
  computeRecoveryState,
  entryOccurrences,
  type BrainRegionId,
  type PrivateEntry,
} from "@/shared/private-room/model";
import { summarizeHabitTimeline, type HabitPeriod } from "@/shared/private-room/timeline";
import { localDate, minuteClock } from "@/shared/daily-tracker/model";
import { PrivateEntryForm } from "./private-entry-form";
import {
  BrainRadarChart,
  ClarityRadialArc,
  DailyPatternChart,
  EmotionPolarRose,
  SparklineArea,
  TriggerTimeHeatmap,
} from "./private-charts";
import "@/styles/modules/private-room.css";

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
  const [selectedRegion, setSelectedRegion] = useState<BrainRegionId>("nac");
  const [rangeDays, setRangeDays] = useState<HabitPeriod>(14);
  const [rhythmMode, setRhythmMode] = useState<"lollipop" | "spline">("lollipop");
  const [rightMode, setRightMode] = useState<"heatmap" | "polar">("heatmap");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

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
  const activeSelectedDate = selectedDate ?? today;

  const targetReleaseDays = data?.settings.targetReleaseDays ?? 30;
  const targetFullDays = data?.settings.targetFullDays ?? 365;

  const recovery = useMemo(
    () =>
      computeRecoveryState(entries, {
        today,
        targetReleaseDays,
        targetFullDays,
      }),
    [entries, today, targetReleaseDays, targetFullDays],
  );

  const timeline30 = useMemo(() => summarizeHabitTimeline(entries, today, 30), [entries, today]);
  const timelineActive = useMemo(
    () => summarizeHabitTimeline(entries, today, rangeDays),
    [entries, today, rangeDays],
  );
  const last7Days = useMemo(() => timeline30.days.slice(-7), [timeline30.days]);
  const prev7Days = useMemo(() => timeline30.days.slice(-14, -7), [timeline30.days]);

  const rollingPct = useMemo(() => {
    const logged = last7Days.filter((d) => d.status !== "missing").length;
    const clean = last7Days.filter((d) => d.status !== "missing" && d.status !== "slip").length;
    return logged > 0 ? Math.round((clean / logged) * 100) : 0;
  }, [last7Days]);

  const rollingDelta = useMemo(() => {
    const pLogged = prev7Days.filter((d) => d.status !== "missing").length;
    const pClean = prev7Days.filter((d) => d.status !== "missing" && d.status !== "slip").length;
    const prevPct = pLogged > 0 ? Math.round((pClean / pLogged) * 100) : rollingPct;
    return rollingPct - prevPct;
  }, [prev7Days, rollingPct]);

  const clarityStageLabel =
    recovery.clarityPercent >= 75
      ? "Clear & Steady"
      : recovery.clarityPercent >= 40
        ? "Getting Brighter"
        : recovery.clarityPercent >= 20
          ? "Starting to Clear"
          : "Initial Fog";

  const activeRegionMeta = REGION_COPY[selectedRegion];
  const activeRegionShort =
    BRAIN_REGIONS.find((r) => r.id === selectedRegion)?.shortLabel ?? selectedRegion.toUpperCase();

  const selectedDayInfo = useMemo(() => {
    const day = timelineActive.days.find((d) => d.date === activeSelectedDate);
    if (!day || day.status === "missing") return "No log";
    if (day.status === "slip") return "Slip recorded";
    if (day.status === "resisted") return "Resisted urge";
    return "Clean day";
  }, [timelineActive.days, activeSelectedDate]);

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

  const heroBanner = null;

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
    <div className="priv-hub">
      <header className="priv-header">
        <div>
          <span className="priv-eyebrow">PRIVATE ROOM</span>
          <h1>Habit Recovery</h1>
          <p className="priv-sub">Your brain clears as clean days accumulate.</p>
        </div>

        <div className="priv-header-right">
          <ModuleAmbientBar caption="Protected & isolated." timezone={timezone} />
          <div className="priv-top-actions">
            <button
              type="button"
              className={`priv-top-pill ${blurred ? "is-lime" : ""}`}
              onClick={() => toggleBlur(!blurred)}
              aria-pressed={blurred}
              title="Hide numbers and text right away (Alt+B)"
            >
              {blurred ? <Eye size={14} /> : <EyeOff size={14} />}
              {blurred ? "Show screen" : "Blur / Hide"}
            </button>
            <button type="button" className="priv-top-pill" onClick={() => setPinModalOpen(true)}>
              <KeyRound size={14} />
              Passcode
            </button>
            <button type="button" className="priv-top-pill" onClick={() => void handleLockNow()}>
              <Lock size={14} />
              Lock now
            </button>
          </div>
        </div>
      </header>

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

      {/* TOP 4 KPI CARDS */}
      <div className="priv-kpi-4">
        <div className="priv-card priv-kpi-split">
          <div>
            <span className="priv-kpi-label">Brain Clarity</span>
            <div className="priv-kpi-big priv-num">
              {blurred ? "••%" : `${Math.round(recovery.clarityPercent)}%`}
            </div>
            <span className="priv-stage-pill">
              <i />
              {clarityStageLabel}
            </span>
          </div>
          <ClarityRadialArc clarityPct={blurred ? 0 : recovery.clarityPercent} />
        </div>

        <div className="priv-card priv-kpi-stack">
          <div className="priv-kpi-head">
            <span className="priv-kpi-label">Clean Streak</span>
            <span className="priv-badge-soft priv-num">
              Best {blurred ? "•" : `${recovery.longestStreak}d`}
            </span>
          </div>
          <div className="priv-kpi-big priv-num">
            {blurred ? "••" : `${recovery.currentStreak} Days`}
          </div>
          <div className="priv-bead-ribbon" aria-label="Last 7 days status">
            {last7Days.map((d) => (
              <span
                key={d.date}
                title={d.date}
                className={`priv-bead is-${blurred ? "missing" : d.status}`}
              />
            ))}
          </div>
        </div>

        <div className="priv-card priv-kpi-split">
          <div>
            <span className="priv-kpi-label">Effective Days</span>
            <div className="priv-kpi-big priv-num">
              {blurred ? "••" : Math.round(recovery.effectiveCleanDays)}
            </div>
            <span className="priv-kpi-sub priv-num">Target {targetReleaseDays} days</span>
          </div>
          <div className="priv-waffle" aria-hidden="true">
            {Array.from({ length: 100 }, (_, i) => {
              const activeDots = blurred
                ? 0
                : Math.max(
                    0,
                    Math.min(
                      100,
                      Math.round((recovery.effectiveCleanDays / targetReleaseDays) * 100),
                    ),
                  );
              const filled = i < activeDots;
              return (
                <span key={i} className={filled ? (i % 7 === 0 ? "is-lime" : "is-aqua") : ""} />
              );
            })}
          </div>
        </div>

        <div className="priv-card priv-kpi-split">
          <div>
            <span className="priv-kpi-label">Slip-Free (7 Days)</span>
            <div className="priv-kpi-big priv-num">{blurred ? "••%" : `${rollingPct}%`}</div>
            <span className={`priv-delta-pill priv-num ${rollingDelta >= 0 ? "is-pos" : "is-neg"}`}>
              {rollingDelta >= 0 ? "+" : ""}
              {rollingDelta}% rhythm
            </span>
          </div>
          <SparklineArea days={last7Days} />
        </div>
      </div>

      {/* ROW 1: 7-COL 3D BRAIN + RADAR | 5-COL QUICK LOG FORM */}
      <div className="priv-grid-12">
        <div className="priv-col-7 priv-card priv-brain-card">
          <div className="priv-card-head">
            <div>
              <h2>3D Brain Visual</h2>
              <p className="priv-muted">
                Dark fog clears as clean days build. Drag to rotate or click a region.
              </p>
            </div>
            <div className="priv-region-pills" role="group" aria-label="Brain regions">
              {BRAIN_REGIONS.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  className={selectedRegion === reg.id ? "is-active" : ""}
                  aria-pressed={selectedRegion === reg.id}
                  onClick={() => setSelectedRegion(reg.id)}
                >
                  {reg.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="priv-brain-stage">
            <div className="priv-brain-badge">
              <i />
              <span>{clarityStageLabel}</span>
            </div>
            <Brain3D
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              blurred={blurred}
              clarityPercent={recovery.clarityPercent}
              regionHealth={recovery.regionHealth}
            />
            <span className="priv-brain-hint">Drag to rotate · Click region node</span>
          </div>

          <div className="priv-brain-bottom">
            <div className="priv-region-info">
              <div className="priv-region-info-head">
                <strong>
                  {activeRegionShort} · {activeRegionMeta.name}
                </strong>
                <span className="priv-num">
                  {blurred ? "••%" : `${Math.round(recovery.regionHealth[selectedRegion])}%`}
                </span>
              </div>
              <p>{activeRegionMeta.role}</p>
            </div>
            <div className="priv-radar-box">
              <BrainRadarChart scores={recovery.regionHealth} />
            </div>
          </div>
        </div>

        <div className="priv-col-5 priv-card">
          {blurred ? (
            <p className="priv-muted">Show screen to log an entry.</p>
          ) : (
            <PrivateEntryForm
              today={activeSelectedDate}
              key={activeSelectedDate}
              disabled={!data || blurred || entryBusy}
              onSave={(input) => saveEntry(input)}
            />
          )}
        </div>
      </div>

      {/* ROW 2: 6-COL LOLLIPOP/TREND | 6-COL HEATMAP/POLAR */}
      <div className="priv-grid-12">
        <div className="priv-col-6 priv-card priv-chart-card">
          <div className="priv-card-head">
            <div>
              <h2>Daily Pattern &amp; Recovery Trend</h2>
              <p className="priv-muted priv-num">
                {activeSelectedDate} · {selectedDayInfo}
              </p>
            </div>
            <div className="priv-switch-pair">
              <div className="priv-seg">
                <button
                  type="button"
                  className={rhythmMode === "lollipop" ? "is-aqua" : ""}
                  onClick={() => setRhythmMode("lollipop")}
                >
                  Lollipop
                </button>
                <button
                  type="button"
                  className={rhythmMode === "spline" ? "is-aqua" : ""}
                  onClick={() => setRhythmMode("spline")}
                >
                  Trend
                </button>
              </div>
              <div className="priv-seg">
                {([7, 14, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={rangeDays === d ? "is-lime" : ""}
                    onClick={() => setRangeDays(d)}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </div>
          </div>

          {blurred || !data ? (
            <p className="priv-muted">Show screen to view pattern chart.</p>
          ) : (
            <DailyPatternChart
              days={timelineActive.days}
              mode={rhythmMode}
              selectedDate={activeSelectedDate}
              onSelectDate={setSelectedDate}
            />
          )}
        </div>

        <div className="priv-col-6 priv-card priv-chart-card">
          <div className="priv-card-head">
            <div>
              <h2>Trigger &amp; Time Map</h2>
              <p className="priv-muted">Vulnerable hours and dominant states.</p>
            </div>
            <div className="priv-seg">
              <button
                type="button"
                className={rightMode === "heatmap" ? "is-lime" : ""}
                onClick={() => setRightMode("heatmap")}
              >
                Heatmap
              </button>
              <button
                type="button"
                className={rightMode === "polar" ? "is-lime" : ""}
                onClick={() => setRightMode("polar")}
              >
                Emotion Polar
              </button>
            </div>
          </div>

          {blurred || !data ? (
            <p className="priv-muted">Show screen to view trigger map.</p>
          ) : rightMode === "heatmap" ? (
            <TriggerTimeHeatmap entries={entries} />
          ) : (
            <EmotionPolarRose entries={entries} />
          )}
        </div>
      </div>

      {/* ROW 3: VISUAL LOG HISTORY STRIP + 5-COL CARDS */}
      <div className="priv-card priv-history-card">
        <div className="priv-card-head">
          <div>
            <h2>Visual Log History</h2>
            <p className="priv-muted">Daily footprint — click a card to edit or remove.</p>
          </div>
          <div className="priv-day-strip">
            {timeline30.days.slice(-14).map((d) => (
              <button
                key={d.date}
                type="button"
                className={`priv-strip-dot ${d.date === activeSelectedDate ? "is-selected" : ""}`}
                onClick={() => setSelectedDate(d.date)}
              >
                <span>{d.date.slice(5)}</span>
                <i className={`is-${blurred ? "missing" : d.status}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="priv-history-switch-row">
          <Switch
            label="Auto-blur when switching tabs"
            checked={autoBlurOnLeave}
            onChange={(event) => setAutoBlurOnLeave(event.target.checked)}
          />
        </div>

        {blurred ? (
          <p className="priv-muted">Show screen to view or edit entries.</p>
        ) : entries.length === 0 ? (
          <p className="priv-muted">Nothing logged yet. Add today’s check-in when you are ready.</p>
        ) : (
          <div className="priv-history-grid">
            {entries.slice(0, 10).map((entry) => {
              const badgeClass =
                entry.entryKind === "lapse"
                  ? "is-slip"
                  : entry.entryKind === "urge_resisted"
                    ? "is-resisted"
                    : "is-clean";
              const count = entryOccurrences(entry);
              const badgeText =
                entry.entryKind === "clean_day"
                  ? "Clean Day"
                  : entry.entryKind === "urge_resisted"
                    ? count > 1
                      ? `Resisted (${count}x)`
                      : "Resisted Urge"
                    : count > 1
                      ? `Slip (${count}x)`
                      : "Slip";
              const stateText = entry.stateTags.length
                ? entry.stateTags.map((t) => t.replaceAll("_", " ")).join(", ")
                : "Calm";
              return (
                <article key={entry.id} className="priv-hist-card">
                  <div className="priv-hist-top">
                    <span className={`priv-hist-badge ${badgeClass}`}>{badgeText}</span>
                    <span className="priv-hist-date priv-num">
                      {entry.loggedOn}
                      {entry.happenedMinute != null
                        ? ` · ${minuteClock(entry.happenedMinute)}`
                        : ""}
                    </span>
                  </div>

                  <div className="priv-hist-body">
                    <strong>
                      {stateText}
                      {entry.cueTrigger ? ` · ${entry.cueTrigger}` : ""}
                    </strong>
                    <p>{entry.notes || "No note added."}</p>
                  </div>

                  <div className="priv-hist-foot">
                    <span>{entry.strategy || "Steady pace"}</span>
                    <div className="priv-hist-actions">
                      <button
                        type="button"
                        disabled={entryBusy}
                        aria-label={`Edit entry from ${entry.loggedOn}`}
                        onClick={() => setEditingEntry(entry)}
                      >
                        <Pencil size={13} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={entryBusy}
                        aria-label={`Delete entry from ${entry.loggedOn}`}
                        onClick={() => void handleDeleteEntry(entry.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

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
