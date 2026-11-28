import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { referenceSchedule } from "@/components/weekly-scheduler/reference-schedule";
import { plainScheduleTitle } from "@/shared/weekly-scheduler/model";

describe("weekly source initialization", () => {
  it("preserves every source cell and independent time range in the preview and pending migration", () => {
    const lines = readFileSync("docs/archive/data-weekly-schudler.md", "utf8")
      .trim()
      .split(/\r?\n/)
      .slice(1);
    const expected = lines.flatMap((line) => {
      const [range, ...titles] = line.split("\t");
      const [start, end] = range!.split(" - ");
      const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
      return titles.map((title, index) => ({
        weekday: index + 1,
        title,
        start_minute: minutes(start!),
        end_minute: minutes(end!),
      }));
    });
    const sql = readFileSync("drizzle/0003_weekly_schedule_reference.sql", "utf8");
    const embedded = JSON.parse(sql.split("$schedule$")[1]!);
    expect(expected).toHaveLength(70);
    expect(embedded).toEqual(expected);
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
