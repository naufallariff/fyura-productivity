import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { referenceSchedule } from "@/components/weekly-scheduler/reference-schedule";
import { clock, plainScheduleTitle } from "@/shared/weekly-scheduler/model";

describe("weekly source initialization", () => {
  it("preserves source content despite Markdown whitespace formatting", () => {
    const source = readFileSync("docs/archive/data-weekly-schudler.md", "utf8");
    const sql = readFileSync("drizzle/0003_weekly_schedule_reference.sql", "utf8");
    const expected = JSON.parse(sql.split("$schedule$")[1]!) as {
      weekday: number;
      title: string;
      start_minute: number;
      end_minute: number;
    }[];
    expect(expected).toHaveLength(70);
    const rows = Array.from({ length: 10 }, (_, index) => expected.slice(index * 7, index * 7 + 7));
    const restored = [
      "JAM SENIN SELASA RABU KAMIS JUMAT SABTU MINGGU",
      ...rows.map(
        (row) =>
          `${clock(row[0]!.start_minute)} - ${clock(row[0]!.end_minute)} ${row.map((entry) => entry.title).join(" ")}`,
      ),
    ].join("\n");
    const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
    expect(normalize(source)).toBe(normalize(restored));
    expect(
      referenceSchedule.map(({ weekday, title, startMinute, endMinute }) => ({
        weekday,
        title,
        start_minute: startMinute,
        end_minute: endMinute,
      })),
    ).toEqual(expected.map((entry) => ({ ...entry, title: plainScheduleTitle(entry.title) })));
  });
});
