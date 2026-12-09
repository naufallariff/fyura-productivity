import { expect, it } from "vitest";
import {
  jobMetrics,
  pipelineNames,
  linkOverview,
  type Application,
} from "@/shared/job-tracker/model";
const rows = [
  { id: "1", status: "Offer", followUpOn: "2026-11-29", archivedAt: null },
  { id: "2", status: "Legacy", followUpOn: null, archivedAt: null },
  { id: "3", status: "Offer", followUpOn: "2026-11-28", archivedAt: "2026-11-29" },
] as Application[];
const statuses = [{ id: "s", name: "Offer", position: 2, outcome: "successful" as const }];
it("derives metrics from explicit classification and dates, excluding archives", () => {
  expect(jobMetrics(rows, statuses, "2026-11-29")).toEqual({
    total: 2,
    open: 0,
    successful: 1,
    due: 1,
    unclassified: 1,
  });
});
it("omits rejected and withdrawn follow-ups while keeping legacy and offer records", () => {
  const inactive = [
    { id: "r", status: "Rejected", followUpOn: "2026-11-28", archivedAt: null },
    { id: "w", status: "Withdrawn", followUpOn: "2026-11-28", archivedAt: null },
    { id: "l", status: "Legacy", followUpOn: "2026-11-28", archivedAt: null },
  ] as Application[];
  expect(jobMetrics([...rows, ...inactive], [
    ...statuses,
    { id: "r", name: "Rejected", position: 3, outcome: "unsuccessful" },
    { id: "w", name: "Withdrawn", position: 4, outcome: "withdrawn" },
  ], "2026-11-29").due).toBe(2);
});
it("keeps current status values visible after vocabulary deletion", () => {
  expect(pipelineNames(statuses, rows)).toEqual(["Offer", "Legacy"]);
});
it("previews HTTPS host/path without fetching URLs or accepting unsafe links", () => {
  expect(linkOverview("https://example.com/job?a=b")).toMatchObject({
    host: "example.com",
    path: "/job",
  });
  for (const value of [
    null,
    "javascript:alert(1)",
    "http://example.com",
    "https://name:password@example.com",
    "bad",
  ])
    expect(linkOverview(value)).toBeNull();
});
