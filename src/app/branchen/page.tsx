import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { INDUSTRIES, industryPath } from "@/lib/industries";
import { breadcrumbNode, graph, itemListNode, pageMetadata, webPageNode } from "@/lib/seo";

const PATH = "/branchen/";
const TITLE = "Branchen – sichere IT-Lösungen für Ihre Organisation";
const DESCRIPTION =
  "Lösungen von H2 invent für Behörden, Kommunen, Bildung, Gesundheitswesen, Industrie und Mittelstand: Open Source, sicher betrieben in Deutschland.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

export default function Page() {
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Branchen", path: PATH },
  ];
  return (
    <>
      <JsonLd
        data={graph(
          webPageNode({ path: PATH, name: TITLE, description: DESCRIPTION, crumbs, type: "CollectionPage" }),
          itemListNode(
            PATH,
            INDUSTRIES.map((x) => ({ href: industryPath(x.slug), title: x.name })),
          ),
          breadcrumbNode(PATH, crumbs),
        )}
      />
      <nav aria-label="Brotkrumen" className="wrap pt-6 text-sm text-ink-2">
        <Link className="ul" href="/">
          Start
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-ink">Branchen</span>
      </nav>
      <header className="wrap pt-14">
        <div className="bar hx-bar" />
        <h1 className="hx-1 mt-6 max-w-[900px] text-[clamp(36px,4.6vw,64px)] font-bold leading-[1.06]">
          Sichere IT-Lösungen für Ihre Branche
        </h1>
        <p className="hx-2 mt-6 max-w-[760px] text-xl leading-relaxed text-ink-2">
          Jede Organisation hat eigene Anforderungen an Datenschutz, Betrieb und Abläufe. Wählen Sie Ihre Branche und
          sehen Sie, welche Lösungen dazu passen.
        </p>
      </header>
      <section className="wrap py-20 lg:py-24" aria-label="Alle Branchen">
        <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {INDUSTRIES.map((x, i) => (
            <Link
              key={x.slug}
              href={industryPath(x.slug)}
              className={`tile group rv d${i % 3} flex flex-col px-8 pb-9 pt-9`}
            >
              <div className="bar" />
              <h2 className="mt-6 text-2xl font-bold group-hover:text-signal">{x.name}</h2>
              <p className="mt-3 flex-1 leading-relaxed text-ink-2">{x.lead}</p>
              <span className="arr mt-6 inline-flex items-center gap-2 font-display font-semibold">
                Mehr erfahren <Arrow />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
