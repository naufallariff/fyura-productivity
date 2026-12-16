"use client";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type Listener = () => void;

interface PwaSnapshot {
  canInstall: boolean;
  installed: boolean;
  updateReady: boolean;
  isIosBrowser: boolean;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let waitingWorker: ServiceWorker | null = null;
let registrationRef: ServiceWorkerRegistration | null = null;
let isInstalled = false;
let isIosBrowser = false;

const listeners = new Set<Listener>();
let cachedSnapshot: PwaSnapshot = {
  canInstall: false,
  installed: false,
  updateReady: false,
  isIosBrowser: false,
};

function notify() {
  cachedSnapshot = {
    canInstall: Boolean(deferredPrompt),
    installed: isInstalled,
    updateReady: Boolean(waitingWorker),
    isIosBrowser,
  };
  listeners.forEach((fn) => fn());
}

export function subscribePwa(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getPwaSnapshot(): PwaSnapshot {
  return cachedSnapshot;
}

const SERVER_SNAPSHOT: PwaSnapshot = {
  canInstall: false,
  installed: false,
  updateReady: false,
  isIosBrowser: false,
};

export function getPwaServerSnapshot(): PwaSnapshot {
  return SERVER_SNAPSHOT;
}

export function setPwaEnvironment(installed: boolean, iosBrowser: boolean) {
  isInstalled = installed;
  isIosBrowser = iosBrowser;
  notify();
}

export function setDeferredInstallPrompt(ev: BeforeInstallPromptEvent | null) {
  deferredPrompt = ev;
  notify();
}

export function setWaitingServiceWorker(worker: ServiceWorker | null) {
  waitingWorker = worker;
  notify();
}

export function setServiceWorkerRegistration(reg: ServiceWorkerRegistration | null) {
  registrationRef = reg;
}

export async function promptPwaInstall(): Promise<boolean> {
  if (!deferredPrompt) return false;
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  if (choice.outcome === "accepted") {
    deferredPrompt = null;
    isInstalled = true;
    notify();
    return true;
  }
  return false;
}

export function applyPwaUpdate() {
  if (waitingWorker) {
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  }
  window.location.reload();
}

export async function checkPwaUpdates(): Promise<boolean> {
  if (!registrationRef) return false;
  await registrationRef.update();
  if (registrationRef.waiting) {
    waitingWorker = registrationRef.waiting;
    notify();
    return true;
  }
  return false;
}
