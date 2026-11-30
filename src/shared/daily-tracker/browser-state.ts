import { weekKey, shiftDate } from "./model";

export interface TimerRecord {
  id: string;
  endedAt: string;
  seconds: number;
}
export interface WeekState {
  week: string;
  checks: Record<string, boolean>;
  history: TimerRecord[];
  timer: { endsAt: number; seconds: number } | null;
}
export function readWeekState(raw: string | null, now: Date, timezone: string): WeekState {
  const week = weekKey(now, timezone);
  const empty: WeekState = { week, checks: {}, history: [], timer: null };
  if (!raw) return empty;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.week !== week) return empty;
    const checks: Record<string, boolean> = {};
    if (parsed.checks && typeof parsed.checks === "object") {
      for (const [key, value] of Object.entries(parsed.checks)) {
        const date = key.slice(0, 10);
        if (
          date >= week &&
          date < shiftDate(week, 7) &&
          key[10] === ":" &&
          typeof value === "boolean"
        )
          checks[key] = value;
      }
    }
    const history = Array.isArray(parsed.history)
      ? parsed.history.filter(
          (record: TimerRecord) =>
            record &&
            typeof record.id === "string" &&
            Number.isFinite(Date.parse(record.endedAt)) &&
            Number.isInteger(record.seconds) &&
            record.seconds > 0 &&
            record.seconds <= 86400 &&
            weekKey(new Date(record.endedAt), timezone) === week,
        )
      : [];
    const timer =
      parsed.timer &&
      Number.isFinite(parsed.timer.endsAt) &&
      Number.isInteger(parsed.timer.seconds) &&
      parsed.timer.seconds > 0 &&
      parsed.timer.seconds <= 86400
        ? parsed.timer
        : null;
    return { week, checks, history, timer };
  } catch {
    return empty;
  }
}
