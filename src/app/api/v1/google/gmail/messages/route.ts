import { handle, queryInput, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import {
  listGmailWorkspace,
  mutateGmailMessages,
  sendGmailMessage,
} from "@/server/modules/google/gmail-service";
import type { GmailCategory } from "@/shared/google/gmail";

export const runtime = "nodejs";

const VALID_CATS = new Set<GmailCategory>([
  "primary",
  "promotions",
  "social",
  "updates",
  "forums",
  "starred",
  "sent",
  "trash",
  "all",
]);

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const q = queryInput(request);
    const category: GmailCategory = VALID_CATS.has(q.category as GmailCategory)
      ? (q.category as GmailCategory)
      : "primary";

    return json(
      await listGmailWorkspace(userId, {
        category,
        unreadOnly: q.unread === "1",
        hasAttachment: q.hasAttachment === "1",
        text: q.q || "",
        pageToken: q.pageToken || undefined,
      }),
    );
  });
}

export async function PATCH(request: Request) {
  return handle(request, async (userId) =>
    json(await mutateGmailMessages(userId, await readBody(request))),
  );
}

export async function POST(request: Request) {
  return handle(request, async (userId) =>
    json(await sendGmailMessage(userId, await readBody(request))),
  );
}
