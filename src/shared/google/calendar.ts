export interface GoogleCalendarMeta {
  id: string;
  summary: string;
  backgroundColor: string;
  primary: boolean;
  accessRole: string;
}

export interface CalendarEventItem {
  id: string;
  calendarId: string;
  title: string;
  description?: string;
  location?: string;
  hangoutLink?: string;
  htmlLink?: string;
  startIso: string;
  endIso: string;
  dateKey: string; // YYYY-MM-DD in user timezone
  startMinutes: number;
  endMinutes: number;
  isAllDay: boolean;
  color: string;
  attendees: { email: string; displayName?: string; responseStatus?: string }[];
}

export interface LaidOutCalendarEvent extends CalendarEventItem {
  colIndex: number;
  totalCols: number;
}

export interface CreateOrUpdateEventInput {
  calendarId?: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  isAllDay: boolean;
  location?: string;
  description?: string;
  attendeesCsv?: string;
  addMeet?: boolean;
  colorId?: string;
  recurrenceRule?: string;
}

function addDaysUtc(dateIso: string, delta: number): string {
  const d = new Date(`${dateIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function computeWeekDates(anchorDateIso: string): string[] {
  const d = new Date(`${anchorDateIso}T12:00:00Z`);
  const dow = d.getUTCDay(); // 0 = Sunday
  const sunday = addDaysUtc(anchorDateIso, -dow);
  return Array.from({ length: 7 }, (_, i) => addDaysUtc(sunday, i));
}

export function computeMonthGridDates(anchorDateIso: string): string[] {
  const firstOfMonth = `${anchorDateIso.slice(0, 7)}-01`;
  const d = new Date(`${firstOfMonth}T12:00:00Z`);
  const startDow = d.getUTCDay();
  const gridStart = addDaysUtc(firstOfMonth, -startDow);
  return Array.from({ length: 42 }, (_, i) => addDaysUtc(gridStart, i));
}

export function layoutDayEvents(events: CalendarEventItem[]): LaidOutCalendarEvent[] {
  const timed = events
    .filter((e) => !e.isAllDay)
    .sort((a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes);

  if (!timed.length) return [];

  // Connected overlap clusters sweep-line algorithm
  const clusters: CalendarEventItem[][] = [];
  let currentCluster: CalendarEventItem[] = [];
  let clusterEnd = -1;

  for (const ev of timed) {
    if (currentCluster.length === 0 || ev.startMinutes < clusterEnd) {
      currentCluster.push(ev);
      clusterEnd = Math.max(clusterEnd, ev.endMinutes);
    } else {
      clusters.push(currentCluster);
      currentCluster = [ev];
      clusterEnd = ev.endMinutes;
    }
  }
  if (currentCluster.length) clusters.push(currentCluster);

  const result: LaidOutCalendarEvent[] = [];

  for (const cluster of clusters) {
    const colEnds: number[] = [];
    const assigned: { ev: CalendarEventItem; col: number }[] = [];

    for (const ev of cluster) {
      let placedCol = -1;
      for (let c = 0; c < colEnds.length; c += 1) {
        if (colEnds[c]! <= ev.startMinutes) {
          placedCol = c;
          colEnds[c] = ev.endMinutes;
          break;
        }
      }
      if (placedCol === -1) {
        placedCol = colEnds.length;
        colEnds.push(ev.endMinutes);
      }
      assigned.push({ ev, col: placedCol });
    }

    const totalCols = Math.max(1, colEnds.length);
    for (const item of assigned) {
      result.push({
        ...item.ev,
        colIndex: item.col,
        totalCols,
      });
    }
  }

  return result;
}

const EVENT_COLORS: Record<string, string> = {
  "1": "#7986cb",
  "2": "#33b679",
  "3": "#8e24aa",
  "4": "#e67c73",
  "5": "#f6bf26",
  "6": "#f4511e",
  "7": "#039be5",
  "8": "#616161",
  "9": "#3f51b5",
  "10": "#0b8043",
  "11": "#d50000",
};

function toLocalDateAndMinutes(iso: string, timeZone: string): { dateKey: string; minutes: number } {
  const dt = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(dt);

  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hr = Number(get("hour")) % 24;
  const min = Number(get("minute"));
  return {
    dateKey: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: hr * 60 + min,
  };
}

export function parseGoogleCalendarEvent(
  raw: Record<string, unknown>,
  calendarId: string,
  fallbackColor: string,
  timeZone: string,
): CalendarEventItem {
  const startObj = (raw.start as { dateTime?: string; date?: string } | undefined) ?? {};
  const endObj = (raw.end as { dateTime?: string; date?: string } | undefined) ?? {};
  const isAllDay = Boolean(startObj.date && !startObj.dateTime);

  let dateKey = startObj.date ?? "";
  let startMinutes = 0;
  let endMinutes = 60;

  if (!isAllDay && startObj.dateTime) {
    const startParsed = toLocalDateAndMinutes(startObj.dateTime, timeZone);
    dateKey = startParsed.dateKey;
    startMinutes = startParsed.minutes;
    if (endObj.dateTime) {
      const endParsed = toLocalDateAndMinutes(endObj.dateTime, timeZone);
      endMinutes =
        endParsed.dateKey === dateKey
          ? Math.max(startMinutes + 15, endParsed.minutes)
          : 24 * 60;
    } else {
      endMinutes = Math.min(24 * 60, startMinutes + 60);
    }
  }

  const colorId = typeof raw.colorId === "string" ? raw.colorId : "";
  const color = EVENT_COLORS[colorId] ?? fallbackColor;

  const attendeesRaw = Array.isArray(raw.attendees) ? raw.attendees : [];
  const attendees = attendeesRaw
    .map((a) => a as { email?: string; displayName?: string; responseStatus?: string })
    .filter((a): a is { email: string; displayName?: string; responseStatus?: string } =>
      Boolean(a.email),
    );

  return {
    id: String(raw.id ?? ""),
    calendarId,
    title: String(raw.summary ?? "(No title)"),
    description: typeof raw.description === "string" ? raw.description : undefined,
    location: typeof raw.location === "string" ? raw.location : undefined,
    hangoutLink: typeof raw.hangoutLink === "string" ? raw.hangoutLink : undefined,
    htmlLink: typeof raw.htmlLink === "string" ? raw.htmlLink : undefined,
    startIso: startObj.dateTime ?? startObj.date ?? "",
    endIso: endObj.dateTime ?? endObj.date ?? "",
    dateKey,
    startMinutes,
    endMinutes,
    isAllDay,
    color,
    attendees,
  };
}

export function buildGoogleEventPayload(
  input: CreateOrUpdateEventInput,
  timeZone: string,
) {
  const attendees = (input.attendeesCsv || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.includes("@"))
    .map((email) => ({ email }));

  const start = input.isAllDay
    ? { date: input.date }
    : {
        dateTime: `${input.date}T${input.startTime.slice(0, 5)}:00`,
        timeZone,
      };

  const endDate = input.isAllDay ? addDaysUtc(input.date, 1) : input.date;
  const end = input.isAllDay
    ? { date: endDate }
    : {
        dateTime: `${endDate}T${input.endTime.slice(0, 5)}:00`,
        timeZone,
      };

  return {
    summary: input.title.trim(),
    ...(input.location?.trim() ? { location: input.location.trim() } : {}),
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    start,
    end,
    ...(attendees.length ? { attendees } : {}),
    ...(input.colorId ? { colorId: input.colorId } : {}),
    ...(input.recurrenceRule ? { recurrence: [input.recurrenceRule] } : {}),
    ...(input.addMeet
      ? {
          conferenceData: {
            createRequest: {
              requestId: `fyura-${Date.now()}`,
              conferenceSolutionKey: { type: "hangoutsMeet" },
            },
          },
        }
      : {}),
  };
}
