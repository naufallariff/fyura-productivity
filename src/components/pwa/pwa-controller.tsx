"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { RefreshCw, X } from "lucide-react";
import {
  applyPwaUpdate,
  getPwaServerSnapshot,
  getPwaSnapshot,
  setDeferredInstallPrompt,
  setPwaEnvironment,
  setServiceWorkerRegistration,
  setWaitingServiceWorker,
  subscribePwa,
  type BeforeInstallPromptEvent,
} from "@/client/pwa-store";

export function PwaController() {
  const pwa = useSyncExternalStore(subscribePwa, getPwaSnapshot, getPwaServerSnapshot);
  const [dismissedUpdate, setDismissedUpdate] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent) && !standalone;
    setPwaEnvironment(standalone, ios);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredInstallPrompt(null);
      setPwaEnvironment(true, false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          setServiceWorkerRegistration(reg);
          if (reg.waiting) setWaitingServiceWorker(reg.waiting);
          reg.addEventListener("updatefound", () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed" && navigator.serviceWorker.controller) {
                setWaitingServiceWorker(installing);
              }
            });
          });
        })
        .catch(() => {
          // Ignore service worker registration errors in unsupported environments
        });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!pwa.updateReady || dismissedUpdate) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        right: 16,
        bottom: 84,
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 14px",
        borderRadius: 14,
        background: "var(--surface)",
        border: "1px solid var(--lime)",
        boxShadow: "var(--shadow-overlay)",
        fontSize: "0.78rem",
        color: "var(--ink)",
      }}
    >
      <span>App update ready</span>
      <button
        type="button"
        onClick={applyPwaUpdate}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "6px 12px",
          borderRadius: 999,
          background: "var(--lime)",
          color: "var(--accent-ink)",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        <RefreshCw size={13} aria-hidden="true" />
        Reload
      </button>
      <button
        type="button"
        aria-label="Dismiss update"
        onClick={() => setDismissedUpdate(true)}
        style={{
          background: "transparent",
          color: "var(--muted)",
          padding: 4,
          cursor: "pointer",
        }}
      >
        <X size={14} />
      </button>
    </div>
  );
}
