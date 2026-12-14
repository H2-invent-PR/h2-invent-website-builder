import type { Entry } from "./content";
import { PRODUCTS, SERVICES, SITE } from "../site.config";
import { SOLUTIONS, solutionPath } from "./solutions";

const LEGAL = /^\/(impressum|datenschutz|agb[^/]*|pki-seite)\/$/;
const COMPANY = ["/kontakt/", "/faq/", "/faq/matrix-und-element/"];
// Beschreibungen der gestalteten Lösungsseiten (keine Einträge aus dem Content-Repo)
const SOLUTION_TEXT = new Map(SOLUTIONS.map((x) => [solutionPath(x.slug), x.description]));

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

## Unternehmen

${[link("Startseite", "/", SITE.description), link("Über uns", "/ueber-uns/", "Seit 2019 sichere, offene IT-Lösungen für Mittelstand, Kommunen und Behörden, aus Lörrach"), link("Technologien", "/ueber-uns/technologien/", "Tech-Stack für Entwicklung und Betrieb"), link("Lösungen", "/loesungen/", "Produkte und Dienstleistungen im Überblick"), link("Karriere", "/karriere/", `Offene Stellen auf Workwise (${SITE.jobsUrl}), Bewerbung an ${SITE.jobsEmail}`), ...company].join("\n")}

## Produkte

${products.join("\n")}

## Dienstleistungen

${services.join("\n")}

## Blog

${section("blog")}

## Tutorials

${section("tutorials")}

## Optional

${[...legal, `- [RSS-Feed](${siteUrl}/rss.xml): Blog und Tutorials`, `- [Sitemap](${siteUrl}/sitemap.xml)`, `- [Statusseite der H2-Cloud](${SITE.statusUrl})`].join("\n")}
`;
}
