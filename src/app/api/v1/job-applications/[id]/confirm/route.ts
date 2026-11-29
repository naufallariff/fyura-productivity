import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { confirmApplicationChange } from "@/server/modules/job-tracker/operations";
export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(request, async (userId) =>
    json(
      await confirmApplicationChange(userId, (await context.params).id, await readBody(request)),
    ),
  );
}
