import { expect, it, vi } from "vitest";
const request = vi.hoisted(() => vi.fn());
vi.mock("@/client/http", () => ({ requestJson: request }));
import { listScheduleResource } from "@/client/weekly-scheduler";
it("loads every cursor page without truncating the agenda", async () => {
  request
    .mockResolvedValueOnce({ items: [{ id: "first" }], nextCursor: "next" })
    .mockResolvedValueOnce({ items: [{ id: "last" }], nextCursor: null });
  const signal = new AbortController().signal;
  expect(await listScheduleResource("weekly-schedule", signal)).toEqual([
    { id: "first" },
    { id: "last" },
  ]);
  expect(request).toHaveBeenNthCalledWith(1, "/api/v1/weekly-schedule?limit=100", { signal });
  expect(request).toHaveBeenNthCalledWith(2, "/api/v1/weekly-schedule?limit=100&cursor=next", {
    signal,
  });
});
