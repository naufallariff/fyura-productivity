import { expect, it } from "vitest";
import { summarizeRoutine } from "@/shared/dashboard/routine";

it("counts only matching checks through today and leaves future days out of completion", () => {
  const entries = [
    { id: "read", weekday: 1, title: "Reading" },
    { id: "walk", weekday: 2, title: "Reading" },
    { id: "future", weekday: 3, title: "Stretching" },
  ];
  const report = summarizeRoutine(
    entries,
    { "2026-12-07:read": true, "2026-12-07:deleted": true, "2026-12-09:future": true },
    "2026-12-08",
  );
  expect(report.habits).toEqual([{ title: "Reading", planned: 2, checked: 1 }]);
  expect(report.completed).toBe(1);
  expect(report.eligible).toBe(2);
  expect(report.days[2]).toMatchObject({ planned: 1, checked: 0, future: true });
});
