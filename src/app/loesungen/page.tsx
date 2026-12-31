import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Img";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, graph, itemListNode, pageMetadata, webPageNode } from "@/lib/seo";
import { SOLUTIONS, solutionPath } from "@/lib/solutions";

const PATH = "/loesungen/";
const TITLE = "Lösungen – Open-Source-Produkte und Dienstleistungen";
const DESCRIPTION =
  "Eigene Produkte wie Meetling, Jitsi Admin und SKiB sowie Aufbau und Betrieb von Element, Nextcloud, Keycloak und gehärtetem Kubernetes aus einer Hand.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

const PRODUCTS = [
  {
    href: "/loesungen/meetling/",
    name: "Meetling Suite",
    logo: { name: "meetling", height: 30 },
    text: "Videokonferenz, Chat, Dateiaustausch, Telefonie und E-Mail aus Open Source für den Hochsicherheitsbereich, cloud-nativ und auch air-gapped.",
  },
  ...SOLUTIONS.filter((s) => s.kind === "Produkt").map((s) => ({
    href: solutionPath(s.slug),
    name: s.name,
    logo: s.logo ? { name: s.logo.name, height: Math.min(s.logo.height, 36) } : undefined,
    text: s.lead,
  })),
];
const SERVICES = SOLUTIONS.filter((s) => s.kind === "Dienstleistung");

export default function Page() {
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Lösungen", path: PATH },
  ];
  const items = [
    ...PRODUCTS.map((p) => ({ href: p.href, title: p.name })),
    ...SERVICES.map((s) => ({ href: solutionPath(s.slug), title: s.name })),
  ];
  const ld = graph(
    webPageNode({ path: PATH, name: TITLE, description: DESCRIPTION, crumbs, type: "CollectionPage" }),
    itemListNode(PATH, items),
    breadcrumbNode(PATH, crumbs),
  );
  return (
    <>
      <JsonLd data={ld} />
      <nav aria-label="Brotkrumen" className="wrap pt-6 text-sm text-ink-2">
        <Link className="ul" href="/">
          Start
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-ink">Lösungen</span>
      </nav>
      <header className="wrap pt-14">
        <div className="bar hx-bar" />
        <h1 className="hx-1 mt-6 max-w-[900px] text-[clamp(40px,5vw,72px)] font-bold leading-[1.05]">
          Von der Videokonferenz bis zum Rechenzentrum
        </h1>
        <p className="hx-2 mt-6 max-w-[760px] text-xl leading-relaxed text-ink-2">
          Wir entwickeln eigene Produkte und bauen souveräne Infrastruktur aus bewährter Open-Source-Software auf. Ohne
          Vendor-Lock-in, mit voller Kontrolle über Ihre Daten, von der ersten Codezeile bis zum laufenden Betrieb.
        </p>
      </header>

      <section className="wrap pt-20 lg:pt-24" aria-label="Eigene Produkte">
        <SectionHead title="Eigene Produkte" />
        <div className="mt-12 grid gap-1 md:grid-cols-3">
          {PRODUCTS.map((p, i) => (
            <Link key={p.href} href={p.href} className={`tile group rv d${i} flex flex-col px-8 pb-9 pt-9 text-ink`}>
              <div className="flex h-10 items-center">
                {p.logo ? (
                  <Logo name={p.logo.name} alt={`Logo ${p.name}`} height={p.logo.height} />
                ) : (
                  <span className="font-display text-lg font-bold">{p.name}</span>
                )}
              </div>
              <div className="bar mt-7" />
              <h3 className="mt-6 text-2xl font-bold group-hover:text-signal">{p.name}</h3>
              <p className="mt-3 flex-1 leading-relaxed text-ink-2">{p.text}</p>
              <span className="arr mt-6 inline-flex items-center gap-2 font-display font-semibold">
                Mehr erfahren <Arrow />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-24 bg-tint lg:mt-28" aria-label="Open-Source-Dienstleistungen">
        <div className="wrap py-24">
          <SectionHead title="Open-Source-Dienstleistungen" />
          <p className="rv mt-6 max-w-[760px] text-lg leading-relaxed text-ink-2">
            Digitale Unabhängigkeit entsteht durch die richtige Auswahl und Kombination bewährter
            Open-Source-Technologien. Wir bauen für Sie eine vollständige, souveräne Infrastruktur auf, von der
            zentralen Benutzerverwaltung bis zur skalierbaren Bereitstellung im eigenen Rechenzentrum oder in der Cloud
            Ihrer Wahl.
          </p>
          <p className="rv mt-5 max-w-[760px] text-lg leading-relaxed text-ink-2">
            Keycloak verwaltet als Identity Provider alle Benutzeridentitäten und Zugriffsrechte. Nextcloud bündelt
            Datenspeicherung und Zusammenarbeit. Livekit überträgt Video- und Audiokonferenzen in Echtzeit, Matrix und
            Element liefern Ende-zu-Ende-verschlüsselten Chat. Kubernetes ist das Fundament, auf dem alle Dienste
            skalierbar und hochverfügbar laufen.
          </p>
          <div className="mt-12 grid gap-1 sm:grid-cols-2">
            {SERVICES.map((s, i) => (
              <Link
                key={s.slug}
                href={solutionPath(s.slug)}
                className={`group rv d${i % 2} flex flex-col gap-6 bg-paper px-8 py-9 text-ink sm:flex-row sm:items-start`}
              >
                {s.logo && (
                  <div className="flex h-12 w-36 shrink-0 items-center">
                    <Logo name={s.logo.name} alt={s.logo.alt} height={Math.min(s.logo.height, 40)} />
                  </div>
                )}
                <div>
                  <h3 className="text-2xl font-bold group-hover:text-signal">{s.name}</h3>
                  <p className="mt-2.5 leading-relaxed text-ink-2">{s.description}</p>
                  <span className="arr mt-5 inline-flex items-center gap-2 font-display font-semibold">
                    Mehr erfahren <Arrow />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
