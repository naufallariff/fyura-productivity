import { z } from "zod";
import { DomainError } from "@/server/core/errors";
import { parse } from "@/server/core/validation";
import type { AgentGrant } from "./authorization";

export const agentRpcSchema = z
  .object({
    path: z.string().min(1).max(2000),
    method: z.enum(["GET", "POST", "PATCH"]),
    body: z.unknown().optional(),
  })
  .strict();
export type AgentRpc = z.infer<typeof agentRpcSchema>;
export function classifyAgentRpc(input: unknown) {
  const value = parse(agentRpcSchema, input);
  const u = new URL("http://agent.invalid/" + value.path);
  if (
    value.path.startsWith("/") ||
    u.hash ||
    u.origin !== "http://agent.invalid" ||
    value.path.includes("\\") ||
    u.pathname.slice(1) !== value.path.split("?")[0]
  )
    throw new DomainError("FORBIDDEN", "Agent operation is not supported");
  const key = u.pathname.slice(1);
  const match =
    /^(projects|project-columns|project-tasks|weekly-schedule|categories|job-applications|job-statuses)(?:\/([0-9a-f-]{36}))?$/.exec(
      key,
    );
  const move = /^projects\/([0-9a-f-]{36})\/move-card$/.exec(key);
  const read = value.method === "GET" && (key === "me" || !!match);
  const change =
    !u.search &&
    ((value.method === "POST" &&
      ((match &&
        !match[2] &&
        ["project-tasks", "weekly-schedule", "job-applications"].includes(match[1]!)) ||
        !!move)) ||
      (value.method === "PATCH" &&
        match?.[2] &&
        ["project-tasks", "weekly-schedule", "job-applications"].includes(match[1]!)));
  if (!read && !change) throw new DomainError("FORBIDDEN", "Agent operation is not supported");
  if (read && value.body !== undefined)
    throw new DomainError("VALIDATION_FAILED", "Read body is not supported");
  return { value, url: u, match, move, write: !read };
}
export interface AgentRpcDependencies {
  authenticate(token: string, write: boolean): Promise<AgentGrant>;
  allowOwner(userId: string): Promise<boolean>;
  limit(userId: string, write: boolean): Promise<void>;
  profile(userId: string): Promise<{ timezone: string }>;
  resource(name: string): {
    list(id: string, query: unknown): Promise<unknown>;
    get(id: string, key: string): Promise<unknown>;
    create(id: string, input: unknown): Promise<unknown>;
    update(id: string, key: string, input: unknown): Promise<unknown>;
  };
  move(userId: string, projectId: string, input: unknown): Promise<unknown>;
}
export async function executeAgentRpc(token: string, input: unknown, deps: AgentRpcDependencies) {
  const operation = classifyAgentRpc(input);
  const grant = await deps.authenticate(token, operation.write);
  if (!(await deps.allowOwner(grant.userId)))
    throw new DomainError("UNAUTHORIZED", "Agent account is not allowed");
  await deps.limit(grant.userId, operation.write);
  const { value, url, match, move } = operation;
  if (url.pathname === "/me") return { timezone: (await deps.profile(grant.userId)).timezone };
  if (move) return deps.move(grant.userId, move[1]!, value.body);
  const resource = deps.resource(match![1]!);
  const id = match![2];
  if (value.method === "POST") return resource.create(grant.userId, value.body);
  if (value.method === "PATCH") return resource.update(grant.userId, id!, value.body);
  if (id) return resource.get(grant.userId, id);
  const query: Record<string, string> = {};
  for (const [key, v] of url.searchParams) {
    if (Object.hasOwn(query, key))
      throw new DomainError("VALIDATION_FAILED", "Duplicate query parameter");
    query[key] = v;
  }
  return resource.list(grant.userId, query);
}
