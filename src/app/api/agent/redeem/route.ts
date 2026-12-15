import { env } from "@/server/config/env";
import { DomainError } from "@/server/core/errors";
import { readBody } from "@/server/http/handler";
import { json, failure } from "@/server/http/response";
import { agentAuthorization } from "@/server/modules/agents/service";
import { consumeAgentLimit } from "@/server/modules/agents/limits";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    if (!env.AGENT_PAIRING_ENABLED)
      throw new DomainError("SERVICE_UNAVAILABLE", "Agent pairing is not enabled");
    if (request.headers.get("origin") !== new URL(env.APP_URL).origin)
      throw new DomainError("FORBIDDEN", "Origin is not allowed");
    consumeAgentLimit("redemption", 30);
    return json(await agentAuthorization.redeem(await readBody(request)));
  } catch (error) {
    return failure(error);
  }
}
