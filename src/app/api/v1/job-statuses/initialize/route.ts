import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { initializeStatuses } from "@/server/modules/job-tracker/operations";
export const runtime = "nodejs";
export async function POST(request: Request) {
  return handle(request, async (userId) =>
    json(await initializeStatuses(userId, await readBody(request)), 201),
  );
}
