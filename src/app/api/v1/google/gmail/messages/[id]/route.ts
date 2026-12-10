import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getGmailMessageDetail } from "@/server/modules/google/gmail-service";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handle(request, async (userId) => {
    const { id } = await context.params;
    return json(await getGmailMessageDetail(userId, id));
  });
}
