import { shiftDate } from "@/shared/daily-tracker/model";
import { entryOccurrences, type PrivateEntry } from "./model";

export const HABIT_PERIODS = [7, 14, 30] as const;
export type HabitPeriod = (typeof HABIT_PERIODS)[number];
const ROLLING_DAYS = 7;

type TimedEntry = {
  minute: number;
  kind: "lapse" | "urge_resisted";
  count: number;
  intensity: number | null;
};
type LogEntry = Pick<
  PrivateEntry,
  "loggedOn" | "entryKind" | "intensity" | "occurrenceCount" | "happenedMinute"
>;

function summarizePeriod(days: readonly { status: string; slips: number; resisted: number }[]) {
  const loggedDays = days.filter((day) => day.status !== "missing").length;
  const slipDays = days.filter((day) => day.slips > 0).length;
  const slipEvents = days.reduce((sum, day) => sum + day.slips, 0);
  return {
    loggedDays,
    slipDays,
    daysWithoutSlip: loggedDays - slipDays,
    slipEvents,
    resistedEvents: days.reduce((sum, day) => sum + day.resisted, 0),
    slipRate: loggedDays ? slipEvents / loggedDays : null,
    slipsPerSlipDay: slipDays ? slipEvents / slipDays : null,
  };
}

function shortestSlipClockGap(entries: readonly TimedEntry[]) {
  let shortest: number | null = null;
  let previous: number | null = null;
  for (const entry of entries) {
    if (entry.kind !== "lapse") continue;
    if (previous !== null) shortest = Math.min(shortest ?? Infinity, entry.minute - previous);
    previous = entry.minute;
  }
  return shortest;
}

export function summarizeHabitTimeline(
  entries: readonly LogEntry[],
  today: string,
  period: HabitPeriod = 14,
) {
  const historyDays = Math.max(period, ROLLING_DAYS);
  const first = shiftDate(today, 1 - period - historyDays);
  const byDate = new Map<
    string,
    {
      clean: boolean;
      resisted: number;
      slips: number;
      peakIntensity: number | null;
      timedEntries: TimedEntry[];
    }
  >();
  for (const entry of entries) {
    if (entry.loggedOn < first || entry.loggedOn > today) continue;
    const day = byDate.get(entry.loggedOn) ?? {
      clean: false,
      resisted: 0,
      slips: 0,
      peakIntensity: null,
      timedEntries: [],
    };
    const count = entryOccurrences(entry);
    if (entry.entryKind === "clean_day") {
      day.clean = true;
    } else {
      if (entry.entryKind === "urge_resisted") day.resisted += count;
      else day.slips += count;
      if (entry.intensity !== null)
        day.peakIntensity = Math.max(day.peakIntensity ?? 0, entry.intensity);
      if (entry.happenedMinute != null)
        day.timedEntries.push({
          minute: entry.happenedMinute,
          kind: entry.entryKind,
          count,
          intensity: entry.intensity,
        });
    }
    byDate.set(entry.loggedOn, day);
  }

  const calendar = Array.from({ length: period + historyDays }, (_, index) => {
    const date = shiftDate(first, index);
    const counts = byDate.get(date);
    const timedEntries = counts?.timedEntries.sort((a, b) => a.minute - b.minute) ?? [];
    return {
      date,
      status: counts?.slips
        ? "slip"
        : counts?.resisted
          ? "resisted"
          : counts?.clean
            ? "clean"
            : "missing",
      resisted: counts?.resisted ?? 0,
      slips: counts?.slips ?? 0,
      peakIntensity: counts?.peakIntensity ?? null,
      timedEntries,
      shortestSlipClockGap: shortestSlipClockGap(timedEntries),
    } as const;
  });

  const rates = calendar.map((_, index) => {
    const window = summarizePeriod(
      calendar.slice(Math.max(0, index - ROLLING_DAYS + 1), index + 1),
    );
    return {
      recordedInWindow: window.loggedDays,
      rollingRate: window.loggedDays
        ? Math.round((100 * window.daysWithoutSlip) / window.loggedDays)
        : null,
    };
  });
  const days = calendar.slice(historyDays).map((day, index) => {
    const rate = rates[index + historyDays]!;
    const prior = rates[index + historyDays - 1]!.rollingRate;
    return {
      ...day,
      ...rate,
      change: rate.rollingRate === null || prior === null ? null : rate.rollingRate - prior,
    };
  });
  const current = summarizePeriod(days);
  const previous = summarizePeriod(calendar.slice(historyDays - period, historyDays));
  const relativeChange =
    current.slipRate === null || previous.slipRate === null || previous.slipRate === 0
      ? null
      : Math.round(1000 * (current.slipRate / previous.slipRate - 1)) / 10;
  return {
    days,
    logged: current.loggedDays,
    daysWithoutSlip: current.daysWithoutSlip,
    slipDays: current.slipDays,
    comparison: { current, previous, relativeChange },
  };
}
