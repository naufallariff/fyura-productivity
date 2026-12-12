export interface ActivityCategory {
  id: string;
  name: string;
  color: string;
  position: number;
  isFocus: boolean;
  archivedAt: string | null;
}
export interface TimeBlock {
  id: string;
  categoryId: string;
  activity: string;
  startedAt: string;
  endedAt: string;
}
export interface TimeSummary {
  nightSleep?: {
    uniqueMinutes: number;
    sessions: { startedAt: string; endedAt: string | null; minutes: number; clipped: boolean }[];
  };
  uniqueMinutes: number;
  recordedMinutes: number;
  overlapMinutes: number;
  focusMinutes: number;
  categories: { categoryId: string; minutes: number }[];
}
export const EMPTY_SUMMARY: TimeSummary = {
  uniqueMinutes: 0,
  recordedMinutes: 0,
  overlapMinutes: 0,
  focusMinutes: 0,
  categories: [],
};

export function localDate(instant: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const value = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}
export function shiftDate(date: string, days: number) {
  const instant = new Date(`${date}T12:00:00Z`);
  instant.setUTCDate(instant.getUTCDate() + days);
  return instant.toISOString().slice(0, 10);
}
export function weekday(date: string) {
  return new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
}
export function weekKey(now: Date, timezone: string) {
  const date = localDate(now, timezone);
  return shiftDate(date, 1 - weekday(date));
}
export function localClock(instant: string | Date, timezone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));
}
export function minuteClock(minute: number) {
  if (minute === 1440) return "24:00";
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}
export function clockMinute(clock: string) {
  const [hour, minute] = clock.split(":").map(Number);
  return hour! * 60 + minute!;
}

/** Resolve wall time independently of the browser timezone. A repeated hour chooses its first occurrence. */
export function localInstant(date: string, clock: string, timezone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(clock))
    throw new Error("Enter a valid date and time.");
  const target = Date.parse(`${date}T${clock}:00Z`);
  const offsets = new Set<number>();
  for (const hours of [-36, -12, 0, 12, 36]) {
    const sample = new Date(target + hours * 3600000);
    const wall = Date.parse(`${localDate(sample, timezone)}T${localClock(sample, timezone)}:00Z`);
    offsets.add(wall - sample.getTime());
  }
  const candidates = [...offsets]
    .map((offset) => new Date(target - offset))
    .filter(
      (instant) => localDate(instant, timezone) === date && localClock(instant, timezone) === clock,
    )
    .sort((a, b) => a.getTime() - b.getTime());
  if (!candidates[0])
    throw new Error(
      "This local time does not exist because the clock moves forward. Choose another time.",
    );
  return candidates[0].toISOString();
}

// First instant of the local date also handles zones whose midnight is skipped by DST.
function dayBoundary(date: string, timezone: string) {
  const noon = Date.parse(`${date}T12:00:00Z`);
  let low = noon - 48 * 3600000;
  let high = noon + 48 * 3600000;
  while (high - low > 1) {
    const middle = Math.floor((high + low) / 2);
    if (localDate(new Date(middle), timezone) < date) low = middle;
    else high = middle;
  }
  return new Date(high).toISOString();
}
export function dayRange(date: string, timezone: string) {
  return { from: dayBoundary(date, timezone), until: dayBoundary(shiftDate(date, 1), timezone) };
}
export function dragRange(anchor: number, current: number, dayMinutes = 1440) {
  const snap = (value: number) =>
    Math.max(0, Math.min(dayMinutes - 15, Math.floor(value / 15) * 15));
  return {
    start: Math.min(snap(anchor), snap(current)),
    end: Math.max(snap(anchor), snap(current)) + 15,
  };
}
export function durationLabel(minutes: number) {
  const rounded = Math.max(0, Math.floor(minutes));
  return `${Math.floor(rounded / 60)}h ${String(rounded % 60).padStart(2, "0")}m`;
}
export interface CalendarInterval {
  id: string;
  start: number;
  end: number;
}
export function layoutBlocks(intervals: CalendarInterval[]) {
  const sorted = [...intervals].sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
  );
  const result: (CalendarInterval & { lane: number; lanes: number })[] = [];
  let group: typeof result = [];
  let ends: number[] = [];
  let groupEnd = -Infinity;
  const flush = () => {
    for (const item of group) item.lanes = ends.length;
    result.push(...group);
    group = [];
    ends = [];
  };
  for (const interval of sorted) {
    if (interval.start >= groupEnd) flush();
    let lane = ends.findIndex((end) => end <= interval.start);
    if (lane < 0) lane = ends.length;
    ends[lane] = interval.end;
    group.push({ ...interval, lane, lanes: 1 });
    groupEnd = Math.max(groupEnd, interval.end);
  }
  flush();
  return result;
}
