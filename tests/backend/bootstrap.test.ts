import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  withUser: vi.fn(),
  readOverview: vi.fn(),
  listSummaryBlocks: vi.fn(),
}));

vi.mock("@/server/db/tx", () => ({ withUser: mocks.withUser }));
vi.mock("@/server/modules/dashboard/repository", () => ({
  readOverview: mocks.readOverview,
}));
vi.mock("@/server/modules/daily-tracker/repository", () => ({
  listSummaryBlocks: mocks.listSummaryBlocks,
}));

import { getDashboardBootstrap } from "@/server/modules/dashboard/bootstrap";
import { getDailyBootstrap } from "@/server/modules/daily-tracker/bootstrap";
import { getProjectsBootstrap } from "@/server/modules/project-tracker/bootstrap";
import { getWeeklyBootstrap } from "@/server/modules/weekly-scheduler/bootstrap";
import { getJobsBootstrap } from "@/server/modules/job-tracker/bootstrap";

const ownerId = "a0000000-0000-4000-8000-000000000001";

function makeFakeTx(responses: unknown[][]) {
  let index = 0;
  const next = () => responses[index++] ?? [];
  const chain = () => {
    const result = Promise.resolve(next());
    const proxy: Record<string, unknown> = {
      from: () => proxy,
      where: () => proxy,
      orderBy: () => proxy,
      limit: () => result,
      then: result.then.bind(result),
    };
    return proxy;
  };
  return { select: () => chain() };
}

describe("server module bootstraps", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads all dashboard data and multi-range summaries in a single withUser transaction", async () => {
    const now = new Date("2026-11-29T10:00:00Z");
    vi.useFakeTimers();
    vi.setSystemTime(now);
    try {
      const fakeTx = makeFakeTx([
        [
          {
            id: "w1",
            userId: ownerId,
            widgetKey: "tracked-time",
            gridX: 0,
            gridY: 0,
            width: 6,
            height: 2,
            config: { days: 30 },
            createdAt: now,
            updatedAt: now,
          },
        ],
        [
          {
            id: "c1",
            userId: ownerId,
            name: "Deep Work",
            color: "#00b894",
            position: 0,
            isFocus: true,
            archivedAt: null,
            createdAt: now,
            updatedAt: now,
          },
        ],
        [{ id: "s1", userId: ownerId, name: "Applied", outcome: "open", position: 0, createdAt: now, updatedAt: now }],
      ]);
      mocks.withUser.mockImplementation(async (_uid, fn) => fn(fakeTx));
      mocks.readOverview.mockResolvedValue({
        today: "2026-11-29",
        activeProjects: 1,
        tasks: [{ done: true, total: 2 }],
        jobPipeline: [{ status: "Applied", total: 3 }],
        followUpsDue: 1,
      });
      mocks.listSummaryBlocks.mockResolvedValue([
        {
          categoryId: "c1",
          startedAt: new Date("2026-11-29T08:00:00Z"),
          endedAt: new Date("2026-11-29T09:00:00Z"),
          isFocus: true,
        },
      ]);

      const data = await getDashboardBootstrap(ownerId, "Asia/Jakarta");
      expect(mocks.withUser).toHaveBeenCalledTimes(1);
      expect(mocks.listSummaryBlocks).toHaveBeenCalledTimes(1);
      expect(data.widgets[0]?.createdAt).toBe(now.toISOString());
      expect(data.summaries[7]?.uniqueMinutes).toBe(60);
      expect(data.summaries[30]?.focusMinutes).toBe(60);
    } finally {
      vi.useRealTimers();
    }
  });

  it("loads daily tracker categories, entries, blocks, and 2-day summaries in one transaction", async () => {
    const now = new Date("2026-11-29T09:00:00Z");
    const fakeTx = makeFakeTx([
      [{ id: "c1", userId: ownerId, name: "B", color: "#111111", position: 1, isFocus: false, archivedAt: null, createdAt: now, updatedAt: now }],
      [{ id: "e1", userId: ownerId, weekday: 7, title: "Plan", startMinute: 480, endMinute: 540, endDayOffset: 0, categoryId: null, createdAt: now, updatedAt: now }],
      [{ id: "b1", userId: ownerId, categoryId: "c1", activity: "Code", startedAt: new Date("2026-11-29T02:00:00Z"), endedAt: new Date("2026-11-29T03:00:00Z"), createdAt: now, updatedAt: now }],
    ]);
    mocks.withUser.mockImplementation(async (_uid, fn) => fn(fakeTx));
    mocks.listSummaryBlocks.mockResolvedValue([
      {
        categoryId: "c1",
        startedAt: new Date("2026-11-29T02:00:00Z"),
        endedAt: new Date("2026-11-29T03:00:00Z"),
        isFocus: false,
      },
    ]);

    const data = await getDailyBootstrap(ownerId, "Asia/Jakarta", "2026-11-29");
    expect(mocks.withUser).toHaveBeenCalledTimes(1);
    expect(mocks.listSummaryBlocks).toHaveBeenCalledTimes(1);
    expect(data.blocks).toHaveLength(1);
    expect(data.summary.uniqueMinutes).toBe(60);
    expect(data.previous.uniqueMinutes).toBe(0);
  });

  it("loads projects and selected board in one transaction, skipping board queries when empty", async () => {
    const emptyTx = makeFakeTx([[]]);
    mocks.withUser.mockImplementationOnce(async (_uid, fn) => fn(emptyTx));
    const empty = await getProjectsBootstrap(ownerId);
    expect(mocks.withUser).toHaveBeenCalledTimes(1);
    expect(empty.selectedId).toBe("");
    expect(empty.board.columns).toEqual([]);

    const now = new Date("2026-11-29T09:00:00Z");
    const populatedTx = makeFakeTx([
      [
        { id: "p2", userId: ownerId, title: "Beta", description: null, color: "#111111", starred: false, archivedAt: null, createdAt: now, updatedAt: now },
        { id: "p1", userId: ownerId, title: "Alpha", description: null, color: "#222222", starred: true, archivedAt: null, createdAt: now, updatedAt: now },
      ],
      [{ id: "col1", userId: ownerId, projectId: "p1", title: "Todo", position: 0, isDone: false, createdAt: now, updatedAt: now }],
      [],
      [],
      [],
    ]);
    mocks.withUser.mockImplementationOnce(async (_uid, fn) => fn(populatedTx));
    const populated = await getProjectsBootstrap(ownerId);
    expect(mocks.withUser).toHaveBeenCalledTimes(2);
    expect(populated.selectedId).toBe("p1");
    expect(populated.board.columns).toHaveLength(1);
  });

  it("loads weekly scheduler and job tracker bootstraps in single transactions", async () => {
    const now = new Date("2026-11-29T09:00:00Z");
    mocks.withUser.mockImplementationOnce(async (_uid, fn) =>
      fn(makeFakeTx([[], [{ id: "c1", userId: ownerId, name: "Work", color: "#111111", position: 0, isFocus: true, archivedAt: null, createdAt: now, updatedAt: now }]])),
    );
    const weekly = await getWeeklyBootstrap(ownerId);
    expect(weekly.categories).toHaveLength(1);

    mocks.withUser.mockImplementationOnce(async (_uid, fn) => fn(makeFakeTx([[], []])));
    const jobs = await getJobsBootstrap(ownerId);
    expect(jobs.applications).toEqual([]);
    expect(jobs.statuses).toEqual([]);
    expect(mocks.withUser).toHaveBeenCalledTimes(2);
  });
});
