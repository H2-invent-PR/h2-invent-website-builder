import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, graph, ID, pageMetadata, webPageNode } from "@/lib/seo";

const PATH = "/ueber-uns/technologien/";
const TITLE = "Technologien und Tech-Stack von H2 invent";
const DESCRIPTION =
  "Womit H2 invent entwickelt und betreibt: Docker, Kubernetes, RKE2, Debian und Red Hat im Betrieb, PHP, Symfony, Go, Node.js, React und JavaScript in der Entwicklung.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

type Tech = { name: string; text: string; href?: string };

// Allgemeine Beschreibung je Technologie; Bezüge zu H2 nur, wo sie auf der Website belegt sind
const GROUPS: { id: string; title: string; lead: string; items: Tech[] }[] = [
  {
    id: "betrieb",
    title: "Betrieb und Infrastruktur",
    lead: "Unsere Dienste laufen in Containern auf Kubernetes, in deutschen Rechenzentren oder bei unseren Kunden vor Ort.",
    items: [
      { name: "Docker", text: "Jede Anwendung als Container-Image: gleich gebaut für Entwicklung, Test und Betrieb." },
      {
        name: "Kubernetes",
        text: "Orchestriert die Container, verteilt Last und hält Dienste verfügbar.",
        href: "/loesungen/hardened-kubernetes/",
      },
      {
        name: "RKE2",
        text: "CIS-gehärtete Kubernetes-Distribution, Basis unseres Hardened Kubernetes, auch airgapped.",
        href: "/loesungen/hardened-kubernetes/",
      },
      { name: "Debian", text: "Stabile, freie Linux-Distribution für Server und Container-Images." },
      { name: "Red Hat", text: "Red Hat Enterprise Linux für Umgebungen, die eine Enterprise-Distribution verlangen." },
    ],
  },
  {
    id: "entwicklung",
    title: "Entwicklung",
    lead: "Unsere eigenen Produkte und Erweiterungen entwickeln wir als Open Source mit bewährten Sprachen und Frameworks.",
    items: [
      { name: "PHP", text: "Serverseitige Sprache unserer Webanwendungen." },
      {
        name: "Symfony",
        text: "PHP-Framework für robuste Webanwendungen, etwa Jitsi Admin.",
        href: "/loesungen/jitsi-admin/",
      },
      { name: "Go", text: "Kompilierte Sprache für schnelle, schlanke Dienste und Kubernetes-Werkzeuge." },
      { name: "Node.js", text: "JavaScript auf dem Server, für Werkzeuge, Build-Prozesse und kleine Dienste." },
      { name: "React", text: "Bibliothek für interaktive Oberflächen. Auch diese Website ist mit React gebaut." },
      { name: "JavaScript", text: "Die Sprache des Browsers, für alles, was Nutzende direkt sehen und bedienen." },
    ],
  },
  {
    id: "plattform",
    title: "Plattform-Dienste",
    lead: "Darauf bauen unsere Lösungen auf. Wir installieren, betreiben und erweitern sie für unsere Kunden.",
    items: [
      {
        name: "Keycloak",
        text: "Zentrale Anmeldung mit Single Sign-on über OpenID Connect und SAML.",
        href: "/loesungen/keycloak/",
      },
      {
        name: "Matrix und Element",
        text: "Ende-zu-Ende-verschlüsselter Chat auf eigenem Server.",
        href: "/loesungen/element-messenger/",
      },
      {
        name: "Nextcloud",
        text: "Dateien, Office und Zusammenarbeit in einer selbst betriebenen Plattform.",
        href: "/loesungen/nextcloud/",
      },
      {
        name: "Livekit",
        text: "Medienserver für Videokonferenzen mit über 500 Teilnehmenden, Grundlage von Meetling und Jitsi Admin.",
        href: "/loesungen/meetling/",
      },
      {
        name: "Kyverno",
        text: "Richtlinien als Code, setzt Vorgaben nach BSI-Grundschutz im Cluster durch.",
        href: "/loesungen/hardened-kubernetes/",
      },
    ],
  },
];

export default function Page() {
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Über uns", path: "/ueber-uns/" },
    { name: "Technologien", path: PATH },
  ];
  const ld = graph(
    webPageNode({
      path: PATH,
      name: TITLE,
      description: DESCRIPTION,
      crumbs,
      extra: {
        about: { "@id": ID.org },
        mentions: GROUPS.flatMap((g) => g.items.map((t) => ({ "@type": "Thing", name: t.name }))),
      },
    }),
    breadcrumbNode(PATH, crumbs),
  );
  return (
    <>
      <JsonLd data={ld} />
      <nav aria-label="Brotkrumen" className="wrap pt-6 text-sm text-ink-2">
        <Link className="ul" href="/">
          Start
        </Link>{" "}
        <span aria-hidden>/</span>{" "}
        <Link className="ul" href="/ueber-uns/">
          Über uns
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-ink">Technologien</span>
      </nav>
      <header className="wrap pt-14">
        <div className="bar hx-bar" />
        <h1 className="hx-1 mt-6 max-w-[900px] text-balance text-[clamp(40px,5vw,72px)] font-bold leading-[1.05]">
          Technologien
        </h1>
        <p className="hx-2 mt-6 max-w-[760px] text-xl leading-relaxed text-ink-2">
          Womit wir entwickeln und betreiben: Open-Source-Technologien, die wir kennen, beherrschen und seit Jahren im
          Hochsicherheitsumfeld einsetzen.
        </p>
        <ul className="hx-3 mt-8 flex flex-wrap gap-2.5" aria-label="Überblick">
          {GROUPS.flatMap((g) => g.items).map((t) => (
            <li key={t.name} className="border border-rule px-3 py-1.5 font-display text-sm font-semibold">
              {t.name}
            </li>
          ))}
        </ul>
      </header>

      {GROUPS.map((g, gi) => (
        <section
          key={g.id}
          id={g.id}
          aria-labelledby={`${g.id}-h`}
          className={gi % 2 ? "mt-24 bg-tint py-24 lg:mt-28" : "wrap pt-24 lg:pt-28"}
        >
          <div className={gi % 2 ? "wrap" : ""}>
            <SectionHead title={g.title} id={`${g.id}-h`} />
            <p className="rv mt-5 max-w-[760px] text-lg leading-relaxed text-ink-2">{g.lead}</p>
            <div className="mt-12 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((t, i) => {
                const inner = (
                  <>
                    <div className="bar" />
                    <h3 className="mt-6 text-xl font-bold leading-tight group-hover:text-signal">{t.name}</h3>
                    <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{t.text}</p>
                    {t.href && (
                      <span className="arr mt-4 inline-flex items-center gap-2 font-display text-sm font-semibold">
                        Mehr erfahren <Arrow />
                      </span>
                    )}
                  </>
                );
                const cls = `${gi % 2 ? "bg-paper" : "tile"} rv d${i % 3} block px-7 pb-9 pt-8 text-ink`;
                return t.href ? (
                  <Link key={t.name} href={t.href} className={`group ${cls}`}>
                    {inner}
                  </Link>
                ) : (
                  <div key={t.name} className={cls}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ))}

      <section className="wrap py-24 lg:py-28" aria-label="Mitarbeiten">
        <div className="rv bg-ink px-8 py-14 text-paper sm:px-14">
          <div className="bar" />
          <h2 className="mt-6 max-w-[760px] text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">
            Mit diesen Technologien arbeiten?
          </h2>
          <p className="mt-5 max-w-[680px] text-lg leading-relaxed opacity-85">
            Ob als Kunde oder im Team: Sprechen Sie uns an.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Link className="btn btn-red" href="/karriere/">
              Karriere bei uns
            </Link>
            <Link
              className="arr ul inline-flex items-center gap-2 font-display font-semibold text-paper"
              href="/kontakt/"
            >
              Beratung anfragen <Arrow />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
