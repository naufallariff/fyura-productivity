"use client";

import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from "lucide-react";
import "@/styles/ui/module-ambient-bar.css";

interface WeatherSummary {
  available: boolean;
  temperature?: number;
  weatherCode?: number;
}

function describeWeather(code: number): { label: string; Icon: typeof Sun } {
  if (code === 0) return { label: "Clear", Icon: Sun };
  if (code <= 2) return { label: "Partly cloudy", Icon: CloudSun };
  if (code <= 3 || code === 45 || code === 48) return { label: "Cloudy", Icon: Cloud };
  if (code >= 95) return { label: "Storm", Icon: CloudLightning };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: "Snow", Icon: CloudSnow };
  }
  return { label: "Rain", Icon: CloudRain };
}

function subscribeClock(listener: () => void) {
  const id = setInterval(listener, 30_000);
  return () => clearInterval(id);
}

function getClockSnapshot() {
  return Math.floor(Date.now() / 30_000);
}

export function ModuleAmbientBar({
  caption,
  timezone,
}: {
  caption: string;
  timezone?: string;
}) {
  const tick = useSyncExternalStore(subscribeClock, getClockSnapshot, () => null);
  const resolvedTz =
    timezone ||
    (tick !== null ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Asia/Jakarta") ||
    "Asia/Jakarta";
  const weatherQuery = useQuery<WeatherSummary>({
    queryKey: ["ambient-weather", resolvedTz],
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/v1/weather?tz=${encodeURIComponent(resolvedTz)}`, { signal });
      if (!res.ok) return { available: false };
      return (await res.json()) as WeatherSummary;
    },
    staleTime: 30 * 60_000,
    retry: 1,
  });

  const timeText =
    tick !== null
      ? new Intl.DateTimeFormat("en-GB", {
          timeZone: resolvedTz,
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date(tick * 30_000))
      : "--:--";

  const hasWeather =
    weatherQuery.data?.available &&
    typeof weatherQuery.data.temperature === "number" &&
    typeof weatherQuery.data.weatherCode === "number";
  const weather = hasWeather ? describeWeather(weatherQuery.data!.weatherCode!) : null;

  return (
    <div className="module-ambient-bar">
      <span>{caption}</span>
      <span className="module-ambient-meta">
        <span>
          Local time · {resolvedTz} · {timeText}
        </span>
        {hasWeather && weather && (
          <span className="module-ambient-weather">
            · <weather.Icon size={13} aria-hidden="true" />{" "}
            {Math.round(weatherQuery.data!.temperature!)}°C {weather.label}
          </span>
        )}
      </span>
    </div>
  );
}
