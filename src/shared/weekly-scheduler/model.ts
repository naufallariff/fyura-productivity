export interface ScheduleEntry {
  id: string;
  weekday: number;
  title: string;
  startMinute: number;
  endMinute: number;
  endDayOffset: number;
  categoryId: string | null;
}
export function plainScheduleTitle(title: string) {
  return title
    .replace(
      /[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Emoji_Modifier}\p{Regional_Indicator}\u200D\uFE0F\u20E3]/gu,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();
}
export interface ScheduleCategory {
  id: string;
  name: string;
  archivedAt: string | null;
}
export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export function clock(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}
export function duration(entry: Omit<ScheduleEntry, "id" | "title" | "weekday" | "categoryId">) {
  return entry.endMinute + entry.endDayOffset * 1440 - entry.startMinute;
}
export function findOverlaps(candidate: ScheduleEntry, entries: ScheduleEntry[]) {
  const start = (candidate.weekday - 1) * 1440 + candidate.startMinute;
  const end = start + duration(candidate);
  return entries.filter((entry) => {
    if (entry.id === candidate.id) return false;
    const other = (entry.weekday - 1) * 1440 + entry.startMinute;
    return [-10080, 0, 10080].some(
      (shift) => start < other + shift + duration(entry) && other + shift < end,
    );
  });
}
// Sweep the recurring week twice so Sunday-to-Monday crossings are adjacent.
// Every interval overlapping the furthest-reaching prior interval is marked;
// earlier nested intervals were already marked when first encountered.
export function overlappingEntryIds(entries: ScheduleEntry[]): ReadonlySet<string> {
  const ranges = entries
    .flatMap((entry) =>
      [0, 10080].map((shift) => {
        const start = (entry.weekday - 1) * 1440 + entry.startMinute + shift;
        return { id: entry.id, start, end: start + duration(entry) };
      }),
    )
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const overlaps = new Set<string>();
  let furthest: (typeof ranges)[number] | undefined;
  for (const range of ranges) {
    if (furthest && range.start < furthest.end && range.id !== furthest.id) {
      overlaps.add(range.id);
      overlaps.add(furthest.id);
    }
    if (!furthest || range.end > furthest.end) furthest = range;
  }
  return overlaps;
}
export interface ScheduleDraft {
  weekday: string;
  title: string;
  start: string;
  end: string;
  nextDay: boolean;
  categoryId: string;
}
export function scheduleInput(draft: ScheduleDraft) {
  const minutes = (value: string) => {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))
      throw new Error("Enter a valid start and end time.");
    const [hour, minute] = value.split(":").map(Number);
    return hour! * 60 + minute!;
  };
  const input = {
    weekday: Number(draft.weekday),
    title: plainScheduleTitle(draft.title),
    startMinute: minutes(draft.start),
    endMinute: minutes(draft.end),
    endDayOffset: draft.nextDay ? 1 : 0,
    categoryId: draft.categoryId || null,
  };
  if (!input.title || input.title.length > 200)
    throw new Error("Use a title between 1 and 200 characters.");
  if (!Number.isInteger(input.weekday) || input.weekday < 1 || input.weekday > 7)
    throw new Error("Choose a weekday.");
  if (duration(input) <= 0 || duration(input) > 1440)
    throw new Error(
      "The end must follow the start, within 24 hours. Check the next-day option when crossing midnight.",
    );
  return input;
}
