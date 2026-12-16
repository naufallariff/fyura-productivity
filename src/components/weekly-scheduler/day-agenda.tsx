import { Pencil, Trash2, TriangleAlert } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import {
  clock,
  plainScheduleTitle,
  WEEKDAYS,
  type ScheduleCategory,
  type ScheduleEntry,
} from "@/shared/weekly-scheduler/model";

export function DayAgenda({
  weekday,
  entries,
  categories,
  overlaps,
  checkedIds,
  onToggle,
  onEdit,
  onRemove,
}: {
  weekday: number;
  entries: ScheduleEntry[];
  categories: ScheduleCategory[];
  overlaps: ReadonlySet<string>;
  checkedIds?: ReadonlySet<string>;
  onToggle?: (entryId: string) => void;
  onEdit?: (entry: ScheduleEntry) => void;
  onRemove?: (entry: ScheduleEntry) => void;
}) {
  const daily = entries
    .filter((entry) => entry.weekday === weekday)
    .sort((a, b) => a.startMinute - b.startMinute || a.id.localeCompare(b.id));
  if (!daily.length)
    return (
      <p className="weekly-empty">
        A little breathing room.
        <br />
        Make a plan for {WEEKDAYS[weekday - 1]}.
      </p>
    );
  return (
    <ol className="weekly-entries">
      {daily.map((entry) => {
        const category = categories.find((category) => category.id === entry.categoryId);
        const overlap = overlaps.has(entry.id);
        const checked = Boolean(checkedIds?.has(entry.id));
        return (
          <li key={entry.id} data-checked={checked}>
            <div className="weekly-entry-row">
              <div className="weekly-entry-main">
                <div className="weekly-entry-time">
                  {clock(entry.startMinute)} - {clock(entry.endMinute)}
                  {entry.endDayOffset === 1 && <span> +1 day</span>}
                </div>
                <h3>{plainScheduleTitle(entry.title)}</h3>
                {category && (
                  <p className="weekly-category">
                    {category.name}
                    {category.archivedAt ? " · archived" : ""}
                  </p>
                )}
              </div>
              {onToggle && (
                <label
                  className="weekly-entry-check-wrap"
                  aria-label={`Mark ${plainScheduleTitle(entry.title)} done`}
                >
                  <input
                    type="checkbox"
                    className="weekly-entry-check"
                    checked={checked}
                    onChange={() => onToggle(entry.id)}
                  />
                </label>
              )}
            </div>
            {overlap && (
              <p className="weekly-warning">
                <TriangleAlert size={14} aria-hidden="true" />
                Overlapping time
              </p>
            )}
            {onEdit && onRemove && (
              <div className="weekly-entry-actions">
                <IconButton
                  label={`Edit ${entry.title} on ${WEEKDAYS[weekday - 1]}`}
                  onClick={() => onEdit(entry)}
                >
                  <Pencil size={15} />
                </IconButton>
                <IconButton
                  label={`Remove ${entry.title} on ${WEEKDAYS[weekday - 1]}`}
                  onClick={() => onRemove(entry)}
                >
                  <Trash2 size={15} />
                </IconButton>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
