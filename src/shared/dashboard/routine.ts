import { shiftDate, weekKey } from "@/shared/daily-tracker/model";

export function summarizeRoutine(
  entries: readonly { id: string; weekday: number; title: string }[],
  checks: Record<string, boolean>,
  today: string,
) {
  const monday = weekKey(new Date(today + "T12:00:00Z"), "UTC");
  const habits = new Map<string, { title: string; planned: number; checked: number }>();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(monday, index);
    const planned = entries.filter((entry) => entry.weekday === index + 1);
    const future = date > today;
    let checked = 0;
    if (!future) {
      for (const entry of planned) {
        const marked = Boolean(checks[date + ":" + entry.id]);
        checked += Number(marked);
        const title = entry.title.trim();
        const key = title.toLocaleLowerCase();
        const habit = habits.get(key) ?? { title, planned: 0, checked: 0 };
        habit.planned++;
        habit.checked += Number(marked);
        habits.set(key, habit);
      }
    }
    return { date, planned: planned.length, checked, future };
  });
  return {
    days,
    habits: [...habits.values()].sort(
      (a, b) => b.planned - a.planned || a.title.localeCompare(b.title),
    ),
    completed: days.reduce((total, day) => total + day.checked, 0),
    eligible: days.reduce((total, day) => total + (day.future ? 0 : day.planned), 0),
  };
}
