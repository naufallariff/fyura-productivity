"use client";
import { useEffect, useRef, useState, type PointerEvent, type CSSProperties } from "react";
import {
  dayRange,
  dragRange,
  localClock,
  layoutBlocks,
  type TimeBlock,
  type ActivityCategory,
} from "@/shared/daily-tracker/model";

export interface CalendarSelection {
  startedAt: string;
  endedAt: string;
  block?: TimeBlock;
}
interface Gesture {
  pointer: number;
  anchor: number;
  current: number;
  x: number;
  y: number;
  originY: number;
  block?: TimeBlock;
  mode: "create" | "move" | "resize";
  moved: boolean;
}
const PIXELS_PER_MINUTE = 1.2;

export function TimeCalendar({
  date,
  timezone,
  blocks,
  categories,
  disabled,
  onSelect,
}: {
  date: string;
  timezone: string;
  blocks: TimeBlock[];
  categories: ActivityCategory[];
  disabled: boolean;
  onSelect: (selection: CalendarSelection) => void;
}) {
  const range = dayRange(date, timezone);
  const start = Date.parse(range.from);
  const minutes = (Date.parse(range.until) - start) / 60000;
  const scroll = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const frame = useRef(0);
  const previewNode = useRef<HTMLDivElement>(null);
  const previewRange = useRef("");
  const touchTap = useRef<{ pointer: number; x: number; y: number; minute: number } | null>(null);
  const [selectionLabel, setSelectionLabel] = useState("");
  const [dragging, setDragging] = useState(false);
  const layout = layoutBlocks(
    blocks.map((block) => ({
      id: block.id,
      start: Math.max(0, (Date.parse(block.startedAt) - start) / 60000),
      end: Math.min(minutes, (Date.parse(block.endedAt) - start) / 60000),
    })),
  );
  const blockMap = new Map(blocks.map((block) => [block.id, block]));
  const instant = (minute: number) => new Date(start + minute * 60000).toISOString();
  const snap = (minute: number) =>
    Math.max(0, Math.min(minutes - 15, Math.floor(minute / 15) * 15));
  function position(clientY: number) {
    return snap((clientY - canvas.current!.getBoundingClientRect().top) / PIXELS_PER_MINUTE);
  }
  function selectedRange(g: Gesture) {
    if (!g.block || g.mode === "create") {
      const range = dragRange(g.anchor, g.current, minutes);
      return { from: range.start, until: range.end };
    }
    const originalStart = (Date.parse(g.block.startedAt) - start) / 60000;
    const originalEnd = (Date.parse(g.block.endedAt) - start) / 60000;
    if (g.mode === "resize")
      return { from: originalStart, until: Math.max(originalStart + 15, g.current + 15) };
    const duration = originalEnd - originalStart;
    const from = Math.max(0, Math.min(minutes - duration, originalStart + g.current - g.anchor));
    return { from, until: from + duration };
  }
  function paint() {
    const g = gesture.current;
    if (!g) return;
    if (g.moved && scroll.current) {
      const bounds = scroll.current.getBoundingClientRect();
      const speed = g.y < bounds.top + 48 ? -10 : g.y > bounds.bottom - 48 ? 10 : 0;
      if (speed) {
        scroll.current.scrollTop += speed;
        g.current = position(g.y);
      }
    }
    const selected = selectedRange(g);
    if (previewNode.current) {
      previewNode.current.style.transform = `translateY(${selected.from * PIXELS_PER_MINUTE}px)`;
      previewNode.current.style.height = `${(selected.until - selected.from) * PIXELS_PER_MINUTE}px`;
      previewNode.current.hidden = false;
      const key = `${selected.from}:${selected.until}`;
      if (previewRange.current !== key) {
        previewRange.current = key;
        previewNode.current.textContent = `${localClock(instant(selected.from), timezone)} – ${localClock(instant(selected.until), timezone)}`;
      }
    }
    frame.current = requestAnimationFrame(paint);
  }
  function down(event: PointerEvent<HTMLDivElement>) {
    if (disabled || gesture.current || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.focus({ preventScroll: true });
    const target = event.target as HTMLElement;
    const id = target.closest<HTMLElement>("[data-block]")?.dataset.block;
    const block = id ? blockMap.get(id) : undefined;
    if (event.pointerType === "touch" && !block && !target.closest("[data-resize]")) {
      touchTap.current = {
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        minute: position(event.clientY),
      };
      return;
    }
    const crossing =
      block &&
      (Date.parse(block.startedAt) < start || Date.parse(block.endedAt) > Date.parse(range.until));
    gesture.current = {
      pointer: event.pointerId,
      anchor: position(event.clientY),
      current: position(event.clientY),
      x: event.clientX,
      y: event.clientY,
      originY: event.clientY,
      block,
      mode: crossing
        ? "move"
        : target.closest("[data-resize]")
          ? "resize"
          : block
            ? "move"
            : "create",
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    frame.current = requestAnimationFrame(paint);
  }
  function cancel() {
    gesture.current = null;
    cancelAnimationFrame(frame.current);
    if (previewNode.current) previewNode.current.hidden = true;
    setDragging(false);
  }
  function up(event: PointerEvent<HTMLDivElement>) {
    const tap = touchTap.current;
    if (tap && tap.pointer === event.pointerId) {
      touchTap.current = null;
      const dist = Math.abs(event.clientX - tap.x) + Math.abs(event.clientY - tap.y);
      if (dist < 10) {
        const until = Math.min(minutes, tap.minute + 60);
        const result = { startedAt: instant(tap.minute), endedAt: instant(until) };
        setSelectionLabel(
          `${localClock(result.startedAt, timezone)} to ${localClock(result.endedAt, timezone)} selected`,
        );
        onSelect(result);
      }
      return;
    }
    const g = gesture.current;
    if (!g || g.pointer !== event.pointerId) return;
    g.current = position(event.clientY);
    const selected = selectedRange(g);
    const crossing =
      g.block &&
      (Date.parse(g.block.startedAt) < start ||
        Date.parse(g.block.endedAt) > Date.parse(range.until));
    const result =
      g.block && (!g.moved || crossing)
        ? { block: g.block, startedAt: g.block.startedAt, endedAt: g.block.endedAt }
        : { block: g.block, startedAt: instant(selected.from), endedAt: instant(selected.until) };
    cancel();
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    setSelectionLabel(
      `${localClock(result.startedAt, timezone)} to ${localClock(result.endedAt, timezone)} selected`,
    );
    onSelect(result);
  }
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 7 * 60 * PIXELS_PER_MINUTE;
  }, [date]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return (
    <>
      <div
        className="daily-calendar-scroll"
        ref={scroll}
        tabIndex={0}
        aria-label={`Time calendar for ${date}. Scroll to explore the full day.`}
      >
        <div
          className="daily-hours"
          style={{ height: minutes * PIXELS_PER_MINUTE }}
          aria-hidden="true"
        >
          {Array.from({ length: Math.ceil(minutes / 60) }, (_, hour) => (
            <span key={hour} style={{ top: hour * 60 * PIXELS_PER_MINUTE }}>
              {localClock(instant(hour * 60), timezone)}
            </span>
          ))}
        </div>
        <div
          ref={canvas}
          tabIndex={-1}
          className="daily-calendar-canvas"
          data-dragging={dragging}
          style={{ height: minutes * PIXELS_PER_MINUTE }}
          onPointerDown={down}
          onPointerMove={(event) => {
            const g = gesture.current;
            if (!g || g.pointer !== event.pointerId) return;
            if (Math.abs(event.clientY - g.originY) + Math.abs(event.clientX - g.x) > 4)
              g.moved = true;
            g.y = event.clientY;
            g.current = position(event.clientY);
          }}
          onPointerUp={up}
          onPointerCancel={() => {
            touchTap.current = null;
            cancel();
          }}
          onLostPointerCapture={cancel}
          onKeyDown={(event) => {
            if (event.key === "Escape") cancel();
          }}
        >
          {layout.map((item) => {
            const block = blockMap.get(item.id)!;
            const category = categories.find((category) => category.id === block.categoryId);
            return (
              <button
                key={item.id}
                type="button"
                data-block={item.id}
                className="daily-time-block"
                style={
                  {
                    top: item.start * PIXELS_PER_MINUTE,
                    height: Math.max(24, (item.end - item.start) * PIXELS_PER_MINUTE - 2),
                    left: `${(item.lane / item.lanes) * 100}%`,
                    width: `calc(${100 / item.lanes}% - 5px)`,
                    "--block-color": category?.color ?? "var(--violet)",
                  } as CSSProperties
                }
                disabled={disabled}
                onClick={(event) => {
                  if (event.detail === 0)
                    onSelect({ block, startedAt: block.startedAt, endedAt: block.endedAt });
                }}
                aria-label={`Edit ${block.activity}, ${localClock(block.startedAt, timezone)} to ${localClock(block.endedAt, timezone)}`}
              >
                <div className="daily-time-block-head">
                  <strong>{block.activity}</strong>
                  {category?.name && (
                    <span className="daily-time-block-badge">{category.name}</span>
                  )}
                </div>
                <span>
                  {localClock(block.startedAt, timezone)} - {localClock(block.endedAt, timezone)} ·{" "}
                  {category?.name}
                </span>
                <span data-resize className="daily-resize" aria-hidden="true" />
              </button>
            );
          })}
          <div ref={previewNode} className="daily-drag-preview" hidden />
        </div>
      </div>
      <span className="sr-only" role="status">
        {selectionLabel}
      </span>
    </>
  );
}
