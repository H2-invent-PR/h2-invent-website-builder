// SEO-, GEO- und LLM-Regeln für jede erzeugte Seite in out/ (läuft nach npm run build, auch im Docker-Build).
// Fehlermeldungen nennen Datei und Regel, damit klar ist, welche Seite was verletzt.
import fs from "node:fs";
import path from "node:path";
import { parse, type HTMLElement } from "node-html-parser";
import { describe, expect, it } from "vitest";

const OUT = path.resolve("out");
const SITE = (process.env.SITE_URL ?? "https://h2-invent.com").replace(/\/$/, "");

/** Wörter, die in Titeln vorkommen dürfen, ohne im Text zu stehen */
const STOP = new Set(
  "und oder der die das für mit von auf aus ihre ihrer ihr wie was ist sind den dem des ein eine einen einer im in zu zum zur bei als auch nicht nur über unter h2 invent".split(
    " ",
  ),
);

const files = (dir = OUT): string[] =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith(".html") ? [path.join(dir, e.name)] : [],
    );

type Page = { rel: string; url: string; raw: string; doc: HTMLElement; ld: Record<string, unknown>[] };

/** Öffentliche, indexierbare Seiten (ohne noindex, 404 und interne Next-Seiten) */
const pages: Page[] = files()
  .map((f) => {
    const rel = path.relative(OUT, f).split(path.sep).join("/");
    const raw = fs.readFileSync(f, "utf8");
    const url = `${SITE}/${rel.replace(/index\.html$/, "")}`;
    const doc = parse(raw);
    const ld = doc.querySelectorAll('script[type="application/ld+json"]').flatMap((s) => {
      const d = JSON.parse(s.text) as Record<string, unknown>;
      return ((d["@graph"] as Record<string, unknown>[] | undefined) ?? [d]) as Record<string, unknown>[];
    });
    return { rel, url, raw, doc, ld };
  })
  .filter(
    (p) =>
      !/<meta name="robots" content="[^"]*noindex/.test(p.raw) &&
      !p.rel.startsWith("404") &&
      !p.rel.startsWith("_not-found") &&
      !p.rel.startsWith("protect/"),
  );

const meta = (p: Page, sel: string) => p.doc.querySelector(sel)?.getAttribute("content") ?? "";
/** Sichtbarer Text im <main>, ohne <template>, <script> und <style> */
const visibleText = (p: Page) => {
  const main = parse(p.doc.querySelector("main")?.outerHTML ?? "");
  for (const el of main.querySelectorAll("template, script, style")) el.remove();
  return main.text.replace(/\s+/g, " ").toLowerCase();
};
/** true, wenn das Element oder ein Vorfahr für Screenreader ausgeblendet ist */
const hidden = (el: HTMLElement | null): boolean => {
  for (let n: HTMLElement | null = el; n; n = n.parentNode) {
    const a = n.getAttribute?.("aria-hidden");
    if (a === "" || a === "true" || n.getAttribute?.("role") === "presentation") return true;
  }
  return false;
};
/** Sammelt alle Verstöße und meldet sie gemeinsam */
const check = (rule: (p: Page) => string[]) => {
  const errors = pages.flatMap((p) => rule(p).map((e) => `${p.rel}: ${e}`));
  expect(errors).toEqual([]);
};

describe("SEO, GEO und LLM: jede öffentliche Seite", () => {
  it("es gibt genug Seiten zum Prüfen", () => {
    expect(pages.length).toBeGreaterThan(10);
  });

  it("Titel 10–90 Zeichen, Beschreibung 110–160 Zeichen", () =>
    check((p) => {
      const title = p.doc.querySelector("title")?.text.trim() ?? "";
      const desc = meta(p, 'meta[name="description"]');
      const e: string[] = [];
      if (title.length < 10 || title.length > 90) e.push(`Titel hat ${title.length} Zeichen: „${title}“`);
      if (desc.length < 110 || desc.length > 160) e.push(`Beschreibung hat ${desc.length} Zeichen`);
      return e;
    }));

  it("genau eine nicht leere H1, Überschriften ohne Sprung und nicht leer", () =>
    check((p) => {
      const e: string[] = [];
      const h1 = p.doc.querySelectorAll("h1");
      if (h1.length !== 1) e.push(`${h1.length} H1-Überschriften`);
      let last = 1;
      for (const h of p.doc.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
        const level = Number(h.tagName[1]);
        if (!h.text.trim()) e.push(`leere ${h.tagName}`);
        if (level > last + 1) e.push(`Sprung h${last} → h${level} bei „${h.text.trim().slice(0, 50)}“`);
        last = level;
      }
      return e;
    }));

  it("mindestens die Hälfte der Titelwörter steht im Text", () =>
    check((p) => {
      const title = (p.doc.querySelector("title")?.text ?? "").toLowerCase();
      const words = title.split(/[^a-zäöüß0-9-]+/).filter((w) => w.length >= 4 && !STOP.has(w));
      const text = visibleText(p);
      const missing = words.filter((w) => !text.includes(w));
      return words.length && missing.length / words.length > 0.5
        ? [`Titelwörter fehlen im Text: ${missing.join(", ")}`]
        : [];
    }));

  it("Canonical, og:url und hreflang (de-DE, x-default) zeigen absolut auf die eigene Adresse", () =>
    check((p) => {
      const e: string[] = [];
      const canonical = p.doc.querySelector('link[rel="canonical"]')?.getAttribute("href");
      if (canonical !== p.url) e.push(`Canonical ${canonical} statt ${p.url}`);
      if (meta(p, 'meta[property="og:url"]') !== p.url) e.push(`og:url ${meta(p, 'meta[property="og:url"]')}`);
      for (const lang of ["de-DE", "x-default"]) {
        const href = p.doc
          .querySelectorAll('link[rel="alternate"]')
          .find((l) => (l.getAttribute("hreflang") ?? l.getAttribute("hrefLang")) === lang)
          ?.getAttribute("href");
        if (href !== p.url) e.push(`hreflang ${lang}: ${href ?? "fehlt"}`);
      }
      return e;
    }));

  it("Open Graph und Twitter-Karte vollständig", () =>
    check((p) =>
      [
        'meta[property="og:title"]',
        'meta[property="og:description"]',
        'meta[property="og:type"]',
        'meta[property="og:locale"]',
        'meta[name="twitter:card"]',
      ]
        .filter((s) => !meta(p, s))
        .map((s) => `${s} fehlt`)
        .concat(/^https:\/\//.test(meta(p, 'meta[property="og:image"]')) ? [] : ["og:image fehlt oder nicht absolut"]),
    ));

  it("jedes sichtbare Bild hat einen Alt-Text", () =>
    check((p) =>
      p.doc
        .querySelectorAll("img")
        .filter((img) => !(img.getAttribute("alt") ?? "").trim() && !hidden(img))
        .map((img) => `Bild ohne Alt-Text: ${img.getAttribute("src")}`),
    ));

  it("jeder Link hat sichtbaren Text (nicht nur aria-label oder title)", () =>
    check((p) =>
      p.doc
        .querySelectorAll("a[href]")
        .filter((a) => !hidden(a))
        .filter(
          (a) =>
            !a.text.replace(/\s+/g, " ").trim() &&
            !a
              .querySelectorAll("img")
              .map((i) => i.getAttribute("alt") ?? "")
              .join("")
              .trim(),
        )
        .map((a) => `Link ohne Text: ${a.getAttribute("href")}`),
    ));

  it("externe Links in neuem Tab haben rel=noopener", () =>
    check((p) =>
      p.doc
        .querySelectorAll('a[target="_blank"]')
        .filter((a) => !/noopener/.test(a.getAttribute("rel") ?? ""))
        .map((a) => `target=_blank ohne noopener: ${a.getAttribute("href")}`),
    ));

  it("JSON-LD: WebPage mit eigener Adresse, kein @text, Organisation verknüpft", () =>
    check((p) => {
      const e: string[] = [];
      if (p.raw.includes('"@text"')) e.push("@text ist kein Schema.org-Feld (richtig: text)");
      const page = p.ld.find((n) => /Page$/.test(String(n["@type"])) && n["@type"] !== "FAQPage");
      if (!page) e.push("kein WebPage-Knoten");
      else if (page.url !== p.url) e.push(`WebPage-URL ${String(page.url)} statt ${p.url}`);
      if (!p.ld.some((n) => n["@type"] === "Organization")) e.push("kein Organization-Knoten");
      return e;
    }));

  it("JSON-LD: SoftwareApplication vollständig", () =>
    check((p) =>
      p.ld
        .filter((n) => n["@type"] === "SoftwareApplication")
        .flatMap((n) =>
          ["name", "description", "applicationCategory", "operatingSystem", "url", "publisher"]
            .filter((k) => !n[k])
            .map((k) => `SoftwareApplication ${String(n.name)} ohne ${k}`),
        ),
    ));

  it("JSON-LD: jede FAQ-Frage steht sichtbar auf der Seite und hat eine Antwort", () =>
    check((p) => {
      const text = visibleText(p);
      return p.ld
        .filter((n) => n["@type"] === "FAQPage")
        .flatMap((n) => n.mainEntity as { name: string; acceptedAnswer?: { text?: string } }[])
        .flatMap((q) => [
          ...(text.includes(q.name.toLowerCase()) ? [] : [`FAQ-Frage nicht sichtbar: „${q.name}“`]),
          ...(q.name.endsWith("?") ? [] : [`FAQ-Frage ohne Fragezeichen: „${q.name}“`]),
          ...((q.acceptedAnswer?.text ?? "").length > 20 ? [] : [`FAQ-Antwort fehlt: „${q.name}“`]),
        ]);
    }));

  it("steht in der Sitemap", () => {
    const sitemap = fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8");
    check((p) =>
      p.rel === "suche/index.html" || sitemap.includes(`<loc>${p.url}</loc>`) ? [] : ["fehlt in sitemap.xml"],
    );
  });

  it("ist für Sprachmodelle erreichbar: index.md und Eintrag in llms.txt oder llms-full.txt", () => {
    const llms = fs.readFileSync(path.join(OUT, "llms.txt"), "utf8");
    const full = fs.readFileSync(path.join(OUT, "llms-full.txt"), "utf8");
    check((p) => {
      if (p.rel === "suche/index.html") return [];
      const e: string[] = [];
      const md = path.join(OUT, p.rel.replace(/index\.html$/, "index.md"));
      if (!fs.existsSync(md)) e.push("index.md fehlt");
      if (!llms.includes(`${p.url}index.md`) && !full.includes(p.url))
        e.push("weder in llms.txt noch in llms-full.txt");
      return e;
    });
  });

  it("Hintergrund für Sprachmodelle ist unsichtbar und steht in index.md", () =>
    check((p) => {
      const tpl = p.doc.querySelectorAll("template[data-llm-context]");
      if (!tpl.length) return [];
      const md = fs.readFileSync(path.join(OUT, p.rel.replace(/index\.html$/, "index.md")), "utf8");
      const e: string[] = [];
      if (!md.includes("## Hintergrund")) e.push("index.md ohne Abschnitt Hintergrund");
      const first = parse(tpl[0]!.innerHTML).querySelector("p")?.text.slice(0, 40) ?? "";
      if (first && visibleText(p).includes(first.toLowerCase())) e.push("Hintergrund ist sichtbar");
      return e;
    }));
});

describe("llms.txt", () => {
  it("beginnt mit Kurzfakten und verlinkt Seiten nur als Markdown-Fassung", () => {
    const llms = fs.readFileSync(path.join(OUT, "llms.txt"), "utf8");
    expect(llms).toMatch(/^# /);
    expect(llms).toContain("## Kurzfakten");
    for (const m of llms.matchAll(/\]\((https?:\/\/[^)]+)\)/g))
      if (m[1]!.startsWith(SITE)) expect(m[1], "Link in llms.txt").toMatch(/(\/index\.md|\.xml|\.txt)$/);
  });
});
