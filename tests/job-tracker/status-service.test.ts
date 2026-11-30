import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  withUser: vi.fn(),
  find: vi.fn(),
  update: vi.fn(),
  rename: vi.fn(),
}));
vi.mock("@/server/db/tx", () => ({ withUser: mocks.withUser }));
vi.mock("@/server/modules/job-tracker/repository", () => ({
  applicationsRepository: {},
  eventsRepository: {},
  statusesRepository: { find: mocks.find, update: mocks.update },
  renameCurrentStatus: mocks.rename,
  insertApplicationEvent: vi.fn(),
}));
import { statusesService } from "@/server/modules/job-tracker/service";
const id = "11111111-1111-4111-8111-111111111111",
  tx = {};
beforeEach(() => {
  Object.values(mocks).forEach((m) => m.mockReset());
  mocks.withUser.mockImplementation((_owner, fn) => fn(tx));
  mocks.find.mockResolvedValue({ id, name: "Interview", outcome: "open", position: 1 });
  mocks.update.mockImplementation((_tx, _owner, _id, input) => ({
    id,
    name: "Interview",
    ...input,
  }));
});
it("renames current owner labels in the same transaction, leaving event snapshots alone", async () => {
  await statusesService.update("owner", id, { name: "Conversations" });
  expect(mocks.find).toHaveBeenCalledWith(tx, "owner", id, true);
  expect(mocks.rename).toHaveBeenCalledWith(tx, "owner", "Interview", "Conversations");
  expect(mocks.withUser).toHaveBeenCalledTimes(1);
});
it("classification changes do not manufacture stage transitions or rename labels", async () => {
  await statusesService.update("owner", id, { outcome: "successful" });
  expect(mocks.rename).not.toHaveBeenCalled();
});
it("propagates a label update failure through the owner transaction", async () => {
  mocks.rename.mockRejectedValue(new Error("rename failed"));
  await expect(statusesService.update("owner", id, { name: "Conversations" })).rejects.toThrow(
    "rename failed",
  );
});
