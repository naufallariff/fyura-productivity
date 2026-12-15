import { env } from "@/server/config/env";
import { isAllowedEmail } from "@/server/auth/allowlist";
import { DomainError } from "@/server/core/errors";
import { readBody } from "@/server/http/handler";
import { json, failure } from "@/server/http/response";
import { resource } from "@/server/http/resources";
import { getAgentAccount } from "@/server/modules/agents/repository";
import { moveCard } from "@/server/modules/project-tracker/board-operations";
import { agentAuthorization } from "@/server/modules/agents/service";
import { executeAgentRpc } from "@/server/modules/agents/rpc";
import { consumeRateLimit } from "@/server/core/rate-limit";
import { consumeAgentLimit } from "@/server/modules/agents/limits";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    if (!env.AGENT_PAIRING_ENABLED)
      throw new DomainError("SERVICE_UNAVAILABLE", "Agent access is not enabled");
    if (request.headers.get("origin") !== new URL(env.APP_URL).origin)
      throw new DomainError("FORBIDDEN", "Origin is not allowed");
    const bearer = request.headers
      .get("authorization")
      ?.match(/^Bearer (fya_[A-Za-z0-9_-]{43})$/)?.[1];
    if (!bearer) throw new DomainError("UNAUTHORIZED", "Agent credential required");
    consumeAgentLimit("rpc-auth-attempt", 120);
    let profile: ReturnType<typeof getAgentAccount> | undefined;
    const load = (id: string) => (profile ??= getAgentAccount(id));
    const data = await executeAgentRpc(bearer, await readBody(request), {
      async authenticate(token, write) {
        const grant = await agentAuthorization.authenticate(token, write);
        consumeAgentLimit(grant.id, write ? 30 : 60);
        return grant;
      },
      async allowOwner(id) {
        return isAllowedEmail((await load(id)).email, env.ALLOWED_EMAILS);
      },
      async limit(id, write) {
        await consumeRateLimit(id, write ? "write" : "read");
      },
      profile: load,
      resource,
      move: moveCard,
    });
    if (Buffer.byteLength(JSON.stringify(data), "utf8") > 512 * 1024)
      throw new DomainError(
        "VALIDATION_FAILED",
        "Reduce page size; agent response exceeds 512 KiB",
      );
    return json(data);
  } catch (error) {
    return failure(error);
  }
}
