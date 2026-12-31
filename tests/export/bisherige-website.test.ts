// Schutz vor Ranking-Verlust beim Umzug von der bisherigen Website (REDAXO, Stand 2026-12-31):
// 1. Jede bisherige Adresse führt per 301 direkt auf eine vorhandene Seite oder ist weiter vorhanden.
// 2. Die Suchbegriffe der bisherigen Seiten stehen sichtbar auf der neuen Seite.
import fs from "node:fs";
import path from "node:path";
import { parse } from "node-html-parser";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT = path.join(ROOT, "out");
const conf = fs.readFileSync(path.join(ROOT, "docker/nginx.conf"), "utf8");

/** Weiterleitungen aus nginx.conf: exakte vor regulären Adressen, wie nginx sie auswertet */
const redirects = [...conf.matchAll(/location (=|~) (\S+) \{ return 301 (\S+); \}/g)].map(([, op, from, to]) => ({
  exact: op === "=",
  from: from!,
  to: to!,
}));
function target(url: string): string {
  const hit =
    redirects.find((r) => r.exact && r.from === url) ?? redirects.find((r) => !r.exact && new RegExp(r.from).test(url));
  if (!hit) return url;
  const m = hit.exact ? null : url.match(new RegExp(hit.from));
  return hit.to.replace(/\$(\d)/g, (_, i: string) => m?.[Number(i)] ?? "");
}
const exists = (url: string) => fs.existsSync(path.join(OUT, url, url.endsWith("/") ? "index.html" : ""));

/** Seiten aus dem Code: unabhängig vom Content-Repo immer vorhanden */
const CODE_PAGES = {
  "/": "/",
  "/produkte/": "/loesungen/",
  "/produkte/meetling/": "/loesungen/meetling/",
  "/produkte/unsere-schulkindbetreuung/": "/loesungen/skib/",
  "/dienstleistungen/": "/loesungen/",
  "/dienstleistungen/element-messenger/": "/loesungen/element-messenger/",
  "/dienstleistungen/nextcloud/": "/loesungen/nextcloud/",
  "/dienstleistungen/keycloak/": "/loesungen/keycloak/",
  "/dienstleistungen/hardened-kubernetes/": "/loesungen/hardened-kubernetes/",
  "/ueber-uns/": "/ueber-uns/",
  "/blog/": "/blog/",
};

/** Seiten aus dem Content-Repo (Sitemap und Footer der bisherigen Website) */
const CONTENT_PAGES = {
  "/faq/": "/faq/",
  "/faq/matrix-und-element/": "/faq/matrix-und-element/",
  ...Object.fromEntries(
    [
      "nachrichten-nicht-lesbar",
      "unterschied-sicherheitsphrase-und-sicherheitsschluessel",
      "sicherheitsphrase-in-elements-aendern",
      "matrix-schluesselsicherung-zuruecksetzen",
      "nachrichten-suchen",
    ].map((s) => [`/faq/matrix-und-element/${s}/`, `/tutorials/${s}/`]),
  ),
  ...Object.fromEntries(
    [
      "meetling-release-15",
      "meetling-release-14",
      "meetling-livekit-update-240",
      "meetling-auf-dem-univention-summit-2025",
      "livekit-update-private-chat-and-reactions",
      "meetling-release-100-mit-livekit",
      "fehler-in-element-version-11162",
      "teams-wird-kostenpflichtig",
      "kooperatives-projektmanagement",
      "ical-im-kalender",
      "rkw-kompetenzzentrum",
      "mobiles-arbeiten",
      "mdbootstrap-in-a-symfony-4",
      "csp-header-fuer-webseiten",
      "migrate-fos-user-to-keycloak-sso",
      "privat-git-repo-and-ansible-awx",
      "jitsi-meet-torture-load-test",
      "webseiten-redesign-optolution-gmbh",
    ].map((s) => [`/blog/${s}/`, `/blog/${s}/`]),
  ),
  "/kontakt/": "/kontakt/",
  "/impressum/": "/impressum/",
  "/datenschutzhinweis/": "/datenschutz/",
  "/pki-seite/": "/pki-seite/",
  "/agb/": "/agb/",
  "/agb-auftragsverarbeitung/": "/agb-auftragsverarbeitung/",
};
// Mit content-sample gibt es die Beiträge nicht: dann nur das Ziel der Weiterleitung prüfen
const realContent = exists("/blog/teams-wird-kostenpflichtig/");

/** Suchbegriffe je bisheriger Seite, die auf der neuen Seite sichtbar bleiben müssen */
const TERMS: Record<string, string[]> = {
  "/": ["Open Source", "Sichere Videokonferenz", "Audiokonferenz", "Dokumentenablage", "Kommunen", "Behörden", "Element Messenger", "Nextcloud", "Keycloak", "Hardened Kubernetes", "Jitsi Admin", "Schulkindbetreuung"], // prettier-ignore
  "/loesungen/": ["Open-Source", "souveräne Infrastruktur", "Benutzerverwaltung", "Videokonferenz", "Vendor-Lock-in", "Identity Provider", "hochverfügbar"], // prettier-ignore
  "/loesungen/meetling/": ["sichere Videokonferenz", "Terminumfragen", "Schulen", "Vereine", "deutschen Rechenzentren", "SaaS", "Browser", "Telefon", "Theme", "Preismodelle", "Freiberufler", "Stiftungen", "Single Sign-on", "Wartung", "Helpdesk"], // prettier-ignore
  "/loesungen/skib/": ["Digitale Verwaltung der Schulkindbetreuung", "Ganztagsbetreuung", "Online-Anmeldung", "Ranzenpost", "SEPA-Lastschrift", "Rechnungsstellung", "Rollenkonzept", "2-Faktor-Authentifizierung", "DSGVO-konform", "OWASP", "mehreren Sprachen"], // prettier-ignore
  "/loesungen/element-messenger/": ["interne Kommunikation", "Matrix-Protokoll", "Element Matrix Chat", "Ende-zu-Ende", "DSGVO-konform", "Datenhoheit", "Teams", "Slack", "WhatsApp Business", "Matrix Synapse", "Matrix Sydent", "Element Web Client", "Hochschulen und Universitäten", "Matrix-Server"], // prettier-ignore
  "/loesungen/nextcloud/": ["Kollaborationsplattform", "Nextcloud Talk", "Nextcloud Office", "Projektmanagement", "Umfragen", "Dokumentenspeicher", "OneDrive", "LDAP", "SAML", "Dateiaustausch", "Jitsi Meet", "Add-ons"], // prettier-ignore
  "/loesungen/keycloak/": ["digitale Souveränität", "Identity- und Access-Management", "OpenID Connect", "SAML", "Multi-Faktor-Authentifizierung", "Single Sign-on", "Rechteverwaltung", "Red Hat", "Benutzerverwaltung", "LDAP und Kerberos", "Vendor-Lock-in", "On-Premise"], // prettier-ignore
  "/loesungen/hardened-kubernetes/": ["höchsten Sicherheitsstandards", "RKE2", "CIS-Benchmark", "airgapped", "Kyverno", "BSI-Grundschutz", "kritische Infrastrukturen", "Kubernetes-Operator", "VS-konform", "SBOM", "Multi-Tenancy", "Policy-as-Code"], // prettier-ignore
  "/ueber-uns/": ["Seit 2019", "Sicherheitsexpertise", "Made in Germany", "Rüstungsindustrie", "Verschlusssachen", "Geheimschutz", "deutschen Rechenzentren", "Whiteboard"], // prettier-ignore
};

const page = (url: string) => parse(fs.readFileSync(path.join(OUT, url, "index.html"), "utf8"));
function visible(url: string): string {
  const main = page(url).querySelector("main")!;
  main.querySelectorAll("script, style, template").forEach((n) => n.remove());
  return main.text.replace(/\u00ad/g, "").replace(/\s+/g, " ").toLowerCase(); // prettier-ignore
}

describe("Umzug von der bisherigen Website", () => {
  it("jede bisherige Adresse führt in einem Schritt auf die passende Seite", () => {
    for (const [from, to] of Object.entries({ ...CODE_PAGES, ...CONTENT_PAGES })) {
      expect(target(from), from).toBe(to);
      expect(target(to), `Kette: ${from}`).toBe(to);
      if (from in CODE_PAGES || realContent) expect(exists(to), `Seite fehlt: ${to}`).toBe(true);
    }
  });

  it("Adressen ohne Schrägstrich leiten ohne Umweg auf dieselbe Seite", () => {
    for (const [from, to] of Object.entries({ ...CODE_PAGES, ...CONTENT_PAGES }))
      if (from !== to) expect(target(from.replace(/\/$/, "")), from).toBe(to);
  });

  it("Suchbegriffe der bisherigen Seiten stehen sichtbar auf der neuen Seite", () => {
    const missing = Object.entries(TERMS).flatMap(([url, terms]) => {
      const text = visible(url);
      return terms.filter((t) => !text.includes(t.toLowerCase())).map((t) => `${url}: ${t}`);
    });
    expect(missing).toEqual([]);
  });

  it("strukturierte Daten nennen den Standort mit Adresse und Koordinaten auf jeder Seite", () => {
    for (const url of Object.keys(TERMS)) {
      const ld = page(url)
        .querySelectorAll('script[type="application/ld+json"]')
        .flatMap((s) => (JSON.parse(s.text)["@graph"] ?? []) as Record<string, unknown>[]);
      expect(
        ld.find((n) => n["@type"] === "ProfessionalService"),
        url,
      ).toMatchObject({ address: { addressLocality: "Lörrach" }, geo: { "@type": "GeoCoordinates" } });
    }
  });
});
