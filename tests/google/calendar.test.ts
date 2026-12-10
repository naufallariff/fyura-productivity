import { describe, expect, it } from "vitest";
import {
  buildGoogleEventPayload,
  computeWeekDates,
  layoutDayEvents,
  type CalendarEventItem,
} from "@/shared/google/calendar";

describe("google calendar time grid layout & event builder", () => {
  it("computes 7-day Sunday-to-Saturday week range for any anchor date", () => {
    // 2026-12-10 is Thursday -> Sunday is 2026-12-06, Saturday is 2026-12-12
    const week = computeWeekDates("2026-12-10");
    expect(week).toHaveLength(7);
    expect(week[0]).toBe("2026-12-06");
    expect(week[4]).toBe("2026-12-10");
    expect(week[6]).toBe("2026-12-12");
  });

  it("assigns side-by-side columns cleanly when timed events overlap", () => {
    const events: CalendarEventItem[] = [
      {
        id: "1",
        calendarId: "primary",
        title: "Standup",
        startIso: "2026-12-10T09:00:00+07:00",
        endIso: "2026-12-10T10:00:00+07:00",
        dateKey: "2026-12-10",
        startMinutes: 9 * 60,
        endMinutes: 10 * 60,
        isAllDay: false,
        color: "#6366f1",
        attendees: [],
      },
      {
        id: "2",
        calendarId: "primary",
        title: "Deep Work",
        startIso: "2026-12-10T09:30:00+07:00",
        endIso: "2026-12-10T11:00:00+07:00",
        dateKey: "2026-12-10",
        startMinutes: 9 * 60 + 30,
        endMinutes: 11 * 60,
        isAllDay: false,
        color: "#06d6c6",
        attendees: [],
      },
      {
        id: "3",
        calendarId: "primary",
        title: "Lunch",
        startIso: "2026-12-10T12:00:00+07:00",
        endIso: "2026-12-10T13:00:00+07:00",
        dateKey: "2026-12-10",
        startMinutes: 12 * 60,
        endMinutes: 13 * 60,
        isAllDay: false,
        color: "#b7f34d",
        attendees: [],
      },
    ];

    const laidOut = layoutDayEvents(events);
    expect(laidOut).toHaveLength(3);
    expect(laidOut[0]?.totalCols).toBe(2);
    expect(laidOut[1]?.totalCols).toBe(2);
    expect(laidOut[0]?.colIndex).not.toBe(laidOut[1]?.colIndex);
    expect(laidOut[2]?.totalCols).toBe(1);
    expect(laidOut[2]?.colIndex).toBe(0);
  });

  it("builds valid Google Calendar API event payloads with optional guests & Meet link", () => {
    const payload = buildGoogleEventPayload(
      {
        title: "Product Review",
        date: "2026-12-10",
        startTime: "14:00",
        endTime: "15:30",
        isAllDay: false,
        location: "Studio A",
        description: "Review milestones",
        attendeesCsv: "alice@example.com, bob@example.com",
        addMeet: true,
        colorId: "9",
      },
      "Asia/Jakarta",
    );

    expect(payload.summary).toBe("Product Review");
    expect(payload.start.timeZone).toBe("Asia/Jakarta");
    expect(payload.start.dateTime).toContain("2026-12-10T14:00:00");
    expect(payload.attendees).toHaveLength(2);
    expect(payload.conferenceData?.createRequest?.conferenceSolutionKey.type).toBe("hangoutsMeet");
  });
});
