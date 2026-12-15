import { z } from "zod";
import { parse } from "@/server/core/validation";
import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { agentStore } from "@/server/modules/agents/repository";
import { env } from "@/server/config/env";
import { DomainError } from "@/server/core/errors";
export const runtime = "nodejs";
const input = z.union([
  z.object({ id: z.uuid() }).strict(),
  z.object({ all: z.literal(true) }).strict(),
]);
export async function POST(request: Request) {
  return handle(request, async (userId) => {
    if (!env.AGENT_PAIRING_ENABLED)
      throw new DomainError("SERVICE_UNAVAILABLE", "Agent pairing is not enabled");
    const value = parse(input, await readBody(request));
    if ("all" in value) await agentStore.revokeAll(userId, new Date());
    else await agentStore.revoke(userId, value.id, new Date());
    return json({ revoked: true });
  });
}
