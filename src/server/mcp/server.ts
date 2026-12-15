import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { tasksCreate, tasksPatch } from "../modules/project-tracker/schemas";
import { applicationsCreate, applicationsPatch } from "../modules/job-tracker/schemas";
import { scheduleItemsCreate, scheduleItemsPatch } from "../modules/weekly-scheduler/schemas";
import { validateScheduleItem } from "../modules/weekly-scheduler/rules";
import { findOverlaps, type ScheduleEntry } from "@/shared/weekly-scheduler/model";
import { readBoundedJson, RPC_RESPONSE_BYTES } from "./bounded-json";

const resources = z.enum([
  "projects",
  "project-columns",
  "project-tasks",
  "weekly-schedule",
  "categories",
  "job-applications",
  "job-statuses",
]);
type Resource = z.infer<typeof resources>;
const pages: Record<Resource, string> = {
  projects: "/projects",
  "project-columns": "/projects",
  "project-tasks": "/projects",
  "weekly-schedule": "/weekly-scheduler",
  categories: "/weekly-scheduler",
  "job-applications": "/jobs",
  "job-statuses": "/jobs",
};
class SafeError extends Error {}
const fail = (code: string) => {
  throw new SafeError(code);
};
type Row = Record<string, unknown>;

export function createProductivityServer(config: {
  origin: string;
  session?: string;
  agentToken?: string;
  fetch?: typeof fetch;
}) {
  const url = new URL(config.origin);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/" ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    ) ||
    (!config.session && !config.agentToken) ||
    (!!config.session && !!config.agentToken) ||
    /[\r\n]/.test(config.session ?? "") ||
    (!!config.agentToken && !/^fya_[A-Za-z0-9_-]{43}$/.test(config.agentToken))
  )
    throw new Error("Invalid MCP configuration");
  const origin = url.origin;
  const fetcher = config.fetch ?? fetch;
  const server = new McpServer({ name: "fyura-productivity", version: "0.1.0" });
  async function api<T = Row>(path: string, method = "GET", body?: unknown): Promise<T> {
    try {
      const response = await fetcher(
        `${origin}${config.agentToken ? "/api/agent/rpc" : `/api/v1/${path}`}`,
        {
          method: config.agentToken ? "POST" : method,
          redirect: "error",
          signal: AbortSignal.timeout(15000),
          headers: {
            ...(config.agentToken
              ? { authorization: `Bearer ${config.agentToken}` }
              : { cookie: config.session! }),
            origin,
            "content-type": "application/json",
          },
          ...(config.agentToken
            ? { body: JSON.stringify({ path, method, ...(body === undefined ? {} : { body }) }) }
            : body === undefined
              ? {}
              : { body: JSON.stringify(body) }),
        },
      );
      if (!response.ok)
        fail(
          (
            {
              401: "UNAUTHORIZED",
              403: "FORBIDDEN",
              404: "NOT_FOUND",
              409: "CONFLICT",
              429: "RATE_LIMITED",
              400: "VALIDATION_FAILED",
            } as Record<number, string>
          )[response.status] ?? "SERVICE_UNAVAILABLE",
        );
      return (await readBoundedJson<{ data: T }>(response, RPC_RESPONSE_BYTES)).data;
    } catch (error) {
      if (error instanceof SafeError) throw error;
      return fail("REQUEST_UNCERTAIN: reconcile reads before a new mutation request ID");
    }
  }
  const link = (resource: Resource, row: Row) => ({ ...row, uiUrl: `${origin}${pages[resource]}` });
  async function safe(task: () => Promise<unknown>) {
    try {
      return { content: [{ type: "text" as const, text: JSON.stringify(await task()) }] };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: error instanceof SafeError ? error.message : "VALIDATION_FAILED",
          },
        ],
      };
    }
  }
  server.registerTool(
    "fyura_read",
    {
      description:
        "Read/search owner-scoped projects, cards, columns, recurring weekly slots, categories, applications or statuses. Search filters only this page; follow nextCursor. Names can be ambiguous: use returned UUIDs for changes. IDs and module UI links returned. Weekly times are local recurring wall times.",
      inputSchema: z
        .object({
          resource: resources,
          id: z.uuid().optional(),
          search: z.string().max(200).optional(),
          limit: z.number().int().min(1).max(100).default(50),
          cursor: z.uuid().optional(),
          projectId: z.uuid().optional(),
          columnId: z.uuid().optional(),
          weekday: z.number().int().min(1).max(7).optional(),
          status: z.string().max(80).optional(),
        })
        .strict(),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ resource, id, search, ...query }) =>
      safe(async () => {
        if (id) return link(resource, await api(`${resource}/${id}`));
        const params = new URLSearchParams();
        Object.entries(query).forEach(([k, v]) => {
          if (v !== undefined) params.set(k, String(v));
        });
        const page = await api<{ items: Row[]; nextCursor: string | null }>(
          `${resource}?${params}`,
        );
        const items = (page.items as Row[]).filter(
          (row) =>
            !search ||
            [row.title, row.name, row.company, row.role].some(
              (v) => typeof v === "string" && v.toLowerCase().includes(search.toLowerCase()),
            ),
        );
        return {
          ...page,
          items: items.map((row) => link(resource, row)),
          searchScope: "current page",
        };
      }),
  );
  const mutations = z.discriminatedUnion("action", [
    z.object({ action: z.literal("create_card"), input: tasksCreate }),
    z.object({
      action: z.literal("update_card"),
      input: z.object({ id: z.uuid(), changes: tasksPatch }).strict(),
    }),
    z.object({
      action: z.literal("move_card"),
      input: z
        .object({
          projectId: z.uuid(),
          taskId: z.uuid(),
          columnId: z.uuid(),
          beforeId: z.uuid().nullable(),
        })
        .strict(),
    }),
    z.object({
      action: z.literal("create_slot"),
      input: scheduleItemsCreate.extend({ timezone: z.string().min(1).max(100) }),
    }),
    z.object({
      action: z.literal("update_slot"),
      input: z
        .object({ id: z.uuid(), timezone: z.string().min(1).max(100), changes: scheduleItemsPatch })
        .strict(),
    }),
    z.object({ action: z.literal("create_application"), input: applicationsCreate }),
    z.object({
      action: z.literal("update_application"),
      input: z.object({ id: z.uuid(), changes: applicationsPatch }).strict(),
    }),
  ]);
  server.registerTool(
    "fyura_describe",
    {
      description:
        "Start here: discover current account timezone, exact input schemas for all supported changes, pagination and retry rules. Schemas describe JSON inputs before domain transformations.",
      inputSchema: z.object({}).strict(),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () =>
      safe(async () => ({
        timezone: (await api("me")).timezone,
        operations: z.toJSONSchema(mutations, { io: "input" }),
        rules: [
          "Names are search terms only; changes require UUIDs.",
          "Search filters the current page; continue nextCursor even if filtered items are empty.",
          "Weekly slots recur in account wall time; overlap is allowed with warnings. No date exceptions.",
          "Use one requestId per intent. Same process retries reuse the result; after restart reconcile reads. Uncertain writes are never automatically repeated.",
          "Status changes use update_application and append the existing application timeline transactionally.",
        ],
      })),
  );
  // Keep every attempt until process exit. Never evict uncertainty and silently retry it.
  const attempts = new Map<string, { fingerprint: string; result: Promise<unknown> }>();
  let queue: Promise<unknown> = Promise.resolve();
  function canonical(value: unknown): string {
    if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
    if (value && typeof value === "object")
      return `{${Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
        .join(",")}}`;
    return JSON.stringify(value);
  }
  server.registerTool(
    "fyura_change",
    {
      description:
        "Create/update cards, move cards transactionally, create/update recurring weekly slots, create/update applications including status. Use UUIDs from discovery; never guess names. Input is validated against existing domain schemas. Mandatory requestId deduplicates within this process only; after restart reconcile reads before new attempts. Slot timezone must equal account timezone; overlaps are allowed with warnings. No date exceptions. Update uses {id,changes}; create uses domain fields. move_card uses {projectId,taskId,columnId,beforeId:null|UUID}.",
      inputSchema: z
        .object({
          requestId: z.string().min(1).max(100),
          action: z.enum([
            "create_card",
            "update_card",
            "move_card",
            "create_slot",
            "update_slot",
            "create_application",
            "update_application",
          ]),
          input: z.record(z.string(), z.unknown()),
        })
        .strict(),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ requestId, action, input }) =>
      safe(async () => {
        const fingerprint = canonical({ action, input });
        const existing = attempts.get(requestId);
        if (existing) {
          if (existing.fingerprint !== fingerprint) fail("REQUEST_ID_CONFLICT");
          return existing.result;
        }
        if (attempts.size >= 1000) fail("ATTEMPT_LIMIT: reconcile state before restarting");
        const parsed = mutations.safeParse({ action, input });
        if (!parsed.success) fail("VALIDATION_FAILED");
        const value = parsed.data!;
        const perform = async () => {
          if (value.action === "move_card") {
            const { projectId, ...body } = value.input;
            return link(
              "project-tasks",
              await api(`projects/${projectId}/move-card`, "POST", body),
            );
          }
          if (value.action === "create_slot" || value.action === "update_slot") {
            const profile = await api("me");
            if (profile.timezone !== value.input.timezone)
              fail("TIMEZONE_MISMATCH: use account timezone and local recurring wall times");
            const update = value.action === "update_slot";
            const id = update ? value.input.id : "new";
            const body = update
              ? value.input.changes
              : (({ timezone: _timezone, ...rest }) => {
                  void _timezone;
                  return rest;
                })(value.input);
            const before = update ? await api(`weekly-schedule/${id}`) : {};
            const candidate = { endDayOffset: 0, ...before, ...body, id } as ScheduleEntry;
            validateScheduleItem(candidate);
            const entries: ScheduleEntry[] = [];
            let cursor: string | null = null;
            do {
              if (entries.length >= 1000)
                fail("SCHEDULE_TOO_LARGE: conflict preview exceeds the 1000-slot request budget");
              const page: { items: ScheduleEntry[]; nextCursor: string | null } = await api<{
                items: ScheduleEntry[];
                nextCursor: string | null;
              }>(
                `weekly-schedule?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
              );
              entries.push(...page.items);
              cursor = page.nextCursor;
            } while (cursor);
            const overlaps = findOverlaps(candidate, entries).map((row) => row.id);
            const row = await api(
              `weekly-schedule${update ? `/${id}` : ""}`,
              update ? "PATCH" : "POST",
              body,
            );
            return {
              ...link("weekly-schedule", row),
              timezone: profile.timezone,
              overlaps,
              warning: overlaps.length ? "overlap allowed; preview may change concurrently" : null,
            };
          }
          const resource = value.action.endsWith("card") ? "project-tasks" : "job-applications";
          if (value.action === "update_card" || value.action === "update_application")
            return link(
              resource,
              await api(`${resource}/${value.input.id}`, "PATCH", value.input.changes),
            );
          return link(resource, await api(resource, "POST", value.input));
        };
        const result = queue.then(perform);
        queue = result.catch(() => undefined);
        attempts.set(requestId, { fingerprint, result });
        return result;
      }),
  );
  return server;
}
