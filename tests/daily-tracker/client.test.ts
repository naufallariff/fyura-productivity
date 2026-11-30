import { beforeEach, expect, it, vi } from "vitest";
const request = vi.hoisted(() => vi.fn());
vi.mock("@/client/http", () => ({ requestJson: request }));
import { listTimeBlocks } from "@/client/daily-tracker";
beforeEach(() => request.mockReset());
it("keeps overlap range filters on every cursor page and sorts by actual time", async () => {
  request
    .mockResolvedValueOnce({
      items: [{ id: "later", startedAt: "2026-11-28T10:00:00Z" }],
      nextCursor: "next",
    })
    .mockResolvedValueOnce({
      items: [{ id: "earlier", startedAt: "2026-11-27T23:00:00Z" }],
      nextCursor: null,
    });
  const range = { from: "2026-11-27T17:00:00Z", until: "2026-11-28T17:00:00Z" };
  const signal = new AbortController().signal;
  const blocks = await listTimeBlocks(range, signal);
  expect(blocks.map((block) => block.id)).toEqual(["earlier", "later"]);
  const second = new URL(request.mock.calls[1]![0], "http://localhost");
  expect(Object.fromEntries(second.searchParams)).toEqual({
    ...range,
    limit: "100",
    cursor: "next",
  });
  expect(request.mock.calls[1]![1]).toEqual({ signal });
});
it("fails the load when a later page fails, rather than displaying a partial day", async () => {
  request
    .mockResolvedValueOnce({ items: [], nextCursor: "next" })
    .mockRejectedValueOnce(new Error("Offline"));
  await expect(
    listTimeBlocks(
      { from: "2026-11-27T17:00:00Z", until: "2026-11-28T17:00:00Z" },
      new AbortController().signal,
    ),
  ).rejects.toThrow("Offline");
});
