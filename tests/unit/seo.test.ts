import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadAll } from "@/lib/content";
import { llmsTxt } from "@/lib/llms";
import { AI_TRAINING_AGENTS, robotsTxt } from "@/lib/robots";
import {
  abs,
  articleNode,
  assetImage,
  breadcrumbNode,
  defaultImage,
  entryImage,
  entryMetadata,
  graph,
  itemListNode,
  ldJson,
  organizationNode,
  pageMetadata,
  webPageNode,
  websiteNode,
} from "@/lib/seo";
import { SITE } from "@/site.config";
import { DESC, fm, makeRoot, post } from "./helpers";
// @ts-expect-error JS-Modul ohne Typen
import { absolutize, contentToMarkdown, exportForLlms, header, htmlToMarkdown } from "../../scripts/llm-export.mjs";
// @ts-expect-error JS-Modul ohne Typen
import { findBrokenLinks } from "../../scripts/postbuild.mjs";

async function entries() {
  const root = makeRoot(
    {
      "blog/test-a/index.md": post({
        image: "./bild.jpg",
        imageAlt: "Synthetisches Bild",
        tags: ["test"],
        category: "Test",
        author: "Erika Beispiel",
      }),
      "blog/test-b/index.md": post({ author: "H2 invent" }),
      "tutorials/anleitung/index.md": post(),
      "temp/impressum/index.md":
        fm({ title: "Impressum", description: DESC, date: "2026-01-01", url: "/impressum", footer: true }) + "x",
      "temp/ueber-uns/index.md":
        fm({ title: "Über uns", description: DESC, date: "2026-01-01", url: "/ueber-uns" }) + "x",
      "protect/gruppe/pages/start/index.md":
        fm({ title: "Intern", description: DESC, date: "2026-01-01", robots: "noindex" }) + "geheim",
    },
    {
      "blog/test-a/bild.jpg": {
        src: "/content/blog/test-a/bild.webp",
        width: 800,
        height: 400,
        og: "/content/blog/test-a/bild-og.jpg",
      },
    },
  );
  return loadAll(root, "2026-06-01");
}

describe("robotsTxt", () => {
  it("sperrt geschützte Bereiche in jeder Gruppe und nennt Sitemap und llms.txt", () => {
    const txt = robotsTxt({ allowTraining: true, siteUrl: "https://beispiel.test" });
    expect(txt.match(/Disallow: \/protect\//g)).toHaveLength(3);
    expect(txt).toContain("Sitemap: https://beispiel.test/sitemap.xml");
    expect(txt).toContain("https://beispiel.test/llms.txt");
    expect(txt).toContain("User-agent: OAI-SearchBot");
  });
  it("kann Trainings-Crawler ausschließen", () => {
    const txt = robotsTxt({ allowTraining: false });
    const group = txt.slice(txt.indexOf(`User-agent: ${AI_TRAINING_AGENTS[0]}`));
    expect(group).toMatch(/meta-externalagent\nDisallow: \/\n/);
  });
});

describe("Metadaten", () => {
  it("setzt Canonical, hreflang, Markdown-Alternative und Open Graph", () => {
    const m = pageMetadata({ title: "Seite", description: "Text", path: "/seite/" });
    expect(m.alternates?.canonical).toBe("/seite/");
    expect(m.alternates?.languages).toEqual({ "de-DE": "/seite/", "x-default": "/seite/" });
    expect(m.alternates?.types).toHaveProperty("text/markdown", "/seite/index.md");
    expect(JSON.stringify(m.openGraph)).toContain(`${SITE.url}/seite/`);
    expect(m.robots).toBeUndefined();
  });
  it("noindex ohne Markdown-Alternative", () => {
    const m = pageMetadata({ description: "x", path: "/p/", noindex: true });
    expect(m.robots).toMatchObject({ index: false });
    expect(m.alternates?.types).not.toHaveProperty("text/markdown");
  });
  it("Artikel bekommen Bild, Datum und Schlagwörter", async () => {
    const e = (await entries()).find((x) => x.slug === "test-a")!;
    const m = entryMetadata(e);
    const og = m.openGraph as Record<string, unknown>;
    expect(og.type).toBe("article");
    expect(og.tags).toEqual(["test"]);
    expect(entryImage(e).url).toBe(`${SITE.url}/content/blog/test-a/bild-og.jpg`);
    expect(entryImage((await entries()).find((x) => x.slug === "test-b")!)).toEqual(defaultImage());
    expect(assetImage("gibt-es-nicht", "x")).toEqual(defaultImage());
  });
});

describe("JSON-LD", () => {
  it("baut einen verknüpften Graphen", async () => {
    const all = await entries();
    const a = all.find((x) => x.slug === "test-a")!;
    const b = all.find((x) => x.slug === "test-b")!;
    const t = all.find((x) => x.section === "tutorials")!;
    const g = graph(
      organizationNode(),
      websiteNode(),
      webPageNode({
        path: a.href,
        name: a.title,
        description: a.description,
        crumbs: [{ name: "Start", path: "/" }],
        published: a.date,
      }),
      breadcrumbNode(a.href, [{ name: "Start", path: "/" }]),
      itemListNode(
        "/blog/",
        all.filter((x) => x.section === "blog"),
      ),
    );
    const json = JSON.parse(ldJson(g));
    expect(json["@graph"]).toHaveLength(5);
    expect(articleNode(a)).toMatchObject({
      "@type": "BlogPosting",
      author: { "@type": "Person", name: "Erika Beispiel" },
    });
    expect(articleNode(b).author).toEqual({ "@id": `${SITE.url}/#organization` });
    expect(articleNode(t)["@type"]).toBe("TechArticle");
  });
  it("maskiert spitze Klammern gegen Ausbruch aus dem Skript-Tag", () => {
    expect(ldJson({ x: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
  it("abs macht Pfade absolut und lässt URLs stehen", () => {
    expect(abs("/a/")).toBe(`${SITE.url}/a/`);
    expect(abs("a")).toBe(`${SITE.url}/a`);
    expect(abs("https://example.org/x")).toBe("https://example.org/x");
  });
});

describe("llms.txt", () => {
  it("listet öffentliche Seiten mit Markdown-Links, nicht /protect", async () => {
    const txt = llmsTxt(await entries(), "https://beispiel.test");
    expect(txt).toMatch(/^# /);
    expect(txt).toContain("](https://beispiel.test/blog/test-a/index.md)");
    expect(txt).toContain("](https://beispiel.test/ueber-uns/index.md)");
    expect(txt).toContain("## Optional");
    expect(txt).toContain("https://beispiel.test/impressum/index.md");
    expect(txt).not.toContain("/protect/");
    expect(txt).not.toContain("geheim");
  });
});

describe("Markdown-Export", () => {
  const images = { "blog/x/a.png": { src: "/content/blog/x/a.webp" } };
  it("macht Bilder und interne Links absolut", () => {
    const md = absolutize("![Alt](./a.png) ![B](fehlt.png) [Link](/kontakt/) [Ext](https://example.org/)", {
      siteUrl: "https://beispiel.test",
      dir: "blog/x",
      images,
    });
    expect(md).toContain("](https://beispiel.test/content/blog/x/a.webp)");
    expect(md).toContain("![B](fehlt.png)");
    expect(md).toContain("](https://beispiel.test/kontakt/)");
    expect(md).toContain("](https://example.org/)");
  });
  it("schreibt Kopfdaten und Titelbild", () => {
    const raw = post({ image: "./a.png", imageAlt: "Titelbild", updated: "2026-02-01", author: "H2 invent" }, "Text");
    const { md } = contentToMarkdown(raw, {
      href: "/blog/x/",
      dir: "blog/x",
      images,
      siteUrl: "https://beispiel.test",
    });
    expect(md).toMatch(/^# Testbeitrag\n\n> /);
    expect(md).toContain("- Adresse: https://beispiel.test/blog/x/");
    expect(md).toContain("- Aktualisiert: 2026-02-01");
    expect(md).not.toContain("- Autor:");
    expect(md).toContain("![Titelbild](https://beispiel.test/content/blog/x/a.webp)");
    expect(header({ title: "T", description: "D", url: "u", author: "Erika Beispiel" })).toContain(
      "- Autor: Erika Beispiel",
    );
  });
  it("wandelt HTML ohne Dekoration um", () => {
    const html = `<title>Seite &amp; Co</title><meta name="description" content="Beschreibung"/><main>
      <nav aria-label="Brotkrumen"><a href="/">Start</a></nav>
      <h1>Überschrift</h1><p>Absatz mit <a href="/blog/">Link</a> und <a href="tel:+49">Telefon</a>.</p>
      <a href="#kontakt" class="btn">Sprung</a>
      <a href="/karte/"><h3>Karte</h3><img src="/a.webp" alt="Bild"/><p>Text</p></a>
      <a href="/#kontakt"><h3>Kachel</h3><span class="more">Mehr erfahren</span></a>
      <dl><div><dt>Lizenz</dt><dd>Open Source</dd></div></dl>
      <div class="track"><img src="/l1.webp" alt="Kunde A"/><span aria-hidden="true"><img src="/l1.webp" alt=""/></span></div>
      <svg><text>weg</text></svg><div data-llm-skip>Chat</div><img src="/deko.webp" alt=""/></main>`;
    const md = htmlToMarkdown(html, { siteUrl: "https://beispiel.test", href: "/s/" });
    expect(md).toMatch(/^# Seite & Co/);
    expect(md).toContain("[Link](https://beispiel.test/blog/)");
    expect(md).toContain("und Telefon.");
    expect(md).toContain("### Karte");
    expect(md).toContain("Link: https://beispiel.test/karte/");
    expect(md).toContain("### Kachel");
    expect(md).toContain("- **Lizenz**: Open Source");
    expect(md).toContain("Kunden und Mitgliedschaften: Kunde A");
    for (const gone of ["Sprung", "Mehr erfahren", "weg", "Chat", "deko", "![Bild]", "Start"])
      expect(md).not.toContain(gone);
  });
});

describe("exportForLlms und findBrokenLinks", () => {
  it("schreibt index.md je Seite und llms-full.txt, ohne geschützte Seiten und Rechtstexte im Volltext", async () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "out-"));
    const content = makeRoot({
      "blog/a/index.md": post({}, "Inhalt A [weiter](/b/)"),
      "temp/impressum/index.md":
        fm({ title: "Impressum", description: DESC, date: "2026-01-01", url: "/impressum" }) + "Recht",
      "temp/alt/index.md": fm({ title: "Alt", description: DESC, date: "2026-01-01", url: "/alt" }) + "abgelaufen",
    });
    const page = (p: string, body: string) => {
      fs.mkdirSync(path.join(out, p), { recursive: true });
      fs.writeFileSync(path.join(out, p, "index.html"), body);
    };
    page("", '<title>Start</title><main><h1>Start</h1><a href="/blog/a/">A</a><a href="/fehlt/">kaputt</a></main>');
    page("blog/a", "<main>A</main>");
    page("impressum", "<main>Impressum</main>");
    page("protect/g", "<main>geheim</main>");
    const { pages } = await exportForLlms({ out, content, siteUrl: "https://beispiel.test" });
    expect(pages.sort()).toEqual(["/", "/blog/a/", "/impressum/"]);
    expect(fs.readFileSync(path.join(out, "blog/a/index.md"), "utf8")).toContain("[weiter](https://beispiel.test/b/)");
    const full = fs.readFileSync(path.join(out, "llms-full.txt"), "utf8");
    expect(full).toContain("Inhalt A");
    expect(full).not.toContain("Recht");
    expect(full).not.toContain("geheim");
    expect(full.indexOf("# Start")).toBeLessThan(full.indexOf("# Testbeitrag"));
    const broken = await findBrokenLinks(out, "https://beispiel.test");
    expect(broken).toEqual(["index.html: Link auf /fehlt/ führt ins Leere"]);
  });

  it("übernimmt den Hintergrund aus <template data-llm-context> nur ins Markdown", () => {
    const html = `<title>T</title><meta name="description" content="D"/><main><h1>Seite</h1><p>Sichtbar.</p>
      <template data-llm-context=""><p>Nur für Sprachmodelle &amp; Export.</p><p>Zweiter Absatz.</p></template></main>`;
    const md = htmlToMarkdown(html, { siteUrl: "https://beispiel.test", href: "/s/" });
    expect(md).toContain("Sichtbar.");
    expect(md).toMatch(/## Hintergrund\n\nNur für Sprachmodelle & Export\.\n\nZweiter Absatz\.\n$/);
    expect(md.match(/Nur für Sprachmodelle/g)).toHaveLength(1);
  });

  it("dekodiert Zeichen im Titel genau einmal", () => {
    const html = "<title>A &amp; B &amp;lt;C&amp;gt; &lt;D&gt;</title><main><p>Text</p></main>";
    const md = htmlToMarkdown(html, { siteUrl: "https://beispiel.test", href: "/s/" });
    expect(md).toMatch(/^# A & B &lt;C&gt; <D>/);
  });
});
