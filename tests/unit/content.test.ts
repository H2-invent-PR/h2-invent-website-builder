import { afterEach, describe, expect, it, vi } from "vitest";
import { loadAll } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { fm, makeRoot, post, DESC } from "./helpers";

const TODAY = "2026-06-01";

describe("loadAll", () => {
  it("liest alle Bereiche und sortiert nach Datum", async () => {
    const root = makeRoot(
      {
        "blog/alt/index.md": post({ date: "2025-01-01" }),
        "blog/neu/index.md": post({
          date: "2026-02-01",
          image: "./h.jpg",
          imageAlt: "Synthetisches Bild",
          related: ["tutorials/t"],
        }),
        "tutorials/t/index.md": post(),
        "temp/impressum/index.md":
          fm({ title: "Impressum", description: DESC, date: "2026-01-01", url: "/impressum", footer: true }) + "Text",
        "protect/partner/pages/start/index.md":
          fm({ title: "Start", description: DESC, date: "2026-01-01", robots: "noindex" }) + "Intern",
        "protect/partner/pages/info/index.md":
          fm({ title: "Info", description: DESC, date: "2026-01-01", robots: "noindex" }) + "Intern",
      },
      { "blog/neu/h.jpg": { src: "/content/blog/neu/h.webp", width: 10, height: 5 } },
    );
    const all = await loadAll(root, TODAY);
    const hrefs = all.map((e) => e.href);
    expect(hrefs).toContain("/blog/neu/");
    expect(hrefs).toContain("/impressum/");
    expect(hrefs).toContain("/protect/partner/");
    expect(hrefs).toContain("/protect/partner/info/");
    expect(all.find((e) => e.slug === "neu")?.imageInfo?.src).toBe("/content/blog/neu/h.webp");
    const blog = all.filter((e) => e.section === "blog").map((e) => e.slug);
    expect(blog).toEqual(["neu", "alt"]);
  });

  it("überspringt abgelaufene temp-Seiten", async () => {
    const root = makeRoot({
      "temp/aktion/index.md":
        fm({ title: "Aktion", description: DESC, date: "2026-01-01", url: "/aktion", expires: "2026-05-01" }) + "x",
    });
    expect(await loadAll(root, TODAY)).toHaveLength(0);
  });

  it("meldet alle Fehler mit Datei und Feld", async () => {
    const root = makeRoot({
      "blog/a/index.md": post({ description: "kurz" }),
      "blog/b/index.md": post({ image: "./fehlt.jpg", imageAlt: "Alt" }),
      "blog/c/index.md": post({ related: ["blog/gibt-es-nicht"] }),
    });
    const err = await loadAll(root, TODAY).catch((e: Error) => e.message);
    expect(err).toContain("blog/a/index.md");
    expect(err).toContain("description");
    expect(err).toContain("fehlt.jpg");
    expect(err).toContain("gibt-es-nicht");
  });

  it("erkennt URL-Kollisionen und reservierte Pfade", async () => {
    const t = (url: string) => fm({ title: "Seite", description: DESC, date: "2026-01-01", url }) + "x";
    const root = makeRoot({
      "temp/a/index.md": t("/doppelt"),
      "temp/b/index.md": t("/doppelt"),
      "temp/c/index.md": t("/blog/x"),
      "temp/d/index.md": t("/suche"),
    });
    const err = await loadAll(root, TODAY).catch((e: Error) => e.message);
    expect(err).toMatch(/doppelt/);
    expect(err).toMatch(/blog\/x/);
    expect(err).toMatch(/suche/);
  });

  it("verlangt noindex im geschützten Bereich", async () => {
    const root = makeRoot({ "protect/g/pages/start/index.md": post() });
    await expect(loadAll(root, TODAY)).rejects.toThrow(/robots/);
  });

  it("lehnt ungültige Slugs ab", async () => {
    const root = makeRoot({ "blog/Gross_Schreibung/index.md": post() });
    await expect(loadAll(root, TODAY)).rejects.toThrow(/Gross_Schreibung/);
  });
});

describe("getAll / getSection / getEntry / getManifest", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  it("liest aus CONTENT_ROOT", async () => {
    const root = makeRoot({
      "blog/a/index.md": post(),
      "temp/i/index.md":
        fm({ title: "Impressum", description: DESC, date: "2026-01-01", url: "/impressum", footer: true }) + "x",
    });
    vi.stubEnv("CONTENT_ROOT", root);
    vi.resetModules();
    const m = await import("@/lib/content");
    expect((await m.getSection("blog")).map((e) => e.slug)).toEqual(["a"]);
    expect((await m.getEntry("blog", "a"))?.title).toBe("Testbeitrag");
    expect(await m.getEntry("blog", "x")).toBeUndefined();
    const man = await m.getManifest();
    expect(man.find((x) => x.href === "/impressum/")?.footer).toBe(true);
  });
});

describe("formatDate", () => {
  it("formatiert deutsch", () => expect(formatDate("2026-12-10")).toBe("10. Dezember 2026"));
});
