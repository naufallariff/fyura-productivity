import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { updateFinanceSettings } from "@/server/modules/finance/service";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  return handle(request, async (userId) =>
    json(await updateFinanceSettings(userId, await readBody(request))),
  );
}
