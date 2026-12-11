import "server-only";
import { z } from "zod";
import { DomainError } from "@/server/core/errors";
import {
  buildGoogleEventPayload,
  parseGoogleCalendarEvent,
  type CalendarEventItem,
  type GoogleCalendarMeta,
} from "@/shared/google/calendar";
import {
  getGoogleConnectionStatus,
  getValidGoogleAccessToken,
  type GoogleConnectionPublicStatus,
} from "./service";

const CAL_API = "https://www.googleapis.com/calendar/v3";

function hasCalendarScope(scopes: string[]): boolean {
  return scopes.some(
    (s) => s.includes("auth/calendar") && !s.endsWith("calendar.readonly"),
  ) || scopes.some((s) => s.includes("auth/calendar"));
}

export interface CalendarWorkspaceData {
  google: GoogleConnectionPublicStatus;
  missingScope: boolean;
  calendars: GoogleCalendarMeta[];
  events: CalendarEventItem[];
}

export async function listCalendarWorkspace(
  userId: string,
  params: {
    timeMin: string;
    timeMax: string;
    timeZone: string;
  },
): Promise<CalendarWorkspaceData> {
  const google = await getGoogleConnectionStatus(userId);
  if (!google.connected || !hasCalendarScope(google.scopes)) {
    return {
      google,
      missingScope: true,
      calendars: [],
      events: [],
    };
  }

  const accessToken = await getValidGoogleAccessToken(userId);
  const calListRes = await fetch(`${CAL_API}/users/me/calendarList`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (calListRes.status === 401 || calListRes.status === 403) {
    return {
      google,
      missingScope: true,
      calendars: [],
      events: [],
    };
  }

  if (!calListRes.ok) {
    throw new DomainError("SERVICE_UNAVAILABLE", "Could not load Google calendars.");
  }

  const calListJson = (await calListRes.json()) as {
    items?: {
      id?: string;
      summary?: string;
      backgroundColor?: string;
      primary?: boolean;
      accessRole?: string;
      selected?: boolean;
    }[];
  };

  const calendars: GoogleCalendarMeta[] = (calListJson.items ?? [])
    .filter((c) => Boolean(c.id))
    .map((c) => ({
      id: c.id!,
      summary: c.summary || c.id!,
      backgroundColor: c.backgroundColor || "#6366f1",
      primary: Boolean(c.primary),
      accessRole: c.accessRole || "reader",
    }));

  const targetCals = calendars.slice(0, 6);
  const eventsPerCal = await Promise.all(
    targetCals.map(async (cal) => {
      const qs = new URLSearchParams({
        timeMin: params.timeMin,
        timeMax: params.timeMax,
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "250",
        timeZone: params.timeZone,
      });
      const evRes = await fetch(
        `${CAL_API}/calendars/${encodeURIComponent(cal.id)}/events?${qs.toString()}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!evRes.ok) return [];
      const evJson = (await evRes.json()) as { items?: Record<string, unknown>[] };
      return (evJson.items ?? []).map((raw) =>
        parseGoogleCalendarEvent(raw, cal.id, cal.backgroundColor, params.timeZone),
      );
    }),
  );

  return {
    google,
    missingScope: false,
    calendars,
    events: eventsPerCal.flat(),
  };
}

const eventMutationSchema = z
  .object({
    calendarId: z.string().trim().min(1).default("primary"),
    title: z.string().trim().min(1).max(300),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startTime: z.string().regex(/^\d{2}:\d{2}/).default("09:00"),
    endTime: z.string().regex(/^\d{2}:\d{2}/).default("10:00"),
    isAllDay: z.boolean().default(false),
    location: z.string().trim().max(300).optional(),
    description: z.string().trim().max(5000).optional(),
    attendeesCsv: z.string().trim().max(1000).optional(),
    addMeet: z.boolean().default(false),
    colorId: z.string().trim().max(8).optional(),
    recurrenceRule: z
      .string()
      .trim()
      .regex(/^RRULE:[A-Z0-9;=,_+-]+$/)
      .optional(),
  })
  .strict();

export async function createCalendarEvent(userId: string, body: unknown, timeZone: string) {
  const parsed = eventMutationSchema.safeParse(body);
  if (!parsed.success) {
    throw new DomainError("VALIDATION_FAILED", "Event title and valid date/time are required.");
  }

  const accessToken = await getValidGoogleAccessToken(userId);
  const payload = buildGoogleEventPayload(parsed.data, timeZone);

  const res = await fetch(
    `${CAL_API}/calendars/${encodeURIComponent(parsed.data.calendarId)}/events?conferenceDataVersion=1`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new DomainError(
      res.status === 401 || res.status === 403 ? "UNAUTHORIZED" : "SERVICE_UNAVAILABLE",
      err.error?.message || "Could not create event in Google Calendar.",
    );
  }

  const created = (await res.json()) as Record<string, unknown>;
  return parseGoogleCalendarEvent(created, parsed.data.calendarId, "#6366f1", timeZone);
}

export async function updateCalendarEvent(
  userId: string,
  eventId: string,
  body: unknown,
  timeZone: string,
) {
  const parsed = eventMutationSchema.safeParse(body);
  if (!parsed.success) {
    throw new DomainError("VALIDATION_FAILED", "Event title and valid date/time are required.");
  }

  const accessToken = await getValidGoogleAccessToken(userId);
  const payload = buildGoogleEventPayload(parsed.data, timeZone);

  const res = await fetch(
    `${CAL_API}/calendars/${encodeURIComponent(parsed.data.calendarId)}/events/${encodeURIComponent(eventId)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  if (!res.ok) {
    throw new DomainError("SERVICE_UNAVAILABLE", "Could not update Google Calendar event.");
  }

  const updated = (await res.json()) as Record<string, unknown>;
  return parseGoogleCalendarEvent(updated, parsed.data.calendarId, "#6366f1", timeZone);
}

export async function deleteCalendarEvent(
  userId: string,
  eventId: string,
  calendarId = "primary",
) {
  const accessToken = await getValidGoogleAccessToken(userId);
  const res = await fetch(
    `${CAL_API}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!res.ok && res.status !== 204 && res.status !== 410) {
    throw new DomainError("SERVICE_UNAVAILABLE", "Could not delete Google Calendar event.");
  }
  return { deleted: true, id: eventId };
}
