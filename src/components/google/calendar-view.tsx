"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Link2,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { ModuleAmbientBar } from "@/components/foundation/module-ambient-bar";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import {
  createCalendarEventClient,
  deleteCalendarEventClient,
  listCalendarClient,
  updateCalendarEventClient,
} from "@/client/google-workspace";
import {
  computeMonthGridDates,
  computeWeekDates,
  layoutDayEvents,
  type CalendarEventItem,
} from "@/shared/google/calendar";
import { localDate } from "@/shared/daily-tracker/model";
import "@/styles/modules/calendar.css";

type CalendarViewMode = "day" | "week" | "month" | "schedule";

const COLOR_OPTIONS: { id: string; hex: string }[] = [
  { id: "9", hex: "#3f51b5" },
  { id: "7", hex: "#039be5" },
  { id: "2", hex: "#33b679" },
  { id: "5", hex: "#f6bf26" },
  { id: "6", hex: "#f4511e" },
  { id: "3", hex: "#8e24aa" },
  { id: "11", hex: "#d50000" },
];

function shiftDateIso(dateIso: string, deltaDays: number): string {
  const d = new Date(`${dateIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

function formatHourRange(startMin: number, endMin: number): string {
  const fmt = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return `${fmt(startMin)}–${fmt(endMin)}`;
}

export function CalendarView({ timezone }: { timezone: string }) {
  const queryClient = useQueryClient();
  const todayIso = localDate(new Date(), timezone);
  const [anchorDate, setAnchorDate] = useState(todayIso);
  const [viewMode, setViewMode] = useState<CalendarViewMode>("week");
  const [hiddenCalIds, setHiddenCalIds] = useState<Set<string>>(new Set());
  const [searchText, setSearchText] = useState("");
  const [actionError, setActionError] = useState("");
  const [allDayDate, setAllDayDate] = useState<string | null>(null);

  // Event modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [evCalendarId, setEvCalendarId] = useState("primary");
  const [evTitle, setEvTitle] = useState("");
  const [evDate, setEvDate] = useState(todayIso);
  const [evStart, setEvStart] = useState("09:00");
  const [evEnd, setEvEnd] = useState("10:00");
  const [evAllDay, setEvAllDay] = useState(false);
  const [evLocation, setEvLocation] = useState("");
  const [evGuests, setEvGuests] = useState("");
  const [evDescription, setEvDescription] = useState("");
  const [evMeet, setEvMeet] = useState(false);
  const [evColorId, setEvColorId] = useState("9");
  const [evRecurrence, setEvRecurrence] = useState("");
  const [evHangoutUrl, setEvHangoutUrl] = useState<string | undefined>(undefined);
  const [dragBlock, setDragBlock] = useState<{
    dateIso: string;
    anchorMin: number;
    currentMin: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const visibleRange = useMemo(() => {
    const start = shiftDateIso(`${anchorDate.slice(0, 7)}-01`, -7);
    const end = shiftDateIso(anchorDate, 45);
    return {
      timeMin: `${start}T00:00:00Z`,
      timeMax: `${end}T23:59:59Z`,
    };
  }, [anchorDate]);

  const calQuery = useQuery({
    queryKey: ["google-calendar", visibleRange.timeMin, visibleRange.timeMax, timezone],
    queryFn: ({ signal }) =>
      listCalendarClient(
        { timeMin: visibleRange.timeMin, timeMax: visibleRange.timeMax, timeZone: timezone },
        signal,
      ),
    staleTime: 30_000,
  });

  const data = calQuery.data;
  const calendars = useMemo(() => data?.calendars ?? [], [data?.calendars]);
  const events = useMemo(() => {
    const raw = data?.events ?? [];
    const q = searchText.trim().toLowerCase();
    return raw.filter((ev) => {
      if (hiddenCalIds.has(ev.calendarId)) return false;
      if (
        q &&
        !ev.title.toLowerCase().includes(q) &&
        !(ev.location || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data?.events, hiddenCalIds, searchText]);

  const weekDates = useMemo(() => computeWeekDates(anchorDate), [anchorDate]);
  const monthDates = useMemo(() => computeMonthGridDates(anchorDate), [anchorDate]);
  const displayCols = viewMode === "day" ? [anchorDate] : weekDates;

  const monthHeading = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${anchorDate}T12:00:00Z`));

  const todaySummary = useMemo(() => {
    const todays = events.filter((ev) => ev.dateKey === todayIso);
    const totalMins = todays.reduce(
      (sum, ev) => sum + Math.max(0, ev.endMinutes - ev.startMinutes),
      0,
    );
    const hours = Math.round((totalMins / 60) * 10) / 10;
    const nextUp = todays.find((ev) => !ev.isAllDay) ?? todays[0] ?? null;
    return { count: todays.length, hours, nextUp };
  }, [events, todayIso]);

  function formatMins(mins: number) {
    const clamped = Math.max(0, Math.min(23 * 60 + 45, mins));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  function openCreateModal(
    dateIso: string,
    startHour = 9,
    endMinutesOverride?: number,
    startMinutesOverride?: number,
  ) {
    const startMins = startMinutesOverride ?? startHour * 60;
    const endMins = endMinutesOverride ?? Math.min(23 * 60 + 45, startMins + 60);
    setEditingId(null);
    setEvCalendarId(calendars.find((c) => c.primary)?.id ?? "primary");
    setEvTitle("");
    setEvDate(dateIso);
    setEvStart(formatMins(startMins));
    setEvEnd(formatMins(endMins));
    setEvAllDay(false);
    setEvLocation("");
    setEvGuests("");
    setEvDescription("");
    setEvMeet(false);
    setEvColorId("9");
    setEvRecurrence("");
    setEvHangoutUrl(undefined);
    setModalOpen(true);
  }

  function snapQuarterHour(clientY: number, colEl: HTMLElement) {
    const rect = colEl.getBoundingClientRect();
    const relY = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const rawMins = (relY / 48) * 60;
    return Math.max(0, Math.min(23 * 60 + 45, Math.floor(rawMins / 15) * 15));
  }

  function openEditModal(ev: CalendarEventItem) {
    setEditingId(ev.id);
    setEvCalendarId(ev.calendarId);
    setEvTitle(ev.title);
    setEvDate(ev.dateKey);
    const fmt = (m: number) =>
      `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    setEvStart(fmt(ev.startMinutes));
    setEvEnd(fmt(ev.endMinutes));
    setEvAllDay(ev.isAllDay);
    setEvLocation(ev.location ?? "");
    setEvGuests(ev.attendees.map((a) => a.email).join(", "));
    setEvDescription(ev.description ?? "");
    setEvMeet(false);
    setEvRecurrence("");
    setEvHangoutUrl(ev.hangoutLink);
    setModalOpen(true);
  }

  async function handleSaveEvent(e: FormEvent) {
    e.preventDefault();
    if (saving || !evTitle.trim()) return;
    setSaving(true);
    setActionError("");
    const payload = {
      calendarId: evCalendarId,
      title: evTitle,
      date: evDate,
      startTime: evStart,
      endTime: evEnd,
      isAllDay: evAllDay,
      location: evLocation,
      description: evDescription,
      attendeesCsv: evGuests,
      addMeet: evMeet,
      colorId: evColorId,
      recurrenceRule: evRecurrence || undefined,
    };

    try {
      if (editingId) {
        await updateCalendarEventClient(editingId, payload, timezone);
      } else {
        await createCalendarEventClient(payload, timezone);
      }
      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["google-calendar"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save calendar event.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEvent() {
    if (!editingId || saving) return;
    setSaving(true);
    setActionError("");
    try {
      await deleteCalendarEventClient(editingId, evCalendarId);
      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["google-calendar"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete calendar event.");
    } finally {
      setSaving(false);
    }
  }

  function stepRange(dir: -1 | 1) {
    if (viewMode === "day") setAnchorDate((d) => shiftDateIso(d, dir));
    else if (viewMode === "week") setAnchorDate((d) => shiftDateIso(d, dir * 7));
    else setAnchorDate((d) => shiftDateIso(d, dir * 30));
  }

  return (
    <div className="calendar-workspace">
      <div className="gws-top-header">
        <div>
          <PageHeading
            eyebrow="Google Workspace"
            title="Calendar"
            description="Live two-way Google Calendar grid."
          />
        </div>
        <div className="gws-top-right">
          <div className="gws-hub-switch" role="navigation" aria-label="Google Workspace modules">
            <Link href="/email">Email</Link>
            <Link href="/calendar" className="is-active">
              Calendar
            </Link>
          </div>
          <ModuleAmbientBar caption="Live two-way Google Calendar sync." timezone={timezone} />
        </div>
      </div>

      <div className="calendar-hero-actions">
        <div className="calendar-nav-group">
          <Button variant="secondary" onClick={() => setAnchorDate(todayIso)}>
            Today
          </Button>
          <IconButton label="Previous range" onClick={() => stepRange(-1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <IconButton label="Next range" onClick={() => stepRange(1)}>
            <ChevronRight size={16} />
          </IconButton>
          <span className="calendar-month-title">{monthHeading}</span>
        </div>

        <div className="calendar-nav-group">
          <Input
            type="search"
            placeholder="Filter events…"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 160, maxWidth: "100%" }}
          />
          <div className="calendar-view-tabs" role="tablist" aria-label="Calendar view">
            {(["day", "week", "month", "schedule"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                className={viewMode === mode ? "is-active" : ""}
                onClick={() => setViewMode(mode)}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>

          {data?.missingScope ? (
            <Button
              onClick={() => {
                window.location.assign(
                  "/api/v1/google/connect?features=sheets,calendar,gmail&returnTo=/calendar",
                );
              }}
            >
              <Link2 size={16} aria-hidden="true" />
              Authorize Calendar
            </Button>
          ) : (
            <>
              <IconButton label="Refresh calendar" onClick={() => void calQuery.refetch()}>
                <RefreshCw size={15} />
              </IconButton>
              <Button onClick={() => openCreateModal(anchorDate, 9)}>
                <Plus size={16} aria-hidden="true" />
                Create
              </Button>
            </>
          )}
        </div>
      </div>

      {actionError && (
        <div role="alert" className="notice">
          {actionError}
        </div>
      )}

      {data?.missingScope ? (
        <Panel tone="neutral">
          <h2>Connect Google Calendar permissions</h2>
          <p className="field-hint">
            Enable <strong>Google Calendar API</strong> in Google Cloud Console, then click{" "}
            <strong>Authorize Calendar</strong> above to view and write events directly.
          </p>
        </Panel>
      ) : (
        <div className="calendar-shell">
          <aside className="calendar-sidebar">
            <Panel tone="neutral" className="mini-cal">
              <div className="mini-cal-head">
                <span>{monthHeading}</span>
                <div>
                  <IconButton
                    label="Previous month"
                    onClick={() => setAnchorDate((d) => shiftDateIso(d, -30))}
                  >
                    <ChevronLeft size={14} />
                  </IconButton>
                  <IconButton
                    label="Next month"
                    onClick={() => setAnchorDate((d) => shiftDateIso(d, 30))}
                  >
                    <ChevronRight size={14} />
                  </IconButton>
                </div>
              </div>
              <div className="mini-cal-grid">
                {["S", "M", "T", "W", "T", "F", "S"].map((dow, i) => (
                  <span key={`${dow}-${i}`} className="mini-cal-dow">
                    {dow}
                  </span>
                ))}
                {monthDates.map((iso) => {
                  const outside = iso.slice(0, 7) !== anchorDate.slice(0, 7);
                  const isToday = iso === todayIso;
                  const isSelected = iso === anchorDate;
                  return (
                    <button
                      key={iso}
                      type="button"
                      className={`mini-cal-day ${outside ? "is-outside" : ""} ${
                        isToday ? "is-today" : ""
                      } ${isSelected ? "is-selected" : ""}`}
                      onClick={() => setAnchorDate(iso)}
                    >
                      {Number(iso.slice(8, 10))}
                    </button>
                  );
                })}
              </div>
            </Panel>

            <Panel tone="neutral" title="My calendars">
              <div className="my-cals-list">
                {calendars.length === 0 ? (
                  <small className="field-hint">Loading calendars…</small>
                ) : (
                  calendars.map((cal) => {
                    const checked = !hiddenCalIds.has(cal.id);
                    return (
                      <label key={cal.id} className="my-cal-row">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setHiddenCalIds((curr) => {
                              const next = new Set(curr);
                              if (e.target.checked) next.delete(cal.id);
                              else next.add(cal.id);
                              return next;
                            });
                          }}
                        />
                        <span className="my-cal-dot" style={{ background: cal.backgroundColor }} />
                        <span>{cal.summary}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </Panel>

            <Panel tone="neutral" className="cal-focus-summary">
              <div className="cal-focus-head">
                <strong>Today&apos;s Focus</strong>
                <span className="cal-focus-pill">{todayIso.slice(5)}</span>
              </div>
              <div className="cal-focus-stat">
                <span>Scheduled today</span>
                <strong className="cal-num">
                  {todaySummary.hours} hrs ({todaySummary.count} blocks)
                </strong>
              </div>
              <div className="cal-focus-next">
                <small>
                  {todaySummary.nextUp
                    ? `Next · ${formatHourRange(todaySummary.nextUp.startMinutes, todaySummary.nextUp.endMinutes)}`
                    : "Schedule clear"}
                </small>
                <strong>{todaySummary.nextUp?.title || "No upcoming blocks today"}</strong>
              </div>
            </Panel>
          </aside>

          <Panel tone="neutral" className="calendar-stage">
            {(viewMode === "week" || viewMode === "day") && (
              <div className="timegrid-scroll">
                <div
                  className="timegrid-header"
                  style={{ ["--cols" as string]: displayCols.length }}
                >
                  <div className="timegrid-gutter-label">
                    {timezone.split("/").pop()?.replaceAll("_", " ")}
                  </div>
                  {displayCols.map((dateIso) => {
                    const dt = new Date(`${dateIso}T12:00:00Z`);
                    const allDayCount = events.filter(
                      (event) => event.isAllDay && event.dateKey === dateIso,
                    ).length;
                    const dow = new Intl.DateTimeFormat("en-US", {
                      weekday: "short",
                      timeZone: "UTC",
                    }).format(dt);
                    return (
                      <div
                        key={dateIso}
                        className={`timegrid-day-head ${dateIso === todayIso ? "is-today" : ""}`}
                      >
                        <small>{dow}</small>
                        <span className="timegrid-day-num">{Number(dateIso.slice(8, 10))}</span>
                        {allDayCount > 0 && (
                          <button
                            type="button"
                            className="timegrid-day-event-count"
                            aria-label={allDayCount + " all-day events on " + dateIso}
                            onClick={() => setAllDayDate(dateIso)}
                          >
                            {allDayCount}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="timegrid-content">
                  <div
                    className="timegrid-body"
                    style={{ ["--cols" as string]: displayCols.length }}
                  >
                    <div className="timegrid-hours">
                      {Array.from({ length: 24 }, (_, hr) => (
                        <div key={hr} className="timegrid-hour-label">
                          {hr === 0 ? "" : `${String(hr).padStart(2, "0")}:00`}
                        </div>
                      ))}
                    </div>

                    {displayCols.map((dateIso) => {
                      const dayEvents = layoutDayEvents(
                        events.filter((e) => !e.isAllDay && e.dateKey === dateIso),
                      );
                      const isDraggingThisDay = dragBlock?.dateIso === dateIso;
                      const previewStart = isDraggingThisDay
                        ? Math.min(dragBlock.anchorMin, dragBlock.currentMin)
                        : 0;
                      const previewEnd = isDraggingThisDay
                        ? Math.max(dragBlock.anchorMin, dragBlock.currentMin) + 15
                        : 0;

                      return (
                        <div
                          key={dateIso}
                          className="timegrid-day-col"
                          onPointerDown={(e) => {
                            if (e.button !== 0) return;
                            if ((e.target as HTMLElement).closest(".timegrid-event")) return;
                            e.currentTarget.setPointerCapture(e.pointerId);
                            const mins = snapQuarterHour(e.clientY, e.currentTarget);
                            setDragBlock({ dateIso, anchorMin: mins, currentMin: mins });
                          }}
                          onPointerMove={(e) => {
                            if (!dragBlock || dragBlock.dateIso !== dateIso) return;
                            const mins = snapQuarterHour(e.clientY, e.currentTarget);
                            if (mins !== dragBlock.currentMin) {
                              setDragBlock({ ...dragBlock, currentMin: mins });
                            }
                          }}
                          onPointerUp={(e) => {
                            if (!dragBlock || dragBlock.dateIso !== dateIso) return;
                            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                              e.currentTarget.releasePointerCapture(e.pointerId);
                            }
                            const start = Math.min(dragBlock.anchorMin, dragBlock.currentMin);
                            const rawEnd = Math.max(dragBlock.anchorMin, dragBlock.currentMin) + 15;
                            const end =
                              rawEnd - start <= 15 ? Math.min(23 * 60 + 45, start + 60) : rawEnd;
                            setDragBlock(null);
                            openCreateModal(dateIso, Math.floor(start / 60), end, start);
                          }}
                          onPointerCancel={() => setDragBlock(null)}
                        >
                          {Array.from({ length: 24 }, (_, hr) => (
                            <div
                              key={hr}
                              className="timegrid-slot"
                              title={`Drag or click to block time on ${dateIso} at ${String(hr).padStart(2, "0")}:00`}
                            />
                          ))}

                          {isDraggingThisDay && (
                            <div
                              className="timegrid-drag-preview"
                              style={{
                                top: (previewStart / 60) * 48,
                                height: Math.max(12, ((previewEnd - previewStart) / 60) * 48),
                              }}
                            >
                              <span>
                                {formatMins(previewStart)} – {formatMins(previewEnd)}
                              </span>
                            </div>
                          )}

                          {dayEvents.map((ev) => {
                            const topPx = (ev.startMinutes / 60) * 48;
                            const heightPx = Math.max(
                              22,
                              ((ev.endMinutes - ev.startMinutes) / 60) * 48,
                            );
                            const widthPct = 100 / ev.totalCols;
                            const leftPct = ev.colIndex * widthPct;
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                className="timegrid-event"
                                style={{
                                  top: topPx,
                                  height: heightPx,
                                  left: `calc(${leftPct}% + 2px)`,
                                  width: `calc(${widthPct}% - 4px)`,
                                  background: ev.color,
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditModal(ev);
                                }}
                              >
                                <strong>{ev.title}</strong>
                                <small>{formatHourRange(ev.startMinutes, ev.endMinutes)}</small>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {viewMode === "month" && (
              <div className="monthgrid">
                {monthDates.map((iso) => {
                  const dayEvents = events.filter((e) => e.dateKey === iso);
                  return (
                    <div
                      key={iso}
                      className={`monthgrid-cell ${iso === todayIso ? "is-today" : ""}`}
                      onClick={() => openCreateModal(iso, 9)}
                    >
                      <span className="monthgrid-cell-num">{Number(iso.slice(8, 10))}</span>
                      {dayEvents.slice(0, 3).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          className="allday-pill"
                          style={{ background: ev.color }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(ev);
                          }}
                        >
                          {ev.title}
                        </button>
                      ))}
                      {dayEvents.length > 3 && (
                        <small className="field-hint">+{dayEvents.length - 3} more</small>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {viewMode === "schedule" && (
              <div style={{ padding: 18, display: "grid", gap: 10 }}>
                {events.length === 0 ? (
                  <p className="field-hint">No events scheduled in this range.</p>
                ) : (
                  events.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      className="cal-schedule-row"
                      onClick={() => openEditModal(ev)}
                    >
                      <div className="cal-schedule-title">
                        <span>{ev.title}</span>
                        <small>
                          {ev.dateKey} ·{" "}
                          {ev.isAllDay
                            ? "All day"
                            : formatHourRange(ev.startMinutes, ev.endMinutes)}
                          {ev.location ? ` · ${ev.location}` : ""}
                        </small>
                      </div>
                      <span className="my-cal-dot" style={{ background: ev.color }} />
                    </button>
                  ))
                )}
              </div>
            )}
          </Panel>
        </div>
      )}

      {allDayDate && (
        <Dialog open title={`All-day events ? ${allDayDate}`} onClose={() => setAllDayDate(null)}>
          <div className="cal-all-day-list">
            {events
              .filter((event) => event.isAllDay && event.dateKey === allDayDate)
              .map((event) => (
                <Button
                  key={event.id}
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setAllDayDate(null);
                    openEditModal(event);
                  }}
                >
                  {event.title}
                </Button>
              ))}
          </div>
        </Dialog>
      )}

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit event" : "Add event"}
      >
        <form onSubmit={(e) => void handleSaveEvent(e)} className="cal-event-form">
          <Field label="Title" htmlFor="cal-ev-title">
            <Input
              id="cal-ev-title"
              placeholder="Add title"
              required
              autoFocus
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
            />
          </Field>

          <div className="cal-time-row">
            <Field label="Date (YYYY-MM-DD)" htmlFor="cal-ev-date">
              <Input
                id="cal-ev-date"
                type="text"
                inputMode="numeric"
                pattern="\d{4}-\d{2}-\d{2}"
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
              />
            </Field>
            {!evAllDay && (
              <>
                <Field label="Start (HH:MM)" htmlFor="cal-ev-start">
                  <Input
                    id="cal-ev-start"
                    type="text"
                    inputMode="numeric"
                    pattern="\d{2}:\d{2}"
                    value={evStart}
                    onChange={(e) => setEvStart(e.target.value)}
                  />
                </Field>
                <Field label="End (HH:MM)" htmlFor="cal-ev-end">
                  <Input
                    id="cal-ev-end"
                    type="text"
                    inputMode="numeric"
                    pattern="\d{2}:\d{2}"
                    value={evEnd}
                    onChange={(e) => setEvEnd(e.target.value)}
                  />
                </Field>
              </>
            )}
          </div>

          <Switch
            label="All day"
            checked={evAllDay}
            onChange={(e) => setEvAllDay(e.target.checked)}
          />

          <Field label="Repeat" htmlFor="cal-ev-repeat">
            <Select
              id="cal-ev-repeat"
              value={evRecurrence}
              onValueChange={setEvRecurrence}
              options={[
                { value: "", label: "Does not repeat" },
                { value: "RRULE:FREQ=DAILY", label: "Daily" },
                { value: "RRULE:FREQ=WEEKLY", label: "Weekly" },
                { value: "RRULE:FREQ=MONTHLY", label: "Monthly" },
                { value: "RRULE:FREQ=YEARLY", label: "Annually" },
                {
                  value: "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
                  label: "Every weekday (Mon–Fri)",
                },
              ]}
            />
          </Field>

          {!editingId && (
            <Switch
              label="Add Google Meet video conferencing"
              checked={evMeet}
              onChange={(e) => setEvMeet(e.target.checked)}
            />
          )}

          {evHangoutUrl && (
            <p className="field-hint">
              <Video size={14} aria-hidden="true" />{" "}
              <a href={evHangoutUrl} target="_blank" rel="noreferrer">
                Join Google Meet
              </a>
            </p>
          )}

          <Field label="Guests (comma-separated emails)" htmlFor="cal-ev-guests">
            <Input
              id="cal-ev-guests"
              placeholder="alex@example.com, team@example.com"
              value={evGuests}
              onChange={(e) => setEvGuests(e.target.value)}
            />
          </Field>

          <Field label="Location" htmlFor="cal-ev-loc">
            <Input
              id="cal-ev-loc"
              placeholder="Room, café, or link"
              value={evLocation}
              onChange={(e) => setEvLocation(e.target.value)}
            />
          </Field>

          {calendars.length > 0 && (
            <Field label="Calendar" htmlFor="cal-ev-calendar">
              <Select
                id="cal-ev-calendar"
                value={evCalendarId}
                options={calendars.map((c) => ({ value: c.id, label: c.summary }))}
                onValueChange={setEvCalendarId}
              />
            </Field>
          )}

          <div className="field">
            <label>Color tag</label>
            <div className="cal-color-row">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Color ${c.id}`}
                  className={`cal-color-chip ${evColorId === c.id ? "is-selected" : ""}`}
                  style={{ background: c.hex }}
                  onClick={() => setEvColorId(c.id)}
                />
              ))}
            </div>
          </div>

          <Field label="Description" htmlFor="cal-ev-desc">
            <textarea
              id="cal-ev-desc"
              className="field-input"
              rows={3}
              value={evDescription}
              onChange={(e) => setEvDescription(e.target.value)}
              placeholder="Agenda, notes, or meeting details…"
            />
          </Field>

          {editingId && (
            <p className="field-hint">
              <Users size={13} aria-hidden="true" /> <MapPin size={13} aria-hidden="true" /> Edits
              sync directly to your Google Calendar.
            </p>
          )}

          <div className="dialog-actions">
            {editingId && (
              <Button variant="ghost" onClick={() => void handleDeleteEvent()} disabled={saving}>
                <Trash2 size={15} aria-hidden="true" />
                Delete
              </Button>
            )}
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
