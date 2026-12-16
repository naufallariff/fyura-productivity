"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Plus } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import {
  WEEKDAYS,
  type ScheduleEntry,
  type ScheduleCategory,
} from "@/shared/weekly-scheduler/model";
import { DayAgenda } from "./day-agenda";
import type { DialogOrigin } from "@/components/ui/dialog";

export function PocketNote({
  weekday,
  entries,
  categories,
  overlaps,
  checkedIds,
  dimmed = false,
  onOpen,
  onQuickAdd,
  onToggleEntry,
}: {
  weekday: number;
  entries: ScheduleEntry[];
  categories: ScheduleCategory[];
  overlaps: ReadonlySet<string>;
  checkedIds?: ReadonlySet<string>;
  dimmed?: boolean;
  onOpen: (weekday: number, origin: DialogOrigin) => void;
  onQuickAdd?: (weekday: number) => void;
  onToggleEntry?: (entryId: string) => void;
}) {
  const [folded, setFolded] = useState(false);
  const card = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const foldAnimation = useRef<Animation | null>(null);
  useEffect(
    () => () => {
      foldAnimation.current?.cancel();
    },
    [],
  );
  const contentId = useId();
  const label = WEEKDAYS[weekday - 1]!;
  const dayCount = entries.filter((entry) => entry.weekday === weekday).length;
  function open() {
    const rect = card.current?.getBoundingClientRect();
    if (!rect) return;
    opener.current?.focus({ preventScroll: true });
    onOpen(weekday, { left: rect.left, top: rect.top, width: rect.width, height: rect.height });
  }
  function toggleFold() {
    if (foldAnimation.current) return;
    const reduced =
      typeof body.current?.animate !== "function" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.reducedMotion === "true";
    if (folded || !body.current || reduced) {
      setFolded((value) => !value);
      return;
    }
    const animation = body.current.animate(
      [
        { opacity: 1, transform: "translateY(0)" },
        { opacity: 0, transform: "translateY(-8px)" },
      ],
      { duration: 140, easing: "ease-in" },
    );
    foldAnimation.current = animation;
    void animation.finished
      .then(() => {
        setFolded(true);
        foldAnimation.current = null;
      })
      .catch(() => {
        foldAnimation.current = null;
      });
  }
  return (
    <article
      ref={card}
      className="weekly-note hanging-note-wrapper"
      data-weekday={weekday}
      data-folded={folded}
      data-dimmed={dimmed}
      aria-label={`${label} pocket note`}
      onClick={(event) => {
        const scrollArea = (event.target as HTMLElement).closest(".weekly-pocket-list");
        if (scrollArea && event.clientX >= scrollArea.getBoundingClientRect().right - 16) return;
        if (
          !(event.target as HTMLElement).closest("button, a, label, input") &&
          !window.getSelection()?.toString()
        )
          open();
      }}
    >
      <div className="clothespin-clip" aria-hidden="true">
        <span className="clothespin-top-prong" />
        <span className="clothespin-spring" />
        <span className="clothespin-jaw" />
      </div>
      <div className="desk-note-card">
        <span className="desk-tape" aria-hidden="true" />
        <header className="weekly-note-heading">
          <button
            ref={opener}
            type="button"
            className="weekly-note-open"
            aria-label={`Open ${label} agenda`}
            aria-haspopup="dialog"
            onClick={open}
          >
            <span>
              {label} <em className="weekly-note-count">({dayCount})</em>
            </span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
          <IconButton
            label={`${folded ? "Unfold" : "Fold"} ${label} note`}
            aria-expanded={!folded}
            aria-controls={contentId}
            onClick={toggleFold}
          >
            <ChevronDown size={17} />
          </IconButton>
        </header>
        <div ref={body} className="weekly-pocket-body" id={contentId} hidden={folded}>
          <div
            className="weekly-pocket-list"
            tabIndex={0}
            role="region"
            aria-label={`${label} schedule, scroll for more`}
          >
            <DayAgenda
              weekday={weekday}
              entries={entries}
              categories={categories}
              overlaps={overlaps}
              checkedIds={checkedIds}
              onToggle={onToggleEntry}
            />
          </div>
          <div className="weekly-note-footer-bar">
            <button type="button" className="weekly-note-footer" onClick={open}>
              Open the day
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
            {onQuickAdd && (
              <button
                type="button"
                className="weekly-note-add"
                onClick={() => onQuickAdd(weekday)}
                aria-label={`Add block to ${label}`}
              >
                <Plus size={12} aria-hidden="true" />
                Block
              </button>
            )}
          </div>
        </div>
        {folded && (
          <button className="weekly-note-unfold" type="button" onClick={toggleFold}>
            Unfold your day
          </button>
        )}
      </div>
    </article>
  );
}
