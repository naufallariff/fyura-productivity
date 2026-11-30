"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { APPEARANCE_COOKIE, type Appearance } from "@/shared/appearance/model";
import { requestJson } from "@/client/http";

interface AppearanceContext {
  preferences: Appearance;
  preview: (patch: Partial<Appearance>) => void;
  save: () => Promise<boolean>;
  reset: () => void;
  toggleMode: () => void;
  saving: boolean;
  error: string | null;
  isPreview: boolean;
}
const Context = createContext<AppearanceContext | null>(null);

function applyAppearance(value: Appearance) {
  const root = document.documentElement;
  const dark =
    value.themeMode === "dark" ||
    (value.themeMode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.mode = dark ? "dark" : "light";
  root.dataset.background = value.backgroundStyle;
  root.dataset.font = value.fontFamily;
  root.dataset.scale = String(value.fontScale);
  root.dataset.density = value.density;
  root.dataset.reducedMotion = String(value.reduceMotion);
  root.dataset.opaque = String(value.reduceTransparency);
  root.style.setProperty("--custom-background", value.backgroundColor);
}

export function AppearanceProvider({
  children,
  initial,
  canPersist,
}: {
  children: ReactNode;
  initial: Appearance;
  canPersist: boolean;
}) {
  const [preferences, setPreferences] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = useRef(initial);
  const saveLock = useRef(false);
  const pathname = usePathname();
  const isPreview = !canPersist || pathname === "/foundation";

  useLayoutEffect(() => {
    let disposed = false;
    let transition: ViewTransition | undefined;
    const dark =
      preferences.themeMode === "dark" ||
      (preferences.themeMode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    const changingMode = document.documentElement.dataset.mode !== (dark ? "dark" : "light");
    if (
      changingMode &&
      document.startViewTransition &&
      !preferences.reduceMotion &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      transition = document.startViewTransition(() => {
        if (!disposed) applyAppearance(preferences);
      });
      void transition.ready.catch(() => {
        if (!disposed) applyAppearance(preferences);
      });
    } else {
      applyAppearance(preferences);
    }
    const system = matchMedia("(prefers-color-scheme: dark)");
    const update = () => applyAppearance(preferences);
    system.addEventListener("change", update);
    return () => {
      disposed = true;
      transition?.skipTransition();
      system.removeEventListener("change", update);
    };
  }, [preferences]);

  const preview = useCallback((patch: Partial<Appearance>) => {
    setError(null);
    setPreferences((previous) => ({ ...previous, ...patch }));
  }, []);
  async function persist(next: Appearance) {
    if (saveLock.current) return false;
    saveLock.current = true;
    setSaving(true);
    setError(null);
    try {
      if (!isPreview)
        await requestJson("/api/v1/preferences", { method: "PATCH", body: JSON.stringify(next) });
      document.cookie = `${APPEARANCE_COOKIE}=${encodeURIComponent(JSON.stringify(next))}; Path=/; SameSite=Lax; Max-Age=31536000${location.protocol === "https:" ? "; Secure" : ""}`;
      saved.current = next;
      return true;
    } catch (value) {
      setError(value instanceof Error ? value.message : "Unable to save changes.");
      return false;
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }
  function toggleMode() {
    const next = {
      ...preferences,
      themeMode: (document.documentElement.dataset.mode === "dark"
        ? "light"
        : "dark") as Appearance["themeMode"],
    };
    preview(next);
    void persist(next);
  }
  return (
    <Context.Provider
      value={{
        preferences,
        preview,
        save: () => persist(preferences),
        reset: () => {
          setPreferences(saved.current);
          setError(null);
        },
        toggleMode,
        saving,
        error,
        isPreview,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useAppearance() {
  const context = useContext(Context);
  if (!context) throw new Error("AppearanceProvider is required");
  return context;
}
