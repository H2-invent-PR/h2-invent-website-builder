import { describe, expect, it, vi } from "vitest";
import { GUIDE_INTERVAL_MS, guidesFor, pickGuide, startGuideRotation } from "@/lib/guides";
import { SOLUTIONS, solution } from "@/lib/solutions";

const e = (section: string, slug: string, date: string, tags?: string[], noindex = false) => ({
  section,
  href: `/${section}/${slug}/`,
  title: `Titel ${slug}`,
  date,
  tags,
  noindex,
});

const entries = [
  e("blog", "keycloak-alt", "2020-08-01", ["keycloak", "symfony"]),
  e("tutorials", "sso-neu", "2026-01-10", ["SSO"]),
  e("tutorials", "element-suche", "2024-03-27", ["matrix", "element"]),
  e("temp", "keycloak-seite", "2026-02-01", ["keycloak"]),
  e("protect", "keycloak-intern", "2026-02-01", ["keycloak"]),
  e("blog", "keycloak-versteckt", "2026-03-01", ["keycloak"], true),
  e("blog", "ohne-tags", "2026-03-02"),
];

describe("Anleitungen im Hero", () => {
  it("Tutorials haben Vorrang vor Blogbeiträgen", () => {
    expect(guidesFor(entries, ["keycloak", "sso"])).toEqual([{ href: "/tutorials/sso-neu/", title: "Titel sso-neu" }]);
    expect(guidesFor([...entries, e("blog", "element-fehler", "2026-06-01", ["element"])], ["element"])).toEqual([
      { href: "/tutorials/element-suche/", title: "Titel element-suche" },
    ]);
  });
  it("ohne Tutorial: Blogbeiträge, nur passende, ohne noindex, ohne andere Bereiche", () => {
    expect(guidesFor(entries, ["keycloak"])).toEqual([{ href: "/blog/keycloak-alt/", title: "Titel keycloak-alt" }]);
  });
  it("neueste zuerst", () => {
    const list = [
      e("tutorials", "a", "2025-01-01", ["sso"]),
      e("tutorials", "c", "2026-01-01", ["sso"]),
      e("tutorials", "b", "2025-06-01", ["keycloak"]),
    ];
    expect(guidesFor(list, ["keycloak", "sso"]).map((g) => g.href)).toEqual([
      "/tutorials/c/",
      "/tutorials/b/",
      "/tutorials/a/",
    ]);
  });
  it("ohne Treffer oder ohne Schlagworte: keine Anleitung", () => {
    expect(guidesFor(entries, ["nextcloud"])).toEqual([]);
    expect(guidesFor(entries, undefined)).toEqual([]);
    expect(guidesFor(entries, [])).toEqual([]);
  });
  it("höchstens so viele wie erlaubt", () => {
    const many = Array.from({ length: 20 }, (_, i) =>
      e("blog", `k${i}`, `2026-01-${String(i + 1).padStart(2, "0")}`, ["keycloak"]),
    );
    expect(guidesFor(many, ["keycloak"], 5)).toHaveLength(5);
    expect(guidesFor(many, ["keycloak"])).toHaveLength(12);
  });
  it("Zufallsauswahl bleibt im gültigen Bereich", () => {
    expect(pickGuide(0, 0.5)).toBe(-1);
    expect(pickGuide(1, 0.99)).toBe(0);
    expect(pickGuide(3, 0)).toBe(0);
    expect(pickGuide(3, 0.5)).toBe(1);
    expect(pickGuide(3, 0.999999)).toBe(2);
    expect(pickGuide(3, 1)).toBe(2);
    expect(pickGuide(3, -1)).toBe(0);
  });
  it("Keycloak, Nextcloud und Element haben Schlagworte; kein fest verdrahteter Anleitungslink mehr bei Keycloak", () => {
    expect(solution("keycloak")?.guideTags).toEqual(["keycloak", "sso"]);
    expect(solution("nextcloud")?.guideTags).toEqual(["nextcloud"]);
    expect(solution("element-messenger")?.guideTags).toEqual(["matrix", "element"]);
    // Nur ein Anleitungs-Button im Hero: kein fest verdrahteter Anleitungslink neben dem wechselnden.
    for (const s of SOLUTIONS.filter((x) => x.guideTags))
      expect(
        s.ctas.filter((c) => /^\/(blog|tutorials)\//.test(c.href)),
        s.slug,
      ).toEqual([]);
    for (const s of SOLUTIONS) for (const t of s.guideTags ?? []) expect(t, s.slug).toMatch(/^[a-z0-9-]+$/);
  });
});

describe("Wechsel des Anleitungs-Buttons", () => {
  function env(o: { hidden?: boolean; reduce?: boolean } = {}) {
    const state = { hidden: o.hidden ?? false, reduce: o.reduce ?? false };
    return {
      state,
      env: {
        setInterval: (fn: () => void, ms: number) => setInterval(fn, ms),
        clearInterval: (id: unknown) => clearInterval(id as ReturnType<typeof setInterval>),
        hidden: () => state.hidden,
        reducedMotion: () => state.reduce,
      },
    };
  }

  it("wechselt regelmäßig und hält an, solange Maus oder Fokus auf dem Button liegt", () => {
    vi.useFakeTimers();
    const tick = vi.fn();
    let paused = false;
    const stop = startGuideRotation(3, () => paused, tick, env().env);
    vi.advanceTimersByTime(GUIDE_INTERVAL_MS * 2);
    expect(tick).toHaveBeenCalledTimes(2);
    paused = true;
    vi.advanceTimersByTime(GUIDE_INTERVAL_MS * 3);
    expect(tick).toHaveBeenCalledTimes(2);
    paused = false;
    vi.advanceTimersByTime(GUIDE_INTERVAL_MS);
    expect(tick).toHaveBeenCalledTimes(3);
    stop();
    vi.advanceTimersByTime(GUIDE_INTERVAL_MS * 5);
    expect(tick).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
  it("kein Wechsel bei verborgenem Tab oder reduzierter Bewegung", () => {
    vi.useFakeTimers();
    const tick = vi.fn();
    const e = env({ hidden: true });
    const stop = startGuideRotation(3, () => false, tick, e.env);
    vi.advanceTimersByTime(GUIDE_INTERVAL_MS * 2);
    expect(tick).not.toHaveBeenCalled();
    e.state.hidden = false;
    e.state.reduce = true;
    vi.advanceTimersByTime(GUIDE_INTERVAL_MS * 2);
    expect(tick).not.toHaveBeenCalled();
    stop();
    vi.useRealTimers();
  });
  it("bei weniger als zwei Anleitungen kein Zeitgeber", () => {
    const setI = vi.fn();
    const e = { ...env().env, setInterval: setI };
    startGuideRotation(1, () => false, vi.fn(), e)();
    startGuideRotation(0, () => false, vi.fn(), e)();
    expect(setI).not.toHaveBeenCalled();
  });
});
