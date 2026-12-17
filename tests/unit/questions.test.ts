import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { answerText, faqPageNode } from "@/lib/questions";
import { llmsTxt } from "@/lib/llms";
import { SOLUTIONS } from "@/lib/solutions";

describe("Fragen und Antworten", () => {
  it("baut einen gültigen FAQPage-Knoten mit text (nicht @text)", () => {
    const n = faqPageNode("https://beispiel.test/s/", [{ q: "Was ist X?", a: "X ist Y." }]);
    expect(n).toMatchObject({
      "@type": "FAQPage",
      mainEntity: [
        { "@type": "Question", name: "Was ist X?", acceptedAnswer: { "@type": "Answer", text: "X ist Y." } },
      ],
    });
    expect(JSON.stringify(n)).not.toContain("@text");
  });
  it("hängt Aufzählungen an den Antworttext an", () => {
    expect(answerText({ q: "?", a: "Funktionen:", list: ["Eins", "Zwei."] })).toBe("Funktionen: Eins. Zwei.");
  });
  it("Fragen enden mit Fragezeichen, Antworten sind nicht leer", () => {
    for (const s of SOLUTIONS)
      for (const x of s.questions ?? []) {
        expect(x.q.endsWith("?"), x.q).toBe(true);
        expect(x.a.length, x.q).toBeGreaterThan(20);
      }
  });
});

describe("llms.txt", () => {
  it("beginnt mit Kurzfakten und beschreibt die Meetling Suite", () => {
    const txt = llmsTxt([], "https://beispiel.test");
    expect(txt).toContain("## Kurzfakten");
    expect(txt).toContain("https://app.meetling.de/m/<konferenzname>");
    expect(txt).toMatch(
      /\[Meetling Suite\]\(https:\/\/beispiel\.test\/loesungen\/meetling\/index\.md\): Meetling Suite: /,
    );
  });
});

describe("nginx Basic Auth", () => {
  const conf = fs.readFileSync(path.resolve(import.meta.dirname, "../../docker/nginx.conf"), "utf8");
  const script = fs.readFileSync(path.resolve(import.meta.dirname, "../../docker/05-basic-auth.envsh"), "utf8");
  it("schützt den Server, lässt /healthz offen und gibt Zugangsdaten nicht weiter", () => {
    expect(conf).toContain('auth_basic "${BASIC_AUTH}";');
    expect(conf).toMatch(/location = \/healthz \{\s*auth_basic off;/);
    expect(conf.match(/proxy_set_header Authorization "";/g)?.length).toBeGreaterThanOrEqual(3);
  });
  it("komprimiert auch hinter einem Proxy", () => {
    expect(conf).toContain("gzip_proxied any;");
  });
  it("startet nicht mit halber Konfiguration und speichert nur einen Hash", () => {
    expect(script).toContain("müssen beide gesetzt sein");
    expect(script).toContain("mkpasswd -m sha512");
    expect(script).toContain("unset _auth_dir _auth_hash BASIC_AUTH_PASSWORD");
  });
});
