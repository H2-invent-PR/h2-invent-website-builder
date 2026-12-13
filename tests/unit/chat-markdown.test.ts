import { describe, expect, it } from "vitest";
import { parseChatMarkdown, parseInline, safeHref } from "@/lib/chat-markdown";

describe("parseInline", () => {
  it("erkennt fett, kursiv, Code, durchgestrichen und Links", () => {
    expect(parseInline("**Meetling** ist _sicher_ und __offen__, `npm ci`, ~~alt~~ [Blog](/blog/)")).toEqual([
      { t: "b", c: [{ t: "text", v: "Meetling" }] },
      { t: "text", v: " ist " },
      { t: "i", c: [{ t: "text", v: "sicher" }] },
      { t: "text", v: " und " },
      { t: "b", c: [{ t: "text", v: "offen" }] },
      { t: "text", v: ", " },
      { t: "code", v: "npm ci" },
      { t: "text", v: ", " },
      { t: "s", c: [{ t: "text", v: "alt" }] },
      { t: "text", v: " " },
      { t: "a", href: "/blog/", c: [{ t: "text", v: "Blog" }] },
    ]);
  });
  it("verschachtelt fett und kursiv", () => {
    expect(parseInline("**sehr *wichtig***")).toEqual([
      {
        t: "b",
        c: [
          { t: "text", v: "sehr " },
          { t: "i", c: [{ t: "text", v: "wichtig" }] },
        ],
      },
    ]);
  });
  it("lässt snake_case, einzelne Sternchen und Escapes stehen", () => {
    expect(parseInline("MISTRAL_API_KEY und 2 * 3")).toEqual([{ t: "text", v: "MISTRAL_API_KEY und 2 * 3" }]);
    expect(parseInline("\\*kein Stern\\*")).toEqual([{ t: "text", v: "*kein Stern*" }]);
  });
  it("macht unsichere Links zu Text und übernimmt kein HTML", () => {
    expect(parseInline("[klick](javascript:alert(1))")).toEqual([
      { t: "text", v: "klick" },
      { t: "text", v: ")" },
    ]);
    expect(parseInline("<img src=x onerror=alert(1)>")).toEqual([{ t: "text", v: "<img src=x onerror=alert(1)>" }]);
    expect(safeHref("//boese.example")).toBeNull();
    expect(safeHref("https://meetling.de")).toBe("https://meetling.de");
    expect(safeHref("tel:+4976219515700")).toBe("tel:+4976219515700");
  });
});

describe("parseChatMarkdown", () => {
  it("zerlegt Überschriften, Absätze, Listen und Code", () => {
    const md =
      "### Was ich weiß:\n- **Meetling** ist eine Videokonferenz\n- läuft im Browser\n\n1. planen\n2. starten\n\nText\nZeile 2\n\n```\ndocker ps\n```\n---";
    const b = parseChatMarkdown(md);
    expect(b.map((x) => x.t)).toEqual(["h", "ul", "ol", "p", "pre"]);
    expect(b[1]).toMatchObject({
      t: "ul",
      items: [[{ t: "b" }, { t: "text" }], [{ t: "text", v: "läuft im Browser" }]],
    });
    expect(b[3]).toEqual({ t: "p", c: [{ t: "text", v: "Text" }, { t: "br" }, { t: "text", v: "Zeile 2" }] });
    expect(b[4]).toEqual({ t: "pre", v: "docker ps" });
  });
  it("hängt eingerückte Folgezeilen an den Listenpunkt und entfernt Zitatzeichen", () => {
    const b = parseChatMarkdown("- Punkt\n  weiter\n> Zitat");
    expect(b[0]).toEqual({ t: "ul", items: [[{ t: "text", v: "Punkt" }, { t: "br" }, { t: "text", v: "weiter" }]] });
    expect(b[1]).toEqual({ t: "p", c: [{ t: "text", v: "Zitat" }] });
  });
});
