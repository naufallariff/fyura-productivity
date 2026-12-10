import { requestJson } from "./http";
import type { DecodedGmailMessage, GmailCategory } from "@/shared/google/gmail";
import type {
  CalendarEventItem,
  CreateOrUpdateEventInput,
  GoogleCalendarMeta,
} from "@/shared/google/calendar";

export interface GmailListPayload {
  google: {
    connected: boolean;
    googleEmail: string | null;
    scopes: string[];
    status: "connected" | "needs_reconnect" | "disconnected";
  };
  missingScope: boolean;
  messages: DecodedGmailMessage[];
  nextPageToken: string | null;
  resultSizeEstimate: number;
}

export function listGmailClient(
  params: {
    category: GmailCategory;
    unread?: boolean;
    hasAttachment?: boolean;
    q?: string;
    pageToken?: string;
  },
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams({ category: params.category });
  if (params.unread) qs.set("unread", "1");
  if (params.hasAttachment) qs.set("hasAttachment", "1");
  if (params.q?.trim()) qs.set("q", params.q.trim());
  if (params.pageToken) qs.set("pageToken", params.pageToken);
  return requestJson<GmailListPayload>(`/api/v1/google/gmail/messages?${qs.toString()}`, {
    signal,
  });
}

export function getGmailDetailClient(id: string, signal?: AbortSignal) {
  return requestJson<DecodedGmailMessage>(`/api/v1/google/gmail/messages/${encodeURIComponent(id)}`, {
    signal,
  });
}

export function mutateGmailClient(payload: {
  ids: string[];
  action: "markRead" | "markUnread" | "star" | "unstar" | "archive" | "trash" | "untrash";
}) {
  return requestJson<{ updated: number }>("/api/v1/google/gmail/messages", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function sendGmailClient(payload: {
  to: string;
  cc?: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyTo?: string;
}) {
  return requestJson<{ id: string; threadId: string }>("/api/v1/google/gmail/messages", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface CalendarWorkspacePayload {
  google: {
    connected: boolean;
    googleEmail: string | null;
    scopes: string[];
    status: "connected" | "needs_reconnect" | "disconnected";
  };
  missingScope: boolean;
  calendars: GoogleCalendarMeta[];
  events: CalendarEventItem[];
}

export function listCalendarClient(
  params: { timeMin: string; timeMax: string; timeZone: string },
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams(params);
  return requestJson<CalendarWorkspacePayload>(
    `/api/v1/google/calendar/events?${qs.toString()}`,
    { signal },
  );
}

export function createCalendarEventClient(input: CreateOrUpdateEventInput, timeZone: string) {
  return requestJson<CalendarEventItem>(
    `/api/v1/google/calendar/events?timeZone=${encodeURIComponent(timeZone)}`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export function updateCalendarEventClient(
  id: string,
  input: CreateOrUpdateEventInput,
  timeZone: string,
) {
  return requestJson<CalendarEventItem>(
    `/api/v1/google/calendar/events/${encodeURIComponent(id)}?timeZone=${encodeURIComponent(timeZone)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
}

export function deleteCalendarEventClient(id: string, calendarId = "primary") {
  return requestJson<{ deleted: boolean }>(
    `/api/v1/google/calendar/events/${encodeURIComponent(id)}?calendarId=${encodeURIComponent(calendarId)}`,
    { method: "DELETE" },
  );
}
