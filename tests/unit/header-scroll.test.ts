import { describe, expect, it, vi } from "vitest";
import { scrollOnSamePage } from "@/components/Header";

function fakeWindow(pathname: string, reduce = false) {
  const el = { scrollIntoView: vi.fn() };
  const w = {
    location: { pathname },
    matchMedia: () => ({ matches: reduce }),
    document: { getElementById: (id: string) => (id === "branchen" ? el : null) },
    scrollTo: vi.fn(),
    history: { state: { n: 1 }, replaceState: vi.fn() },
  };
  return { w: w as unknown as Window, el, raw: w };
}

describe("scrollOnSamePage", () => {
  it("Logo auf der Startseite scrollt nach oben und entfernt den Anker", () => {
    const { w, raw } = fakeWindow("/");
    expect(scrollOnSamePage("/", w)).toBe(true);
    expect(raw.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(raw.history.replaceState).toHaveBeenCalledWith({ n: 1 }, "", "/");
  });
  it("Abschnitt auf derselben Seite wird angesprungen, ohne Animation bei reduzierter Bewegung", () => {
    const { w, el, raw } = fakeWindow("/", true);
    expect(scrollOnSamePage("/#branchen", w)).toBe(true);
    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
    expect(raw.history.replaceState).toHaveBeenCalledWith({ n: 1 }, "", "/#branchen");
  });
  it("andere Seite oder fehlender Abschnitt: normale Navigation", () => {
    expect(scrollOnSamePage("/", fakeWindow("/blog/").w)).toBe(false);
    expect(scrollOnSamePage("/#gibt-es-nicht", fakeWindow("/").w)).toBe(false);
  });
});
