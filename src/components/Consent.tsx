"use client";
import { useSyncExternalStore } from "react";

// Einwilligung im localStorage. Kein Cookie, kein Tracking.
const KEY = "h2-consent-v1";
type State = { decided: boolean; chat: boolean };
const DEFAULT: State = { decided: false, chat: false };
const listeners = new Set<() => void>();
let cached: State | null = null;

function read(): State {
  if (cached) return cached;
  try {
    const raw = window.localStorage.getItem(KEY);
    cached = raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<State>) } : DEFAULT;
  } catch {
    cached = DEFAULT;
  }
  return cached;
}

export function setConsent(next: Partial<State>) {
  cached = { ...read(), ...next };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cached));
  } catch {
    /* privater Modus: nur für diese Sitzung */
  }
  listeners.forEach((l) => l());
}

let bannerOpen = false;
export function openBanner() {
  bannerOpen = true;
  listeners.forEach((l) => l());
}
export function closeBanner() {
  bannerOpen = false;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Liefert die Einwilligung. Auf dem Server (Build) gilt: noch nicht entschieden. */
export function useConsent(): State & { bannerOpen: boolean } {
  const s = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const open = useSyncExternalStore(
    subscribe,
    () => bannerOpen,
    () => false,
  );
  return { ...s, bannerOpen: open };
}

export function CookieSettingsLink() {
  return (
    <button type="button" onClick={openBanner} className="ul cursor-pointer text-ink-2">
      Cookie-Einstellungen
    </button>
  );
}
