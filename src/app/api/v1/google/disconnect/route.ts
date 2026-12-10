import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { disconnectGoogle } from "@/server/modules/google/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(request, async (userId) => {
    await disconnectGoogle(userId);
    return json({ disconnected: true });
  });
}
