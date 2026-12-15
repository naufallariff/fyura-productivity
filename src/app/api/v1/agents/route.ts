import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { agentStore } from "@/server/modules/agents/repository";
import { env } from "@/server/config/env";
export const runtime = "nodejs";
export async function GET(request: Request) {
  return handle(request, async (userId) =>
    json({
      enabled: env.AGENT_PAIRING_ENABLED,
      grants: env.AGENT_PAIRING_ENABLED
        ? (await agentStore.list(userId)).map((g) => ({
            id: g.id,
            name: g.name,
            canWrite: g.canWrite,
            expiresAt: g.expiresAt,
            revokedAt: g.revokedAt,
          }))
        : [],
    }),
  );
}
