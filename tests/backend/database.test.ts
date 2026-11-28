import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import postgres from "postgres";
import { eq } from "drizzle-orm";

const session = vi.hoisted(() => ({ user: null as { id: string; email: string } | null }));
vi.mock("@/server/auth/auth", () => ({
  auth: async () => (session.user ? { user: session.user } : null),
}));

import { categoriesService as categories } from "@/server/modules/categories/service";
import { timeBlocksService as blocks } from "@/server/modules/daily-tracker/service";
import { getTimeSummary } from "@/server/modules/daily-tracker/summary";
import { scheduleItemsService as schedule } from "@/server/modules/weekly-scheduler/service";
import {
  projectsService as projects,
  columnsService as columns,
  tasksService as tasks,
  taskChecklistService as checks,
  labelsService as labels,
} from "@/server/modules/project-tracker/service";
import {
  assignTaskLabel,
  listTaskLabels,
  removeTaskLabel,
} from "@/server/modules/project-tracker/task-labels";
import {
  applicationsService as applications,
  eventsService as events,
} from "@/server/modules/job-tracker/service";
import { widgetsService as widgets } from "@/server/modules/dashboard/service";
import { getOverview } from "@/server/modules/dashboard/overview";
import * as user from "@/server/modules/user/service";
import sharp from "sharp";
import * as photo from "@/server/modules/user/photo-service";
import * as photoRoute from "@/app/api/v1/me/photo/route";
import { consumeRateLimit } from "@/server/core/rate-limit";
import { env } from "@/server/config/env";
import { upsertUserByEmail } from "@/server/db/users";
import { db, sqlClient } from "@/server/db/client";
import { activityCategories, rateLimits, users } from "@/server/db/schema";
import { withUser } from "@/server/db/tx";
import * as collection from "@/app/api/v1/[resource]/route";
import * as item from "@/app/api/v1/[resource]/[id]/route";

const integration = process.env.RUN_DB_TESTS === "1" ? describe : describe.skip;

integration("live runtime services and API boundary", () => {
  let admin: ReturnType<typeof postgres>;
  const fixtures: string[] = [];
  let owner: string;
  let stranger: string;
  const fixtureTag = randomUUID();

  beforeAll(async () => {
    if (!process.env.DATABASE_URL_MIGRATE)
      throw new Error("Migration connection required for test fixture cleanup");
    admin = postgres(process.env.DATABASE_URL_MIGRATE, {
      max: 1,
      prepare: false,
      connect_timeout: 10,
      onnotice: () => {},
    });
    for (const suffix of ["a", "b"]) {
      const id = randomUUID();
      await admin`insert into public.users (id, email, name) values (${id}, ${`backend-smoke-${fixtureTag}-${suffix}@example.invalid`}, 'Temporary backend test')`;
      fixtures.push(id);
    }
    [owner, stranger] = fixtures as [string, string];
  }, 30000);

  afterAll(async () => {
    try {
      if (admin && fixtures.length)
        await admin`delete from public.users where id in ${admin(fixtures)}`;
    } finally {
      if (admin) await admin.end({ timeout: 2 });
      await sqlClient.end({ timeout: 2 });
    }
  }, 30000);

  it("reads/updates profile and upserts durable preferences", async () => {
    const existing = await user.getProfile(owner);
    expect(existing.id).toBe(owner);
    expect(await upsertUserByEmail(existing.email.toUpperCase(), "Bootstrap test")).toBe(owner);
    const profile = await user.updateProfile(owner, {
      name: "Backend test",
      timezone: "Asia/Jakarta",
      locale: "id",
    });
    expect(profile.timezone).toBe("Asia/Jakarta");
    expect((await user.getPreferences(owner)).themeMode).toBe("light");
    expect((await user.savePreferences(owner, { themeMode: "dark" })).themeMode).toBe("dark");
    await user.savePreferences(owner, {
      backgroundStyle: "solid",
      backgroundColor: "#d4eaff",
      fontFamily: "system",
      fontScale: 110,
      density: "compact",
      reduceMotion: true,
      reduceTransparency: true,
      themeBundle: "violet",
    });
    const account = await user.getAccount(owner);
    expect(account.preferences).toMatchObject({
      themeMode: "dark",
      backgroundStyle: "solid",
      backgroundColor: "#d4eaff",
      fontFamily: "system",
      fontScale: 110,
      density: "compact",
      reduceMotion: true,
      reduceTransparency: true,
      themeBundle: "violet",
    });
    await expect(
      user.updateProfile(owner, { email: "unexpected@example.invalid" }),
    ).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
  });

  it("stores bounded profile photos privately, enforces upload boundaries and removes them", async () => {
    const image = await sharp({
      create: { width: 400, height: 300, channels: 3, background: "#6842f5" },
    })
      .png()
      .toBuffer();
    const saved = await photo.saveProfilePhoto(owner, image);
    expect(saved.photoVersion).toBeTruthy();
    const found = await photo.getProfilePhoto(owner);
    expect((await sharp(found.data!).metadata()).format).toBe("webp");
    expect(await user.getProfile(owner)).not.toHaveProperty("photoData");
    expect((await user.getAccount(owner)).profile).not.toHaveProperty("photoData");
    expect(
      await withUser(stranger, (tx) =>
        tx.select({ id: users.id }).from(users).where(eq(users.id, owner)),
      ),
    ).toEqual([]);
    await expect(photo.getProfilePhoto(stranger)).rejects.toMatchObject({ code: "NOT_FOUND" });
    const url = new URL("/api/v1/me/photo", env.APP_URL);
    session.user = null;
    expect((await photoRoute.GET(new Request(url))).status).toBe(401);
    session.user = { id: owner, email: env.ALLOWED_EMAILS[0]! };
    try {
      const upload = (origin: string, body: Uint8Array = image, type = "image/png") =>
        new Request(url, {
          method: "PUT",
          headers: { Origin: origin, "Content-Type": type },
          body: new Uint8Array(body),
        });
      expect((await photoRoute.PUT(upload("https://other.invalid"))).status).toBe(403);
      expect((await photoRoute.PUT(upload(url.origin, image, "image/svg+xml"))).status).toBe(400);
      expect((await photoRoute.PUT(upload(url.origin, Buffer.alloc(256 * 1024 + 1)))).status).toBe(
        400,
      );
      expect((await photoRoute.PUT(upload(url.origin))).status).toBe(200);
      const response = await photoRoute.GET(new Request(url));
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(response.headers.get("content-type")).toBe("image/webp");
      expect(
        (
          await photoRoute.DELETE(
            new Request(url, { method: "DELETE", headers: { Origin: url.origin } }),
          )
        ).status,
      ).toBe(200);
      expect((await photoRoute.GET(new Request(url))).status).toBe(404);
      expect((await user.getProfile(owner)).photoVersion).toBeNull();
    } finally {
      session.user = null;
    }
  });

  it("creates, reads, paginates, updates and deletes categories", async () => {
    const a = await categories.create(owner, { name: "Category A" });
    const b = await categories.create(owner, { name: "Category B" });
    expect((await categories.get(owner, a.id)).name).toBe("Category A");
    const first = await categories.list(owner, { limit: 1 });
    expect(first.nextCursor).not.toBeNull();
    const second = await categories.list(owner, { limit: 1, cursor: first.nextCursor });
    expect(second.items[0]!.id).not.toBe(first.items[0]!.id);
    expect((await categories.update(owner, a.id, { name: "Renamed" })).name).toBe("Renamed");
    await categories.remove(owner, a.id);
    await categories.remove(owner, b.id);
    await expect(categories.get(owner, a.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("records actual intervals, calculates metrics and supports ongoing time without status", async () => {
    const category = await categories.create(owner, { name: "Focus", isFocus: true });
    const startedAt = new Date(Date.now() - 3600000).toISOString();
    const endedAt = new Date(Date.now() + 3600000).toISOString();
    const row = await blocks.create(owner, {
      categoryId: category.id,
      activity: "Current work",
      startedAt,
      endedAt,
    });
    expect(row).not.toHaveProperty("status");
    expect((await blocks.get(owner, row.id)).activity).toBe("Current work");
    expect((await blocks.list(owner, { categoryId: category.id })).items).toHaveLength(1);
    expect((await blocks.update(owner, row.id, { activity: "Changed activity" })).activity).toBe(
      "Changed activity",
    );
    const summary = await getTimeSummary(owner, { from: startedAt, until: endedAt });
    expect(summary.focusMinutes).toBeGreaterThan(59);
    expect(summary.focusMinutes).toBeLessThan(62);
    await expect(
      blocks.update(owner, row.id, { endedAt: new Date(Date.now() - 7200000).toISOString() }),
    ).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
    await expect(
      blocks.create(owner, {
        categoryId: category.id,
        activity: "Wrong status",
        startedAt,
        endedAt,
        status: "DONE",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
    await expect(categories.remove(owner, category.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await blocks.remove(owner, row.id);
    await categories.remove(owner, category.id);
  });

  it("allows more than ten independent activities in one weekday", async () => {
    const ids: string[] = [];
    for (let n = 0; n < 12; n++)
      ids.push(
        (
          await schedule.create(owner, {
            weekday: 1,
            title: `Agenda ${n}`,
            startMinute: 60 + n * 10,
            endMinute: 65 + n * 10,
          })
        ).id,
      );
    expect((await schedule.list(owner, { weekday: "1" })).items).toHaveLength(12);
    expect((await schedule.get(owner, ids[0])).title).toBe("Agenda 0");
    expect(
      (await schedule.update(owner, ids[0], { startMinute: 1380, endMinute: 30, endDayOffset: 1 }))
        .endDayOffset,
    ).toBe(1);
    await expect(
      schedule.update(owner, ids[1], { startMinute: 1000, endMinute: 10 }),
    ).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
    for (const id of ids) await schedule.remove(owner, id);
  }, 30000);

  it("supports project, column, task, task checklist and label CRUD", async () => {
    const project = await projects.create(owner, { title: "Project" });
    expect((await projects.get(owner, project.id)).title).toBe("Project");
    expect((await projects.list(owner)).items).toHaveLength(1);
    expect((await projects.update(owner, project.id, { starred: true })).starred).toBe(true);
    const column = await columns.create(owner, {
      projectId: project.id,
      title: "To do",
      position: 0,
    });
    expect((await columns.get(owner, column.id)).title).toBe("To do");
    expect((await columns.list(owner, { projectId: project.id })).items).toHaveLength(1);
    await columns.update(owner, column.id, { title: "Done", isDone: true });
    const task = await tasks.create(owner, {
      projectId: project.id,
      columnId: column.id,
      title: "Task",
      position: 0,
    });
    expect((await tasks.get(owner, task.id)).columnId).toBe(column.id);
    expect((await tasks.list(owner, { columnId: column.id })).items).toHaveLength(1);
    await tasks.update(owner, task.id, { title: "Updated task" });
    const check = await checks.create(owner, {
      projectId: project.id,
      taskId: task.id,
      title: "Task subitem",
      position: 0,
    });
    expect((await checks.get(owner, check.id)).isDone).toBe(false);
    expect((await checks.update(owner, check.id, { isDone: true })).isDone).toBe(true);
    expect((await checks.list(owner, { taskId: task.id })).items).toHaveLength(1);
    const label = await labels.create(owner, {
      projectId: project.id,
      name: "Important",
      color: "#ff0000",
    });
    expect((await labels.get(owner, label.id)).name).toBe("Important");
    await labels.update(owner, label.id, { name: "Priority" });
    expect((await labels.list(owner, { projectId: project.id })).items).toHaveLength(1);
    await assignTaskLabel(owner, task.id, label.id);
    expect(await listTaskLabels(owner, task.id)).toHaveLength(1);
    await removeTaskLabel(owner, task.id, label.id);
    expect(await listTaskLabels(owner, task.id)).toHaveLength(0);
    expect((await getOverview(owner)).tasks).toEqual([{ done: true, total: 1 }]);
    await checks.remove(owner, check.id);
    await labels.remove(owner, label.id);
    await tasks.remove(owner, task.id);
    await columns.remove(owner, column.id);
    await projects.remove(owner, project.id);
  }, 30000);

  it("writes application changes and timeline atomically, with follow-up event CRUD", async () => {
    const app = await applications.create(owner, {
      company: "Test company",
      role: "Engineer",
      status: "Applied",
    });
    expect((await applications.get(owner, app.id)).company).toBe("Test company");
    await applications.update(owner, app.id, { status: "Interview" });
    const timeline = await events.list(owner, { applicationId: app.id });
    expect(timeline.items.find((entry) => entry.kind === "STATUS_CHANGED")).toMatchObject({
      fromStatus: "Applied",
      toStatus: "Interview",
    });
    const follow = await events.create(owner, {
      applicationId: app.id,
      kind: "FOLLOW_UP",
      occurredAt: new Date().toISOString(),
      notes: "Contacted recruiter",
    });
    expect((await events.get(owner, follow.id)).kind).toBe("FOLLOW_UP");
    await events.update(owner, follow.id, { notes: "Updated note" });
    await events.remove(owner, follow.id);
    expect((await applications.list(owner, { status: "Interview" })).items).toHaveLength(1);
    await applications.remove(owner, app.id);
    expect((await events.list(owner, { applicationId: app.id })).items).toHaveLength(0);
  });

  it("stores widget layout with grid validation and reads the aggregate overview", async () => {
    const row = await widgets.create(owner, {
      widgetKey: "tracked-time",
      gridX: 0,
      gridY: 0,
      width: 4,
      height: 2,
    });
    expect((await widgets.get(owner, row.id)).width).toBe(4);
    expect((await widgets.list(owner)).items).toHaveLength(1);
    expect((await widgets.update(owner, row.id, { width: 6 })).width).toBe(6);
    await expect(widgets.update(owner, row.id, { gridX: 10 })).rejects.toMatchObject({
      code: "VALIDATION_FAILED",
    });
    expect((await getOverview(owner)).activeProjects).toBe(0);
    await widgets.remove(owner, row.id);
  });

  it("enforces owner scoping, composite references and transaction-local RLS", async () => {
    const category = await categories.create(owner, { name: "Private category" });
    expect((await categories.list(stranger)).items).toHaveLength(0);
    await expect(categories.get(stranger, category.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      categories.update(stranger, category.id, { name: "Stolen" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(categories.remove(stranger, category.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      blocks.create(stranger, {
        categoryId: category.id,
        activity: "Cross-owner",
        startedAt: new Date(Date.now() - 60000).toISOString(),
        endedAt: new Date().toISOString(),
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    const hidden = await withUser(stranger, (tx) =>
      tx.select().from(activityCategories).where(eq(activityCategories.id, category.id)),
    );
    expect(hidden).toHaveLength(0);
    expect(
      await db.select().from(activityCategories).where(eq(activityCategories.id, category.id)),
    ).toHaveLength(0);
    await categories.remove(owner, category.id);
  });

  it("serves authenticated HTTP CRUD and rejects anonymous, cross-origin and unexpected input", async () => {
    await consumeRateLimit(owner, "read");
    const url = `${env.APP_URL}/api/v1/categories`;
    const context = { params: Promise.resolve({ resource: "categories" }) };
    session.user = null;
    expect((await collection.GET(new Request(url), context)).status).toBe(401);
    session.user = { id: "invalid", email: env.ALLOWED_EMAILS[0]! };
    expect((await collection.GET(new Request(url), context)).status).toBe(401);
    session.user = { id: owner, email: env.ALLOWED_EMAILS[0]! };
    const request = (method: string, body?: unknown, origin = new URL(env.APP_URL).origin) =>
      new Request(url, {
        method,
        headers: { origin, "content-type": "application/json" },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    expect(
      (
        await collection.POST(
          request("POST", { name: "Blocked" }, "https://other.invalid"),
          context,
        )
      ).status,
    ).toBe(403);
    expect(
      (await collection.POST(request("POST", { name: "Blocked", userId: stranger }), context))
        .status,
    ).toBe(400);
    const created = await collection.POST(request("POST", { name: "HTTP category" }), context);
    expect(created.status).toBe(201);
    expect(created.headers.get("cache-control")).toBe("no-store");
    const body = (await created.json()) as { data: { id: string } };
    const detail = { params: Promise.resolve({ resource: "categories", id: body.data.id }) };
    expect((await item.GET(new Request(url), detail)).status).toBe(200);
    expect((await item.PATCH(request("PATCH", { name: "HTTP updated" }), detail)).status).toBe(200);
    expect((await item.DELETE(request("DELETE"), detail)).status).toBe(200);
    expect((await collection.GET(new Request(`${url}?limit=1&limit=2`), context)).status).toBe(400);
    expect(
      (await collection.GET(new Request(url), { params: Promise.resolve({ resource: "notes" }) }))
        .status,
    ).toBe(404);
    const windowStart = new Date(Math.floor(Date.now() / 60000) * 60000);
    await withUser(owner, (tx) =>
      tx
        .insert(rateLimits)
        .values({ userId: owner, bucket: "write", windowStart, count: 60 })
        .onConflictDoUpdate({
          target: [rateLimits.userId, rateLimits.bucket],
          set: { windowStart, count: 60 },
        }),
    );
    expect((await collection.POST(request("POST", { name: "Rate blocked" }), context)).status).toBe(
      429,
    );
    session.user = null;
  });
});
