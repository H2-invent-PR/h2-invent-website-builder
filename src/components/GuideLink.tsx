"use client";

// Ein einziger Anleitungs-Button im Hero der Lösungsseiten, der regelmäßig zur nächsten passenden
// Anleitung wechselt. Startpunkt je Seitenaufruf zufällig; der statische Export beginnt mit der
// neuesten. Der Wechsel pausiert bei Maus über dem Button, Tastaturfokus, verborgenem Tab und
// reduzierter Bewegung. Alle Titel liegen übereinander im selben Rasterfeld, damit der Button seine
// Größe behält und nichts springt; nur der aktive Titel ist sichtbar und Teil des Linknamens.
// Keine Live-Region: Screenreader werden nicht bei jedem Wechsel unterbrochen. Kein Inline-Skript (CSP).

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pickGuide, startGuideRotation, type Guide } from "@/lib/guides";

// Einmal je Seitenaufruf; beim statischen Export (Server) immer die erste Anleitung.
const seed = typeof window === "undefined" ? 0 : Math.random();
const subscribe = () => () => {};

export function GuideLink({ guides, className }: { guides: Guide[]; className: string }) {
  const start = useSyncExternalStore(
    subscribe,
    () => pickGuide(guides.length, seed),
    () => 0,
  );
  const [step, setStep] = useState(0);
  const hover = useRef(false);
  const focus = useRef(false);

  useEffect(
    () =>
      startGuideRotation(
        guides.length,
        () => hover.current || focus.current,
        () => setStep((s) => s + 1),
        {
          setInterval: (fn, ms) => window.setInterval(fn, ms),
          clearInterval: (id) => window.clearInterval(id as number),
          hidden: () => document.hidden,
          reducedMotion: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        },
      ),
    [guides.length],
  );

  const active = guides.length ? (Math.max(0, start) + step) % guides.length : 0;
  const current = guides[active];
  if (!current) return null;
  return (
    <Link
      className={className}
      href={current.href}
      data-guide
      onMouseEnter={() => (hover.current = true)}
      onMouseLeave={() => (hover.current = false)}
      onFocus={() => (focus.current = true)}
      onBlur={() => (focus.current = false)}
    >
      <span className="guide-rot">
        {guides.map((g, k) => (
          <span key={g.href} aria-hidden={k === active ? undefined : true}>
            Anleitung: {g.title}
          </span>
        ))}
      </span>
    </Link>
  );
}
