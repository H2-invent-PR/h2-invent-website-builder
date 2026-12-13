import type { Metadata } from "next";
import Link from "next/link";
import { Img } from "@/components/Img";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { JsonLd } from "@/components/JsonLd";
import { abs, assetImage, breadcrumbNode, graph, ID, pageMetadata, webPageNode } from "@/lib/seo";
import { SITE } from "@/site.config";

const PATH = "/karriere/";
const TITLE = "Karriere bei H2 invent – offene Stellen in Lörrach";
const DESCRIPTION =
  "Arbeiten an Open-Source-Software für sichere Kommunikation: offene Stellen bei H2 invent in Lörrach auf Workwise, Bewerbung per E-Mail an personal@h2-invent.com.";
const IMAGE = assetImage("team", "Zwei Kollegen arbeiten im Büro an Laptops");

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH, image: IMAGE });

// Inhalte nach „Über uns“ und den Lösungsseiten; konkrete Stellen stehen nur auf Workwise
const TOPICS = [
  [
    "Eigene Produkte",
    "Meetling, Jitsi Admin und SKiB entwickeln wir selbst, quelloffen und für sicherheitskritische Umgebungen.",
  ],
  [
    "Plattform und Betrieb",
    "Matrix und Element, Nextcloud, Keycloak und gehärtetes Kubernetes, von der Planung bis zum Betrieb.",
  ],
  [
    "Hochsicherheitsumfeld",
    "Unsere Kunden sind Behörden, Kommunen und der große Mittelstand, oft mit Verschlusssachen.",
  ],
  ["Open Source", "Wir bauen auf Open Source und geben Code an die Community zurück, öffentlich auf GitHub."],
  ["Deutsche Rechenzentren", "Wir betreiben unsere Dienste in Deutschland statt bei internationalen Cloud-Anbietern."],
  ["Kurze Wege", "Ein regionales Unternehmen aus Lörrach: direkte Ansprechpartner und schnelle Entscheidungen."],
] as const;

export default function Page() {
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Karriere", path: PATH },
  ];
  const ld = graph(
    webPageNode({
      path: PATH,
      name: TITLE,
      description: DESCRIPTION,
      image: IMAGE,
      crumbs,
      extra: { about: { "@id": ID.org }, significantLink: [SITE.jobsUrl] },
    }),
    {
      "@type": "ContactPoint",
      "@id": `${abs(PATH)}#bewerbung`,
      contactType: "Bewerbungen",
      email: SITE.jobsEmail,
      telephone: SITE.phoneIntl,
      availableLanguage: ["de"],
    },
    breadcrumbNode(PATH, crumbs),
  );
  const mail = `mailto:${SITE.jobsEmail}?subject=${encodeURIComponent("Bewerbung")}`;
  return (
    <>
      <JsonLd data={ld} />
      <nav aria-label="Brotkrumen" className="wrap pt-6 text-sm text-ink-2">
        <Link className="ul" href="/">
          Start
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-ink">Karriere</span>
      </nav>

      <section className="hero-bg mt-6 overflow-hidden">
        <div className="grid min-h-[560px] md:grid-cols-2">
          <div className="flex justify-end">
            <div className="w-full max-w-[660px] px-5 pb-20 pt-14 sm:px-10">
              <div className="bar hx-bar" />
              <h1 className="hx-1 mt-6 text-[clamp(36px,4.2vw,60px)] font-bold leading-[1.06] text-balance">
                Software, die vertraulich bleibt
              </h1>
              <p className="hx-2 mt-6 max-w-[520px] text-xl leading-relaxed text-ink-2">
                Seit 2019 entwickeln und betreiben wir in Lörrach Open-Source-Lösungen für Organisationen mit hohen
                Anforderungen an Sicherheit. Arbeiten Sie mit uns daran.
              </p>
              <div className="hx-3 mt-9 flex flex-wrap gap-3.5">
                <a className="btn btn-red" href={SITE.jobsUrl} rel="noopener noreferrer">
                  Offene Stellen ansehen
                </a>
                <a className="btn btn-line" href={mail}>
                  Initiativ bewerben
                </a>
              </div>
            </div>
          </div>
          <div className="hero-img relative order-first min-h-[300px] md:order-none">
            <Img
              name="team"
              alt="Zwei Kollegen arbeiten im Büro an Laptops"
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="absolute inset-0 size-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="wrap" aria-label="Eckdaten">
        <dl className="rv grid grid-cols-2 border-b border-rule lg:grid-cols-4">
          {[
            ["Gegründet", "2019"],
            ["Standort", "Lörrach"],
            ["Schwerpunkt", "Open Source, Sicherheit"],
            ["Offene Stellen", "auf Workwise"],
          ].map(([k, v], i) => (
            <div
              key={k}
              className={`py-8 pr-4 ${i % 2 ? "border-l border-rule pl-4 lg:pl-8" : ""} ${i === 2 ? "lg:border-l lg:pl-8" : ""}`}
            >
              <dt className="text-sm text-ink-2">{k}</dt>
              <dd className="nm mt-1.5 font-display text-lg font-bold lg:text-[22px]">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap pt-24 lg:pt-28" aria-label="Woran Sie arbeiten">
        <SectionHead title="Woran Sie bei uns arbeiten" />
        <div className="mt-12 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map(([t, d], i) => (
            <div key={t} className={`tile rv d${i % 3} px-7 pb-9 pt-8`}>
              <div className="bar" />
              <h3 className="mt-6 text-xl font-bold leading-tight">{t}</h3>
              <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{d}</p>
            </div>
          ))}
        </div>
        <Link href="/loesungen/" className="arr ul mt-8 inline-flex items-center gap-2 font-display font-semibold">
          Unsere Lösungen ansehen <Arrow />
        </Link>
        <Link
          href="/ueber-uns/technologien/"
          className="arr ul ml-8 mt-8 inline-flex items-center gap-2 font-display font-semibold"
        >
          Unser Tech-Stack <Arrow />
        </Link>
      </section>

      <section className="mt-24 bg-tint lg:mt-28" aria-label="Offene Stellen">
        <div className="wrap grid items-center gap-12 py-24 lg:grid-cols-2 lg:gap-16">
          <div className="rv">
            <div className="bar" />
            <h2 className="mt-6 text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">Offene Stellen</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Unsere aktuellen Stellenangebote veröffentlichen wir auf Workwise. Dort finden Sie Aufgaben, Anforderungen
              und Rahmenbedingungen jeder Stelle und bewerben sich direkt.
            </p>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Keine passende Stelle dabei? Schicken Sie uns eine Initiativbewerbung per E-Mail.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <a className="btn btn-red" href={SITE.jobsUrl} rel="noopener noreferrer">
                Stellen auf Workwise
              </a>
              <a className="btn btn-line" href={mail}>
                E-Mail an {SITE.jobsEmail}
              </a>
            </div>
          </div>
          <div className="rv d1 h-[260px] overflow-hidden sm:h-[420px]">
            <Img
              name="workshop"
              alt="Team bespricht Notizzettel an einer Wand"
              sizes="(min-width: 1024px) 620px, 100vw"
              className="size-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="wrap py-24 lg:py-28" aria-label="Kontakt für Bewerbungen">
        <div className="rv bg-ink px-8 py-14 text-paper sm:px-14">
          <div className="bar" />
          <h2 className="mt-6 max-w-[760px] text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">
            Fragen zur Bewerbung?
          </h2>
          <p className="mt-5 max-w-[680px] text-lg leading-relaxed opacity-85">
            Schreiben Sie an{" "}
            <a className="ul text-paper" href={mail}>
              {SITE.jobsEmail}
            </a>{" "}
            oder rufen Sie uns an unter{" "}
            <a className="ul text-paper" href={`tel:${SITE.phoneIntl}`}>
              {SITE.phone}
            </a>
            . Unterlagen können Sie auf Wunsch mit OpenPGP verschlüsseln, unsere Schlüssel finden Sie auf der
            Kontaktseite.
          </p>
          <div className="mt-9 flex flex-wrap gap-3.5">
            <a className="btn btn-red" href={mail}>
              Bewerbung per E-Mail
            </a>
            <Link
              className="arr ul inline-flex items-center gap-2 font-display font-semibold text-paper"
              href="/kontakt/"
            >
              Kontakt und OpenPGP-Schlüssel <Arrow />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
