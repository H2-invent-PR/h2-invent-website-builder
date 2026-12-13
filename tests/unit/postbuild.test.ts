import { describe, expect, it } from "vitest";
// @ts-expect-error JS-Modul ohne Typen
import { findExternal, hardenHtml } from "../../scripts/postbuild.mjs";

describe("hardenHtml", () => {
  it("setzt CSP mit Hash je Inline-Skript, ohne unsafe-inline für Skripte", async () => {
    const html = await hardenHtml(
      '<html><head><script>a()</script><script type="application/ld+json">{}</script><script src="/x.js"></script></head></html>',
    );
    const csp = html.match(/content="([^"]+)"/)?.[1] ?? "";
    expect(csp).toMatch(/script-src 'self' 'sha256-[A-Za-z0-9+/=]+'$|script-src 'self' 'sha256-[A-Za-z0-9+/=]+';/);
    expect(csp.match(/sha256-/g)).toHaveLength(1);
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(csp).toContain("object-src 'none'");
  });
});

describe("findExternal", () => {
  it("findet externe Skripte, Styles, Bilder und Google Fonts", () => {
    expect(findExternal('<script src="https://cdn.example.org/a.js"></script>', "a.html")).toHaveLength(1);
    expect(findExternal('<link rel="stylesheet" href="//cdn.example.org/a.css">', "a.html")).toHaveLength(1);
    expect(findExternal('<img src="https://example.org/a.png">', "a.html")).toHaveLength(1);
    expect(
      findExternal("<style>@font-face{src:url(https://fonts.gstatic.com/x.woff2)}</style>", "a.html").length,
    ).toBeGreaterThan(0);
  });
  it("erlaubt lokale Ressourcen und normale Links", () => {
    expect(
      findExternal(
        '<script src="/_next/a.js"></script><a href="https://example.org/">x</a><img src="/img/a.webp">',
        "a.html",
      ),
    ).toEqual([]);
  });
});
