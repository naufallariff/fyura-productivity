export type EntryKind = "clean_day" | "urge_resisted" | "lapse";
export const MAX_OCCURRENCE_COUNT = 999;

export function entryOccurrences(entry: { entryKind: EntryKind; occurrenceCount?: number }) {
  return entry.entryKind === "clean_day" ? 0 : (entry.occurrenceCount ?? 1);
}

export type BrainRegionId = "pfc" | "nac" | "amygdala" | "acc";
export type RecoveryPhase = "acute" | "stabilization" | "release" | "consolidation" | "restored";

export interface PrivateEntry {
  id: string;
  loggedOn: string;
  entryKind: EntryKind;
  intensity: number | null;
  occurrenceCount?: number;
  happenedMinute?: number | null;
  stateTags: string[];
  cueTrigger: string | null;
  strategy: string | null;
  notes: string | null;
  occurredAt: string;
}

export interface PrivateRoomSettings {
  pinConfigured: boolean;
  blurMode: boolean;
  targetReleaseDays: number;
  targetFullDays: number;
  startedOn: string;
}

export interface BrainRegionMeta {
  id: BrainRegionId;
  name: string;
  shortLabel: string;
  role: string;
  impactNote: string;
  recoveryNote: string;
}

export const BRAIN_REGIONS: BrainRegionMeta[] = [
  {
    id: "pfc",
    name: "Prefrontal Cortex (PFC)",
    shortLabel: "PFC",
    role: "Executive control, impulse braking, and long-term decision-making.",
    impactNote: "Hypofrontality weakens top-down inhibition against immediate reward impulses.",
    recoveryNote: "Strengthens through clean days and every resisted urge (urge surfing).",
  },
  {
    id: "nac",
    name: "Nucleus Accumbens (Striatum)",
    shortLabel: "NAc",
    role: "Mesolimbic dopamine reward center and ΔFosB accumulation hub.",
    impactNote: "D2 receptor downregulation dulls natural rewards and elevates cue sensitivity.",
    recoveryNote: "ΔFosB decays gradually over months 2–6 while D2 receptors upregulate.",
  },
  {
    id: "amygdala",
    name: "Amygdala & Stress Axis",
    shortLabel: "Amygdala",
    role: "Threat detection, emotional regulation, and stress-induced craving.",
    impactNote:
      "Heightened CRF/stress reactivity makes fatigue, loneliness, or anxiety trigger urges.",
    recoveryNote: "Calibrates back toward baseline emotional resilience across months 3–12.",
  },
  {
    id: "acc",
    name: "Anterior Cingulate & Hippocampus",
    shortLabel: "ACC",
    role: "Conflict monitoring, habit memory, and environmental cue-reactivity.",
    impactNote: "Associates specific contexts (time, room, boredom) with conditioned habit loops.",
    recoveryNote: "Forms new non-compulsive pathways as trigger-response patterns are rewired.",
  },
];

export const STATE_TAGS = [
  { id: "stressed", label: "Stressed" },
  { id: "tired", label: "Tired" },
  { id: "lonely", label: "Lonely" },
  { id: "bored", label: "Bored" },
  { id: "anxious", label: "Anxious" },
  { id: "hungry", label: "Hungry" },
  { id: "late_night", label: "Late night" },
  { id: "overwhelmed", label: "Overwhelmed" },
] as const;

export interface RecoveryState {
  burdenPercent: number;
  clarityPercent: number;
  releaseProgressPercent: number;
  fullYearProgressPercent: number;
  effectiveCleanDays: number;
  cleanDaysCount: number;
  resistedCount: number;
  lapseCount: number;
  currentStreak: number;
  longestStreak: number;
  phase: RecoveryPhase;
  phaseLabel: string;
  regionHealth: Record<BrainRegionId, number>;
}

export interface TriggerSummary {
  topStates: { tag: string; count: number }[];
  topCues: { cue: string; count: number }[];
  averageIntensity: number | null;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

function classifyPhase(
  effectiveDays: number,
  targetReleaseDays: number,
  targetFullDays: number,
): {
  phase: RecoveryPhase;
  phaseLabel: string;
} {
  if (effectiveDays >= targetFullDays) {
    return { phase: "restored", phaseLabel: "Full Baseline Restored (100%)" };
  }
  if (effectiveDays >= targetReleaseDays) {
    return { phase: "consolidation", phaseLabel: "Phase 4 · Deep Myelination (6–12 mo)" };
  }
  if (effectiveDays >= 90) {
    return { phase: "release", phaseLabel: "Phase 3 · Receptor Upregulation (3–6 mo)" };
  }
  if (effectiveDays >= 30) {
    return { phase: "stabilization", phaseLabel: "Phase 2 · Neurochemical Stabilization (1–3 mo)" };
  }
  return { phase: "acute", phaseLabel: "Phase 1 · Acute Adaptation (Days 1–30)" };
}

/**
 * Computes neurobiological recovery metrics using non-linear ΔFosB decay & PFC strengthening.
 * A single lapse causes partial regression rather than resetting prior neuroplastic progress to zero;
 * clustered lapses compound regression because ΔFosB re-accumulates rapidly.
 */
export function computeRecoveryState(
  entries: PrivateEntry[],
  options: { today: string; targetReleaseDays: number; targetFullDays: number },
): RecoveryState {
  const targetRelease = Math.max(30, options.targetReleaseDays);
  const targetFull = Math.max(targetRelease + 30, options.targetFullDays);

  const byDate = new Map<string, PrivateEntry[]>();
  for (const entry of entries) {
    const list = byDate.get(entry.loggedOn);
    if (list) list.push(entry);
    else byDate.set(entry.loggedOn, [entry]);
  }

  const dates = [...byDate.keys()].sort();
  let effectiveDays = 0;
  let cleanDaysCount = 0;
  let resistedCount = 0;
  let lapseCount = 0;
  let currentStreak = 0;
  let longestStreak = 0;
  let lastLapseDate: string | null = null;
  let pfcResistedBonus = 0;

  for (const date of dates) {
    const dayEntries = byDate.get(date)!;
    const dayLapses = dayEntries.filter((e) => e.entryKind === "lapse");
    const dayResisted = dayEntries.filter((e) => e.entryKind === "urge_resisted");
    const hasCleanMarker = dayEntries.some((e) => e.entryKind === "clean_day");

    resistedCount += dayResisted.length;
    if (dayResisted.length > 0 && dayLapses.length === 0) {
      pfcResistedBonus = Math.min(18, pfcResistedBonus + Math.min(2, dayResisted.length) * 0.6);
    }

    if (dayLapses.length > 0) {
      lapseCount += dayLapses.length;
      currentStreak = 0;
      for (let idx = 0; idx < dayLapses.length; idx += 1) {
        const gap = lastLapseDate ? daysBetween(lastLapseDate, date) : Infinity;
        const clusterFactor = gap <= 3 ? 2.0 : gap <= 7 ? 1.5 : 1.0;
        effectiveDays = Math.max(0, effectiveDays - 1.6 * clusterFactor);
        lastLapseDate = date;
      }
      pfcResistedBonus = Math.max(0, pfcResistedBonus - 0.8 * dayLapses.length);
    } else if (hasCleanMarker || dayResisted.length > 0) {
      cleanDaysCount += 1;
      currentStreak += 1;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
      effectiveDays = Math.min(targetFull, effectiveDays + 1);
    }
  }

  // If the last logged clean day wasn't followed by today yet, streak remains intact up to today unless broken by lapse.
  let burdenPercent: number;
  if (effectiveDays <= targetRelease) {
    burdenPercent = 100 - (effectiveDays / targetRelease) * 75;
  } else {
    const span = Math.max(1, targetFull - targetRelease);
    burdenPercent = 25 - ((effectiveDays - targetRelease) / span) * 25;
  }
  burdenPercent = Math.max(0, Math.min(100, round1(burdenPercent)));
  const clarityPercent = round1(100 - burdenPercent);
  const releaseProgressPercent = round1(Math.min(100, (effectiveDays / targetRelease) * 100));
  const fullYearProgressPercent = round1(Math.min(100, (effectiveDays / targetFull) * 100));
  const { phase, phaseLabel } = classifyPhase(effectiveDays, targetRelease, targetFull);

  // Region-specific recovery curves reflecting biological pacing:
  // NAc ΔFosB clears primarily across months 1-6; PFC strengthens with practice & months 3-12.
  const nacHealth = round1(
    Math.min(
      100,
      Math.max(
        0,
        (effectiveDays / targetRelease) * 82 +
          (clarityPercent > 75 ? (clarityPercent - 75) * 0.72 : 0),
      ),
    ),
  );
  const pfcHealth = round1(Math.min(100, Math.max(0, clarityPercent * 0.88 + pfcResistedBonus)));
  const amygdalaHealth = round1(
    Math.min(100, Math.max(0, clarityPercent * 0.92 + (currentStreak >= 14 ? 4 : 0))),
  );
  const accHealth = round1(Math.min(100, Math.max(0, clarityPercent * 0.95)));

  return {
    burdenPercent,
    clarityPercent,
    releaseProgressPercent,
    fullYearProgressPercent,
    effectiveCleanDays: round1(effectiveDays),
    cleanDaysCount,
    resistedCount,
    lapseCount,
    currentStreak,
    longestStreak,
    phase,
    phaseLabel,
    regionHealth: {
      pfc: pfcHealth,
      nac: nacHealth,
      amygdala: amygdalaHealth,
      acc: accHealth,
    },
  };
}

export function summarizeTriggers(entries: readonly PrivateEntry[]): TriggerSummary {
  const stateCounts = new Map<string, number>();
  const cueCounts = new Map<string, number>();
  let intensitySum = 0;
  let intensityCount = 0;

  for (const entry of entries) {
    const count = entryOccurrences(entry);
    if (!count) continue;
    for (const tag of new Set(entry.stateTags)) {
      stateCounts.set(tag, (stateCounts.get(tag) ?? 0) + count);
    }
    const cue = entry.cueTrigger?.trim();
    if (cue) {
      cueCounts.set(cue, (cueCounts.get(cue) ?? 0) + count);
    }
    if (typeof entry.intensity === "number") {
      intensitySum += entry.intensity;
      intensityCount += 1;
    }
  }

  const topStates = [...stateCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, 5);

  const topCues = [...cueCounts.entries()]
    .map(([cue, count]) => ({ cue, count }))
    .sort((a, b) => b.count - a.count || a.cue.localeCompare(b.cue))
    .slice(0, 5);

  return {
    topStates,
    topCues,
    averageIntensity: intensityCount > 0 ? round1(intensitySum / intensityCount) : null,
  };
}
