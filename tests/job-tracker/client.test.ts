import { beforeEach, expect, it, vi } from "vitest";
const request = vi.hoisted(() => vi.fn());
vi.mock("@/client/http", () => ({ requestJson: request }));
import { listJobs } from "@/client/job-tracker";
beforeEach(() => request.mockReset());
it("retrieves all timeline pages with the same parent filter and cancellation signal", async () => {
  request
    .mockResolvedValueOnce({ items: [{ id: "a" }], nextCursor: "next" })
    .mockResolvedValueOnce({ items: [{ id: "b" }], nextCursor: null });
  const signal = new AbortController().signal;
  expect(await listJobs("job-events", signal, { applicationId: "owner-app" })).toHaveLength(2);
  expect(request.mock.calls[1]).toEqual([
    "/api/v1/job-events?applicationId=owner-app&limit=100&cursor=next",
    { signal },
  ]);
});
it("rejects partial reads rather than reporting them as a complete pipeline", async () => {
  request
    .mockResolvedValueOnce({ items: [{ id: "a" }], nextCursor: "next" })
    .mockRejectedValueOnce(new Error("Offline"));
  await expect(listJobs("job-applications", new AbortController().signal)).rejects.toThrow(
    "Offline",
  );
});
it("stops repeated cursor responses", async () => {
  request.mockResolvedValue({ items: [], nextCursor: "same" });
  await expect(listJobs("job-statuses", new AbortController().signal)).rejects.toThrow(
    "could not be loaded",
  );
  expect(request).toHaveBeenCalledTimes(2);
});
