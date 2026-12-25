import { describe, expect, it } from "vitest";
import { ContentError, renderMarkdown } from "@/lib/markdown";

const opts = {
  file: "blog/x/index.md",
  dir: "blog/x",
  images: {
    "blog/x/a.png": {
      src: "/content/blog/x/a.webp",
      width: 800,
      height: 400,
      srcset: "/content/blog/x/a-480.webp 480w",
    },
  },
};

describe("renderMarkdown", () => {
  it("rendert GFM, Überschriften-IDs und Inhaltsverzeichnis", async () => {
    const r = await renderMarkdown(
      "## Erster Teil\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n## Zweiter Teil\n\nText",
      opts,
    );
    expect(r.html).toContain('<h2 id="erster-teil">');
    expect(r.html).toContain("<table>");
    expect(r.toc).toEqual([
      { id: "erster-teil", text: "Erster Teil" },
      { id: "zweiter-teil", text: "Zweiter Teil" },
    ]);
    expect(r.readingMinutes).toBeGreaterThanOrEqual(1);
  });
  it("schreibt lokale Bilder um", async () => {
    const r = await renderMarkdown("![Diagramm](./a.png)", opts);
    expect(r.html).toContain('src="/content/blog/x/a.webp"');
    expect(r.html).toContain('width="800"');
    expect(r.html).toContain("srcset=");
    expect(r.html).toContain('loading="lazy"');
  });
  it("wirft bei fehlendem Bild", async () => {
    await expect(renderMarkdown("![x](./fehlt.png)", opts)).rejects.toThrow(/Bild fehlt/);
  });
  it("wirft bei externem Bild", async () => {
    await expect(renderMarkdown("![x](https://example.org/a.png)", opts)).rejects.toBeInstanceOf(ContentError);
  });
  it("wirft bei fehlendem Alt-Text", async () => {
    await expect(renderMarkdown("![](./a.png)", opts)).rejects.toThrow(/Alt-Text/);
  });
  it("versieht externe Links mit rel", async () => {
    const r = await renderMarkdown("[MDN](https://developer.mozilla.org/)", opts);
    expect(r.html).toMatch(/rel="noopener noreferrer"/);
  });
  it("lässt rohes HTML nicht durch", async () => {
    const r = await renderMarkdown("<script>alert(1)</script>\n\nText", opts);
    expect(r.html).not.toContain("<script>");
  });
});

describe("Überschriften aus Markdown", () => {
  const levels = async (md: string) =>
    [...(await renderMarkdown(md, opts)).html.matchAll(/<h([1-6])/g)].map((m) => Number(m[1]));
  it("höchste Ebene wird h2, Sprünge werden geschlossen", async () => {
    expect(await levels("### A\n\n##### B\n\n### C\n\n#### D")).toEqual([2, 3, 2, 3]);
  });
  it("h1 im Text wird h2, die Seite setzt die H1", async () => {
    expect(await levels("# A\n\n## B\n\n# C")).toEqual([2, 3, 2]);
  });
  it("saubere Struktur bleibt unverändert", async () => {
    expect(await levels("## A\n\n### B\n\n## C")).toEqual([2, 3, 2]);
  });

  it("bindet Formulare per ```form ein und bricht bei unbekannter ID ab", async () => {
    const forms = { theme: { title: "Ihr Meetling-Theme" } };
    const r = await renderMarkdown("Text\n\n```form\nid: theme\n```\n\nDanach", {
      file: "temp/x/index.md",
      dir: "temp/x",
      images: {},
      forms,
    });
    expect(r.forms).toEqual(["theme"]);
    expect(r.html).toMatch(/<div data-form="theme" class="form-embed"><p>Formular: Ihr Meetling-Theme\./);
    expect(r.html).not.toContain("<pre>");
    const kurz = await renderMarkdown("```form\ntheme\n```", { file: "f", dir: "d", images: {}, forms });
    expect(kurz.forms).toEqual(["theme"]);
    await expect(renderMarkdown("```form\nid: fehlt\n```", { file: "f", dir: "d", images: {}, forms })).rejects.toThrow(
      /Formular "fehlt" nicht gefunden/,
    );
    // Normale Code-Blöcke bleiben Code
    const code = await renderMarkdown("```yaml\nid: theme\n```", { file: "f", dir: "d", images: {}, forms });
    expect(code.forms).toEqual([]);
  });
});
