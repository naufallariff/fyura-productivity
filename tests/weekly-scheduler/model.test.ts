import { describe, expect, it } from "vitest";
import { plainScheduleTitle } from "@/shared/weekly-scheduler/model";
import { scheduleItemsCreate } from "@/server/modules/weekly-scheduler/schemas";

it("removes emoji from stored titles and rejects an emoji-only title", () => {
  expect(plainScheduleTitle("🏃‍♂️ Jogging / Jalan 🇬🇧")).toBe("Jogging / Jalan");
  const input = { weekday: 1, title: "🕌 Subuh & Quran", startMinute: 270, endMinute: 345 };
  expect(scheduleItemsCreate.parse(input).title).toBe("Subuh & Quran");
  expect(scheduleItemsCreate.safeParse({ ...input, title: "🕌" }).success).toBe(false);
});
import { findOverlaps, scheduleInput, type ScheduleEntry } from "@/shared/weekly-scheduler/model";

const entry = (
  id: string,
  weekday: number,
  startMinute: number,
  endMinute: number,
  endDayOffset = 0,
): ScheduleEntry => ({
  id,
  weekday,
  startMinute,
  endMinute,
  endDayOffset,
  title: id,
  categoryId: null,
});

describe("recurring weekly schedule", () => {
  it("warns about Sunday overnight overlap with Monday, excluding itself and adjacent ranges", () => {
    const sunday = entry("night", 7, 1380, 60, 1);
    const monday = entry("morning", 1, 30, 120);
    const adjacent = entry("adjacent", 1, 120, 180);
    expect(findOverlaps(monday, [sunday, monday, adjacent]).map((x) => x.id)).toEqual(["night"]);
  });
  it("detects nested intervals without imposing a daily entry limit", () => {
    const entries = Array.from({ length: 130 }, (_, i) => entry(String(i), 3, i, i + 1));
    expect(findOverlaps(entry("long", 3, 0, 150), entries)).toHaveLength(130);
  });
  it("maps local clock values and an explicit midnight crossing, rejecting invalid durations", () => {
    expect(
      scheduleInput({
        weekday: "7",
        title: " Night ",
        start: "23:00",
        end: "01:00",
        nextDay: true,
        categoryId: "",
      }),
    ).toEqual({
      weekday: 7,
      title: "Night",
      startMinute: 1380,
      endMinute: 60,
      endDayOffset: 1,
      categoryId: null,
    });
    expect(() =>
      scheduleInput({
        weekday: "1",
        title: "X",
        start: "10:00",
        end: "09:00",
        nextDay: false,
        categoryId: "",
      }),
    ).toThrow();
    expect(() =>
      scheduleInput({
        weekday: "1",
        title: "X",
        start: "09:00",
        end: "10:00",
        nextDay: true,
        categoryId: "",
      }),
    ).toThrow();
  });
});
