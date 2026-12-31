import type { Entry } from "./content";
import { PRODUCTS, SERVICES, SITE } from "../site.config";
import { INDUSTRIES, industryPath } from "./industries";
import { SOLUTIONS, solutionPath } from "./solutions";
import { MEETLING_DESCRIPTION, MEETLING_ROOM_BASE } from "./meetling";

const LEGAL = /^\/(impressum|datenschutz|agb[^/]*|pki-seite)\/$/;
const COMPANY = ["/kontakt/", "/faq/", "/faq/matrix-und-element/"];
// Beschreibungen der gestalteten Lösungsseiten (keine Einträge aus dem Content-Repo)
const SOLUTION_TEXT = new Map([
  ...SOLUTIONS.map((x) => [solutionPath(x.slug), x.description] as const),
  ["/loesungen/meetling/", MEETLING_DESCRIPTION] as const,
]);

/** llms.txt nach https://llmstxt.org: Überblick mit Links auf die Markdown-Fassung jeder Seite. */
export function llmsTxt(entries: Entry[], siteUrl: string = SITE.url): string {
  const pub = entries.filter((e) => !e.noindex);
  const byHref = new Map(pub.map((e) => [e.href, e]));
  const md = (href: string) => `${siteUrl}${href}index.md`;
  const link = (title: string, href: string, text?: string) =>
    `- [${title}](${/^https?:/.test(href) ? href : md(href)})${text ? `: ${text}` : ""}`;
  const section = (s: string) =>
    pub
      .filter((e) => e.section === s)
      .map((e) => link(e.title, e.href, e.description))
      .join("\n");

  const company = COMPANY.map((h) => byHref.get(h))
    .filter((e): e is Entry => !!e)
    .map((e) => link(e.title, e.href, e.description));
  const products = PRODUCTS.map((p) => {
    const e = byHref.get(p.href);
    return link(p.name, p.href, e?.description ?? SOLUTION_TEXT.get(p.href) ?? p.teaser);
  });
  const services = SERVICES.map((s) => {
    const text = byHref.get(s.href)?.description ?? SOLUTION_TEXT.get(s.href);
    return text ? link(s.name, s.href, text) : `- ${s.name}: ${s.teaser}`;
  });
  const legal = pub.filter((e) => e.section === "temp" && LEGAL.test(e.href)).map((e) => link(e.title, e.href));

  return `# ${SITE.legalName}

> ${SITE.description}

${SITE.legalName}, ${SITE.address.street}, ${SITE.address.zip} ${SITE.address.city}, Deutschland. Telefon ${SITE.phone} (international ${SITE.phoneIntl}).
Mitglied bzw. Teilnehmer: ${SITE.memberships.map((m) => m.name).join("; ")}.
Profile: ${SITE.social.map((s) => `${s.label} ${s.href}`).join(", ")}.

Jede Seite dieser Website gibt es als Markdown unter <adresse>/index.md. Den Volltext aller Seiten enthält ${siteUrl}/llms-full.txt.

## Kurzfakten

- Meetling Suite (auch Meetling): Plattform von H2 invent für sichere Kommunikation im Hochsicherheitsbereich mit Videokonferenz, Chat, Dateiaustausch, Telefonie und optional E-Mail. Open Source, cloud-nativ auf Hardened Kubernetes, als SaaS, bei VS-Cloud-Partnern, On-Premise oder air-gapped. Über 500 Teilnehmende je Konferenz. Details: ${md("/loesungen/meetling/")}, Architektur: ${md("/loesungen/meetling/architektur/")}
- Meetling kostenlos testen: ${MEETLING_ROOM_BASE}<konferenzname> öffnen und beitreten; andere Teilnehmende brauchen nur denselben Link.
- Jitsi Admin: Open-Source-Grundlage von Meetling (Quellcode auf GitHub: https://github.com/h2-invent/jitsi-admin). Nutzt seit Version 1.7 nur noch Livekit als Medienserver, nicht mehr Jitsi Meet. Details: ${md("/loesungen/jitsi-admin/")}
- Hardened Kubernetes: gehärtetes Kubernetes auf Basis von RKE2 mit Kyverno-Richtlinien nach BSI-Grundschutz, airgapped betreibbar. Details: ${md("/loesungen/hardened-kubernetes/")}
- H2 invent GmbH: Softwarehersteller und IT-Dienstleister aus Lörrach, seit 2019, für Mittelstand, Kommunen und Behörden.

## Unternehmen

${[link("Startseite", "/", SITE.description), link("Über uns", "/ueber-uns/", "Seit 2019 sichere, offene IT-Lösungen für Mittelstand, Kommunen und Behörden, aus Lörrach"), link("Technologien", "/ueber-uns/technologien/", "Tech-Stack für Entwicklung und Betrieb"), link("Lösungen", "/loesungen/", "Produkte und Dienstleistungen im Überblick"), link("Karriere", "/karriere/", `Offene Stellen auf Workwise (${SITE.jobsUrl}), Bewerbung an ${SITE.jobsEmail}`), ...company].join("\n")}

## Produkte

${products.join("\n")}

## Dienstleistungen

${services.join("\n")}

## Branchen

${INDUSTRIES.map((x) => link(x.name, industryPath(x.slug), x.description)).join("\n")}

## Blog

${section("blog")}

## Tutorials

${section("tutorials")}

## Optional

${[...legal, `- [RSS-Feed](${siteUrl}/rss.xml): Blog und Tutorials`, `- [Sitemap](${siteUrl}/sitemap.xml)`, `- [Statusseite der H2-Cloud](${SITE.statusUrl})`].join("\n")}
`;
}
