import { expect, it } from "vitest";
import {
  findOverlaps,
  overlappingEntryIds,
  type ScheduleEntry,
} from "@/shared/weekly-scheduler/model";

it("indexes all overlapping entries including nesting and the weekly boundary", () => {
  const entries: ScheduleEntry[] = Array.from({ length: 180 }, (_, i) => ({
    id: String(i),
    title: "Activity",
    weekday: (i % 7) + 1,
    startMinute: (i * 47) % 1440,
    endMinute: (((i * 47) % 1440) + 15 + ((i * 13) % 500)) % 1440,
    endDayOffset: ((i * 47) % 1440) + 15 + ((i * 13) % 500) >= 1440 ? 1 : 0,
    categoryId: null,
  }));
  const expected = entries
    .filter((entry) => findOverlaps(entry, entries).length)
    .map((entry) => entry.id)
    .sort();
  expect([...overlappingEntryIds(entries)].sort()).toEqual(expected);
});
it("keeps adjacent ranges and separate weekdays unmarked", () => {
  const entry = (
    id: string,
    weekday: number,
    startMinute: number,
    endMinute: number,
  ): ScheduleEntry => ({
    id,
    weekday,
    startMinute,
    endMinute,
    endDayOffset: 0,
    title: id,
    categoryId: null,
  });
  expect(
    overlappingEntryIds([entry("a", 1, 60, 120), entry("b", 1, 120, 180), entry("c", 2, 60, 120)])
      .size,
  ).toBe(0);
});
