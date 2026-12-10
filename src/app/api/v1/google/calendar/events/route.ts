import { handle, queryInput, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import {
  createCalendarEvent,
  listCalendarWorkspace,
} from "@/server/modules/google/calendar-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const q = queryInput(request);
    const now = new Date();
    const defaultMin = new Date(now.getTime() - 14 * 86400000).toISOString();
    const defaultMax = new Date(now.getTime() + 45 * 86400000).toISOString();

    return json(
      await listCalendarWorkspace(userId, {
        timeMin: q.timeMin || defaultMin,
        timeMax: q.timeMax || defaultMax,
        timeZone: q.timeZone || "Asia/Jakarta",
      }),
    );
  });
}

export async function POST(request: Request) {
  return handle(request, async (userId) => {
    const q = queryInput(request);
    return json(
      await createCalendarEvent(userId, await readBody(request), q.timeZone || "Asia/Jakarta"),
    );
  });
}
