import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const OUT = path.resolve("out");
const html = (p: string) => fs.readFileSync(path.join(OUT, p), "utf8");
const pages = (dir = OUT): string[] =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory() ? pages(path.join(dir, e.name)) : e.name.endsWith(".html") ? [path.join(dir, e.name)] : [],
    );

describe("statischer Export", () => {
  it("enthält die Kernseiten", () => {
    for (const p of [
      "index.html",
      "404.html",
      "blog/index.html",
      "tutorials/index.html",
      "loesungen/meetling/index.html",
      "sitemap.xml",
      "robots.txt",
      "rss.xml",
      "llms.txt",
      "search.json",
    ])
      expect(fs.existsSync(path.join(OUT, p)), p).toBe(true);
  });
  it("jede Seite hat CSP, lang=de und keine externen Skripte, Styles oder Fonts", () => {
    for (const f of pages()) {
      const h = fs.readFileSync(f, "utf8");
      expect(h, f).toContain('http-equiv="Content-Security-Policy"');
      expect(h, f).toContain('lang="de"');
      expect(h, f).not.toMatch(/<(script|link)[^>]+(src|href)="(https?:)?\/\/(?!h2-invent\.com\/)/);
      expect(h, f).not.toMatch(/<link[^>]+rel="(stylesheet|preload|modulepreload)"[^>]+href="(https?:)?\/\//);
      expect(h, f).not.toMatch(/fonts\.(googleapis|gstatic)/);
    }
  });
  it("sperrt /protect für Suchmaschinen", () => {
    expect(html("robots.txt")).toMatch(/Disallow: \/protect\//);
    expect(html("sitemap.xml")).not.toContain("/protect/");
    for (const f of pages(path.join(OUT, "protect"))) expect(fs.readFileSync(f, "utf8")).toMatch(/noindex/);
  });
  it("Suchindex enthält keine geschützten Seiten", () => {
    expect(html("search.json")).not.toContain("/protect/");
  });
  it("öffentliche Seiten haben Titel, Beschreibung und Canonical", () => {
    for (const f of pages()) {
      const h = fs.readFileSync(f, "utf8");
      expect(h, f).toMatch(/<title>[^<]+<\/title>/);
      expect(h, f).toContain('name="description"');
      if (!/noindex/.test(h)) expect(h, f).toContain('rel="canonical"');
    }
  });
  it("jedes ausführbare Inline-Skript ist per Hash in der CSP erlaubt", () => {
    for (const f of pages()) {
      const h = fs.readFileSync(f, "utf8");
      const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(h)?.[1] ?? "";
      for (const m of h.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
        const [, attrs, body] = m;
        if (!body || /type="application\/(ld\+)?json"/.test(attrs ?? "")) continue;
        const hash = createHash("sha256").update(body).digest("base64");
        expect(csp, f).toContain(`'sha256-${hash}'`);
      }
    }
  });
  it("robots.txt verweist auf Sitemap und llms.txt, llms-full.txt existiert", () => {
    expect(html("robots.txt")).toMatch(/^Sitemap: https:\/\/.+\/sitemap\.xml$/m);
    expect(html("robots.txt")).toContain("/llms.txt");
    expect(html("llms.txt")).toMatch(/^# /);
    expect(fs.statSync(path.join(OUT, "llms-full.txt")).size).toBeGreaterThan(1000);
    expect(html("llms-full.txt")).not.toContain("/protect/");
  });
  it("jede öffentliche Seite hat eine Markdown-Fassung, og:image und gültiges JSON-LD", () => {
    for (const f of pages()) {
      const h = fs.readFileSync(f, "utf8");
      if (/noindex/.test(h) || f.endsWith("404.html") || f.includes(`${path.sep}_not-found`)) continue;
      const md = h.match(/<link rel="alternate" type="text\/markdown" href="https?:\/\/[^/]+([^"]+)"/);
      expect(md, f).not.toBeNull();
      expect(fs.existsSync(path.join(OUT, md![1]!)), `${f}: ${md![1]}`).toBe(true);
      expect(h, f).toMatch(/<meta property="og:image" content="https:\/\//);
      const ld = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)];
      expect(ld.length, f).toBeGreaterThanOrEqual(2);
      for (const b of ld) expect(() => JSON.parse(b[1]!), f).not.toThrow();
    }
  });
  it("jedes Bild hat alt, width und height", () => {
    for (const f of pages())
      for (const img of fs.readFileSync(f, "utf8").match(/<img\b[^>]*>/g) ?? [])
        for (const a of ["alt=", "width=", "height="]) expect(img, `${f}: ${a}`).toContain(a);
  });
});
