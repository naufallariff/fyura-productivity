import { beforeEach, expect, it, vi } from "vitest";
const request = vi.hoisted(() => vi.fn());
vi.mock("@/client/http", () => ({ requestJson: request }));
import { listProjectResource, loadBoard } from "@/client/project-tracker";
beforeEach(() => request.mockReset());
it("preserves project filters and cancellation on every cursor page", async () => {
  request
    .mockResolvedValueOnce({ items: [{ id: "a" }], nextCursor: "next" })
    .mockResolvedValueOnce({ items: [{ id: "b" }], nextCursor: null });
  const signal = new AbortController().signal;
  expect(await listProjectResource("project-tasks", signal, { projectId: "p" })).toHaveLength(2);
  expect(request.mock.calls[1]).toEqual([
    "/api/v1/project-tasks?projectId=p&limit=100&cursor=next",
    { signal },
  ]);
});
it("rejects partial boards when a dependent resource fails", async () => {
  request
    .mockResolvedValue({ items: [], nextCursor: null })
    .mockRejectedValueOnce(new Error("Offline"));
  await expect(loadBoard("p", new AbortController().signal)).rejects.toThrow("Offline");
});
it("terminates a repeated cursor instead of looping and presenting a partial board", async () => {
  request.mockResolvedValue({ items: [], nextCursor: "same" });
  await expect(listProjectResource("projects", new AbortController().signal)).rejects.toThrow(
    "could not be loaded",
  );
});
