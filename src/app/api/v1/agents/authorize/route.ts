import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { agentAuthorization } from "@/server/modules/agents/service";
import { env } from "@/server/config/env";
import { DomainError } from "@/server/core/errors";
export const runtime = "nodejs";
export async function POST(request: Request) {
  return handle(request, async (userId) => {
    if (!env.AGENT_PAIRING_ENABLED)
      throw new DomainError("SERVICE_UNAVAILABLE", "Agent pairing is not enabled");
    return json(await agentAuthorization.authorize(userId, await readBody(request)), 201);
  });
}
