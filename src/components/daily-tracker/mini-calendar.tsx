"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { shiftDate, weekday } from "@/shared/daily-tracker/model";

export function MiniCalendar({
  date,
  today,
  onChange,
}: {
  date: string;
  today: string;
  onChange: (date: string) => void;
}) {
  const [month, setMonth] = useState(date.slice(0, 7));
  const first = `${month}-01`;
  const nextMonth = (direction: number) => {
    const instant = new Date(`${first}T12:00:00Z`);
    instant.setUTCMonth(instant.getUTCMonth() + direction);
    setMonth(instant.toISOString().slice(0, 7));
  };
  const label = new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${first}T12:00:00Z`));
  const beginning = shiftDate(first, 1 - weekday(first));
  return (
    <div className="daily-mini">
      <header>
        <h2>{label}</h2>
        <div className="daily-nav">
          <IconButton label="Previous month" onClick={() => nextMonth(-1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <IconButton label="Next month" onClick={() => nextMonth(1)}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
      </header>
      <div className="daily-mini-grid" aria-label={label}>
        {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
          <span key={index} aria-hidden="true">
            {day}
          </span>
        ))}
        {Array.from({ length: 42 }, (_, index) => {
          const cell = shiftDate(beginning, index);
          return (
            <button
              type="button"
              key={cell}
              data-outside={cell.slice(0, 7) !== month}
              aria-label={cell}
              aria-pressed={cell === date}
              aria-current={cell === today ? "date" : undefined}
              onClick={() => onChange(cell)}
            >
              {Number(cell.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
