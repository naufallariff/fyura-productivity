"use client";
import { useEffect, useRef, useState } from "react";
import { readWeekState, type WeekState } from "@/shared/daily-tracker/browser-state";
import { shiftDate } from "@/shared/daily-tracker/model";

function dailyStorageKey(userId: string, timezone: string) {
  return `fyura:daily:v1:${userId}:${timezone}`;
}

export function useAgendaChecks(userId: string, timezone: string, enabled = true) {
  const key = dailyStorageKey(userId, timezone);
  const [snapshot, setSnapshot] = useState<{ key: string; state: WeekState | null }>();
  useEffect(() => {
    if (!enabled) return;
    function refresh() {
      try {
        const next = readWeekState(localStorage.getItem(key), new Date(), timezone);
        setSnapshot({ key, state: next });
      } catch {
        setSnapshot({ key, state: null });
      }
    }

    refresh();
    const interval = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [enabled, key, timezone]);

  return snapshot?.key === key ? snapshot.state : undefined;
}

/** Read before every mutation so a stale tab cannot bring an expired week back. */
export function useDailyBrowserState(userId: string, timezone: string) {
  const key = dailyStorageKey(userId, timezone);
  const [state, setState] = useState<WeekState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [storageError, setStorageError] = useState("");
  const memory = useRef<WeekState | null>(null);
  const memoryOnly = useRef(false);
  function sync(change?: (current: WeekState) => WeekState) {
    const instant = new Date();
    let raw: string | null;
    try {
      raw = memoryOnly.current ? JSON.stringify(memory.current) : localStorage.getItem(key);
    } catch {
      memoryOnly.current = true;
      raw = memory.current ? JSON.stringify(memory.current) : null;
      setStorageError(
        "Browser storage is unavailable. Local checks and timer will last only in this tab.",
      );
    }
    let next = readWeekState(raw, instant, timezone);
    if (change) next = change(next);
    if (next.timer && next.timer.endsAt <= instant.getTime()) {
      const timer = next.timer;
      next = {
        ...next,
        timer: null,
        history: [
          ...next.history,
          {
            id: String(timer.endsAt),
            endedAt: new Date(timer.endsAt).toISOString(),
            seconds: timer.seconds,
          },
        ],
      };
    }
    const encoded = JSON.stringify(next);
    if (encoded !== raw && !memoryOnly.current) {
      try {
        localStorage.setItem(key, encoded);
      } catch {
        memoryOnly.current = true;
        setStorageError(
          "Browser storage is unavailable. Local checks and timer will last only in this tab.",
        );
      }
    }
    memory.current = next;
    setState((before) => (JSON.stringify(before) === encoded ? before : next));
    setNow(instant.getTime());
  }
  useEffect(() => {
    // This effect owns browser storage and boundary checks, never an HTTP write.
    const refresh = () => sync();
    refresh();
    const interval = window.setInterval(refresh, 1000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
    // sync deliberately reads the key/timezone belonging to this effect's account.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, timezone]);
  return {
    state,
    now,
    storageError,
    toggle(date: string, id: string) {
      sync((current) =>
        date < current.week || date >= shiftDate(current.week, 7)
          ? current
          : {
              ...current,
              checks: { ...current.checks, [`${date}:${id}`]: !current.checks[`${date}:${id}`] },
            },
      );
    },
    start(seconds: number) {
      sync((current) =>
        current.timer
          ? current
          : { ...current, timer: { endsAt: Date.now() + seconds * 1000, seconds } },
      );
    },
    stop() {
      sync((current) => ({ ...current, timer: null }));
    },
  };
}
