import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  withUser: vi.fn(),
  find: vi.fn(),
  update: vi.fn(),
  event: vi.fn(),
  statuses: vi.fn(),
  createStatus: vi.fn(),
  lock: vi.fn(),
}));
vi.mock("@/server/db/tx", () => ({ withUser: mocks.withUser }));
vi.mock("@/server/modules/job-tracker/repository", () => ({
  applicationsRepository: { find: mocks.find, update: mocks.update },
  insertApplicationEvent: mocks.event,
  statusesRepository: { list: mocks.statuses, create: mocks.createStatus },
  lockJobOwner: mocks.lock,
}));
import {
  confirmApplicationChange,
  recordFollowUp,
  initializeStatuses,
} from "@/server/modules/job-tracker/operations";
const id = "11111111-1111-4111-8111-111111111111",
  tx = {};
const date = "2026-11-19T09:30:00+07:00";
beforeEach(() => {
  Object.values(mocks).forEach((m) => m.mockReset());
  mocks.withUser.mockImplementation((_owner, fn) => fn(tx));
  mocks.find.mockResolvedValue({ id, status: "Applied", followUpOn: "2026-11-20" });
  mocks.update.mockImplementation((_tx, _owner, _id, input) => ({
    id,
    status: "Applied",
    followUpOn: "2026-11-20",
    ...input,
  }));
  mocks.lock.mockResolvedValue({ id });
  mocks.statuses.mockResolvedValue([]);
  mocks.createStatus.mockImplementation((_tx, _owner, input) => ({ id, ...input }));
});
it("confirms unrestricted status and schedule edits with dated events in one owner transaction", async () => {
  await confirmApplicationChange("owner", id, {
    expectedStatus: "Applied",
    expectedFollowUpOn: "2026-11-20",
    changes: { status: "Offer", followUpOn: null },
    occurredAt: date,
  });
  expect(mocks.find).toHaveBeenCalledWith(tx, "owner", id, true);
  expect(mocks.withUser).toHaveBeenCalledTimes(1);
  expect(mocks.event).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({
      userId: "owner",
      applicationId: id,
      kind: "STATUS_CHANGED",
      fromStatus: "Applied",
      toStatus: "Offer",
      occurredAt: new Date(date),
    }),
  );
  expect(mocks.event).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({ kind: "NOTE", notes: "Follow-up schedule: 2026-11-20 → none" }),
  );
});
it("rejects a stale status without overwriting or inventing history", async () => {
  await expect(
    confirmApplicationChange("owner", id, {
      expectedStatus: "Interview",
      expectedFollowUpOn: null,
      changes: { status: "Offer" },
      occurredAt: date,
    }),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  expect(mocks.update).not.toHaveBeenCalled();
  expect(mocks.event).not.toHaveBeenCalled();
});
it("records each completed follow-up separately and explicitly clears or replaces the next date", async () => {
  await recordFollowUp("owner", id, {
    expectedFollowUpOn: "2026-11-20",
    followUpOn: null,
    occurredAt: date,
    notes: "Called recruiter",
  });
  expect(mocks.update).toHaveBeenCalledWith(tx, "owner", id, { followUpOn: null });
  expect(mocks.event).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({
      kind: "FOLLOW_UP",
      notes: expect.stringContaining("Previous due: 2026-11-20. Next due: none."),
    }),
  );
  expect(mocks.update.mock.calls[0]![3]).not.toHaveProperty("status");
});
it("rejects stale follow-up schedules and inaccessible applications", async () => {
  await expect(
    recordFollowUp("owner", id, { expectedFollowUpOn: null, followUpOn: null, occurredAt: date }),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  mocks.find.mockResolvedValue(undefined);
  await expect(
    recordFollowUp("owner", id, { expectedFollowUpOn: null, followUpOn: null, occurredAt: date }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(mocks.event).not.toHaveBeenCalled();
});
it("propagates event write failure through the transaction boundary", async () => {
  mocks.event.mockRejectedValue(new Error("event write failed"));
  await expect(
    recordFollowUp("owner", id, {
      expectedFollowUpOn: "2026-11-20",
      followUpOn: "2026-12-01",
      occurredAt: date,
    }),
  ).rejects.toThrow("event write failed");
});
it("initializes defaults only on explicit request and rejects repeated initialization", async () => {
  await initializeStatuses("owner", {});
  expect(mocks.createStatus).toHaveBeenCalledTimes(7);
  expect(mocks.lock).toHaveBeenCalledWith(tx, "owner");
  mocks.statuses.mockResolvedValue([{ id }]);
  await expect(initializeStatuses("owner", {})).rejects.toMatchObject({ code: "CONFLICT" });
});

it("rejects an application edit that would overwrite a changed follow-up schedule", async () => {
  await expect(
    confirmApplicationChange("owner", id, {
      expectedStatus: "Applied",
      expectedFollowUpOn: null,
      changes: { followUpOn: "2026-12-01" },
      occurredAt: date,
    }),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  expect(mocks.update).not.toHaveBeenCalled();
});
