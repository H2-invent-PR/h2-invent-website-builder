// Anleitungen zu einer Lösungsseite: Einträge, deren Frontmatter-`tags` eines der Schlagworte der
// Seite enthalten. Tutorials haben Vorrang; Blogbeiträge (dort stehen auch Meldungen wie Fehlerhinweise)
// nur, wenn kein Tutorial passt. Neueste zuerst, höchstens `limit`.

export type Guide = { href: string; title: string };

type GuideSource = {
  section: string;
  href: string;
  title: string;
  date: string;
  tags?: readonly string[];
  noindex?: boolean;
};

const SECTIONS = ["tutorials", "blog"] as const;

export function guidesFor(entries: readonly GuideSource[], tags: readonly string[] | undefined, limit = 12): Guide[] {
  if (!tags?.length) return [];
  const want = new Set(tags.map((t) => t.toLowerCase()));
  const hits = entries.filter((e) => !e.noindex && (e.tags ?? []).some((t) => want.has(t.toLowerCase())));
  const section = SECTIONS.find((s) => hits.some((e) => e.section === s));
  return hits
    .filter((e) => e.section === section)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.href.localeCompare(b.href)))
    .slice(0, limit)
    .map(({ href, title }) => ({ href, title }));
}

/** Index der beim Laden angezeigten Anleitung (zufällig, `random` ∈ [0, 1)). */
export function pickGuide(count: number, random: number): number {
  if (count <= 0) return -1;
  return Math.min(count - 1, Math.max(0, Math.floor(random * count)));
}

/** Abstand, in dem der Anleitungs-Button im Hero wechselt. */
export const GUIDE_INTERVAL_MS = 7000;

export type RotationEnv = {
  setInterval: (fn: () => void, ms: number) => unknown;
  clearInterval: (id: unknown) => void;
  /** Tab im Hintergrund: kein Wechsel. */
  hidden: () => boolean;
  /** `prefers-reduced-motion: reduce`: kein automatischer Wechsel. */
  reducedMotion: () => boolean;
};

/**
 * Wechselt alle `ms` Millisekunden zur nächsten Anleitung (`onTick`), außer der Nutzer hält den Wechsel
 * an (Maus über dem Button oder Tastaturfokus, `isPaused`), der Tab ist verborgen oder reduzierte
 * Bewegung ist eingestellt. Gibt die Aufräumfunktion zurück.
 */
export function startGuideRotation(
  count: number,
  isPaused: () => boolean,
  onTick: () => void,
  env: RotationEnv,
  ms = GUIDE_INTERVAL_MS,
): () => void {
  if (count < 2) return () => {};
  const id = env.setInterval(() => {
    if (!isPaused() && !env.hidden() && !env.reducedMotion()) onTick();
  }, ms);
  return () => env.clearInterval(id);
}
