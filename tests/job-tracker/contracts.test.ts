import { expect, it } from "vitest";
import {
  applicationsCreate,
  eventsPatch,
  statusCreate,
  statusPatch,
  changeSchema,
  followUpSchema,
} from "@/server/modules/job-tracker/schemas";

it("preserves optional salary text, manual dates and HTTPS links", () => {
  const value = applicationsCreate.parse({
    company: "Example",
    role: "Engineer",
    status: "My stage",
    expectedSalary: "$2–3k / month or negotiable",
    listingUrl: "https://example.com/job",
  });
  expect(value.expectedSalary).toBe("$2–3k / month or negotiable");
  expect(
    applicationsCreate.safeParse({ ...value, listingUrl: "javascript:alert(1)" }).success,
  ).toBe(false);
  const relaxed = applicationsCreate.parse({ listingUrl: "-" });
  expect(relaxed.company).toBe("-");
  expect(relaxed.role).toBe("-");
  expect(relaxed.status).toBe("-");
  expect(relaxed.listingUrl).toBe("-");
});
it("accepts configurable status classification and rejects owner injection", () => {
  expect(statusCreate.parse({ name: "Interview", outcome: "open", position: 2 }).name).toBe(
    "Interview",
  );
  expect(statusCreate.safeParse({ name: "x", userId: "foreign" }).success).toBe(false);
});
it("requires explicit effective dates and expected current values on confirmed changes", () => {
  expect(changeSchema.safeParse({ changes: { status: "Offer" } }).success).toBe(false);
  expect(
    changeSchema.parse({
      expectedStatus: "Applied",
      expectedFollowUpOn: "2026-11-20",
      changes: { status: "Offer" },
      occurredAt: "2026-11-20T08:00:00+07:00",
    }).occurredAt,
  ).toBeInstanceOf(Date);
  expect(followUpSchema.safeParse({ occurredAt: "2026-11-20T08:00:00Z" }).success).toBe(false);
  expect(
    followUpSchema.parse({
      expectedFollowUpOn: null,
      followUpOn: null,
      occurredAt: "2026-11-20T08:00:00Z",
    }).followUpOn,
  ).toBeNull();
});
it("allows timeline date corrections without rewriting event kind or status snapshots", () => {
  expect(
    eventsPatch.safeParse({ occurredAt: "2026-11-19T03:00:00Z", notes: "Corrected date" }).success,
  ).toBe(true);
  expect(eventsPatch.safeParse({ kind: "STATUS_CHANGED" }).success).toBe(false);
});
it("renaming a status does not reset its classification or order", () => {
  expect(statusPatch.parse({ name: "Conversation" })).toEqual({ name: "Conversation" });
});
