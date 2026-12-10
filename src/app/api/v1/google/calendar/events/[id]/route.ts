import { handle, queryInput, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import {
  deleteCalendarEvent,
  updateCalendarEvent,
} from "@/server/modules/google/calendar-service";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handle(request, async (userId) => {
    const { id } = await context.params;
    const q = queryInput(request);
    return json(
      await updateCalendarEvent(userId, id, await readBody(request), q.timeZone || "Asia/Jakarta"),
    );
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handle(request, async (userId) => {
    const { id } = await context.params;
    const q = queryInput(request);
    return json(await deleteCalendarEvent(userId, id, q.calendarId || "primary"));
  });
}
