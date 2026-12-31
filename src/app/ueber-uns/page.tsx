import type { Metadata } from "next";
import Link from "next/link";
import { Img, Logo } from "@/components/Img";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { JsonLd } from "@/components/JsonLd";
import { CareerTeaser } from "@/components/CareerTeaser";
import { assetImage, breadcrumbNode, graph, ID, pageMetadata, webPageNode } from "@/lib/seo";
import { PEOPLE } from "@/lib/people";
import { SITE } from "@/site.config";

const PATH = "/ueber-uns/";
const TITLE = "Über uns – Sicherheitsexpertise aus Lörrach seit 2019";
const DESCRIPTION =
  "H2 invent entwickelt seit 2019 sichere, offene IT-Lösungen für Mittelstand, Kommunen und Behörden und betreibt sie in deutschen Rechenzentren, aus Lörrach.";
const IMAGE = assetImage("racks", "Serverschränke in einem Rechenzentrum");

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH, image: IMAGE });

// Texte nach der bisherigen Seite „Über uns“ (Content-Repo temp/ueber-uns)
const PRINCIPLES = [
  ["Open Source statt Blackbox", "Unser Code ist offen und prüfbar. Sie sehen, was Ihre Software tut."],
  [
    "Hosting in Deutschland",
    "Wir betreiben unsere Dienste in deutschen Rechenzentren statt bei internationalen Cloud-Anbietern.",
  ],
  ["Volle Datenkontrolle", "Ihre Daten bleiben unter Ihrer Kontrolle, ohne Abhängigkeit von einem Anbieter."],
  [
    "Eigene Produkte",
    "Meetling, Jitsi Admin und SKiB entwickeln wir selbst und geben damit an die Open-Source-Community zurück.",
  ],
  [
    "Technik wie im Großkonzern",
    "Individuelle Prozesse und Technologien, wie man sie sonst nur von großen Unternehmen kennt.",
  ],
  ["Direkt ansprechbar", "Ein regionales Unternehmen: kurze Entscheidungswege und feste Ansprechpartner."],
] as const;

const PRODUCTS = [
  {
    logo: "meetling",
    alt: "Meetling",
    title: "Meetling Suite",
    text: "Hochsichere Videokonferenz, Chat, Dateiaustausch, Telefonie und E-Mail für Unternehmen, Behörden und VS-Bereiche, als SaaS, bei VS-Cloud-Anbietern oder On-Premise, auch air-gapped. Mit Whiteboard, Notizen und Breakout-Räumen, Zugang per Browser, App oder Telefon.",
    href: "/loesungen/meetling/",
  },
  {
    logo: "jitsi-admin",
    alt: "Jitsi Admin",
    title: "Jitsi Admin",
    text: "Plant und verwaltet Videokonferenzen auf Livekit: Terminplaner, Terminumfragen, Telefoneinwahl und Webinare.",
    href: "/loesungen/jitsi-admin/",
  },
  {
    logo: "skib",
    alt: "Unsere Schulkindbetreuung",
    title: "SKiB",
    text: "Digitalisiert die Schul- und Ganztagsbetreuung: Online-Anmeldung, Verwaltung, Kommunikation und Buchhaltung.",
    href: "/loesungen/skib/",
  },
] as const;

export default function Page() {
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Über uns", path: PATH },
  ];
  const ld = graph(
    webPageNode({
      path: PATH,
      name: TITLE,
      description: DESCRIPTION,
      image: IMAGE,
      type: "AboutPage",
      crumbs,
      extra: { about: { "@id": ID.org }, mainEntity: { "@id": ID.org } },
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
        <span aria-hidden>/</span> <span className="text-ink">Über uns</span>
      </nav>

      <section className="hero-bg mt-6 overflow-hidden">
        <div className="grid min-h-[560px] md:grid-cols-2">
          <div className="flex justify-end">
            <div className="w-full max-w-[660px] px-5 pb-20 pt-14 sm:px-10">
              <div className="bar hx-bar" />
              <h1 className="hx-1 mt-6 text-[clamp(36px,4.2vw,60px)] font-bold leading-[1.06] text-balance">
                Sichere Kommunikation für höchste Sicherheits&shy;anforderungen
              </h1>
              <p className="hx-2 mt-6 max-w-[520px] text-xl leading-relaxed text-ink-2">
                Seit 2019 entwickeln wir digitale Lösungen für Organisationen mit besonderen Anforderungen an Sicherheit
                und Geheimschutz: für den Mittelstand, Kommunen und Behörden.
              </p>
              <div className="hx-3 mt-9 flex flex-wrap gap-3.5">
                <Link className="btn btn-red" href="/kontakt/">
                  Kontakt aufnehmen
                </Link>
                <Link className="btn btn-line" href="/loesungen/">
                  Unsere Lösungen
                </Link>
              </div>
            </div>
          </div>
          <div className="hero-img relative order-first min-h-[300px] md:order-none">
            <Img
              name="racks"
              alt="Serverschränke in einem Rechenzentrum"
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
            ["Standort", SITE.address.city],
            ["Kunden", "Mittelstand, Kommunen, Behörden"],
            ["Betrieb", "Deutsche Rechenzentren"],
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

      <section className="mt-24 bg-tint lg:mt-28" aria-labelledby="partner-h">
        <div className="wrap grid items-center gap-12 py-24 lg:grid-cols-2 lg:gap-16">
          <div className="rv">
            <div className="bar" />
            <h2 id="partner-h" className="mt-6 text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">
              Verlässlicher Partner für sicherheitskritische Kommunikation
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Unsere Kunden kommen aus dem großen Mittelstand, der Rüstungsindustrie und dem Behördenumfeld: überall
              dort, wo Verschlusssachen und sensible Informationen zum Tagesgeschäft gehören.
            </p>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              In diesem Umfeld sind Kompromisse bei Sicherheit, Nachvollziehbarkeit und Datenhoheit keine Option. Danach
              richten wir unsere gesamte Arbeit aus.
            </p>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Sicherheitsexpertise Made in Germany heißt für uns: Wir integrieren nicht nur bestehende Technologien,
              sondern entwickeln eigene Open-Source-Produkte für sicherheitskritische Umgebungen, mit der Agilität und
              den kurzen Wegen eines regionalen Unternehmens.
            </p>
          </div>
          <div className="rv d1 h-[260px] overflow-hidden sm:h-[420px]">
            <Img
              name="team"
              alt="Zwei Kollegen arbeiten im Büro an Laptops"
              sizes="(min-width: 1024px) 620px, 100vw"
              className="size-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="wrap pt-24 lg:pt-28" aria-labelledby="team-h">
        <SectionHead title="Wer hinter H2 invent steht" id="team-h" />
        <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-2">
          {PEOPLE.map((p, i) => (
            <div key={p.name} className={`rv d${i} border-t-2 border-ink pt-6`}>
              <h3 className="text-2xl font-bold">{p.name}</h3>
              <p className="mt-1 font-display text-sm font-semibold text-ink-2">{p.role}</p>
              <p className="mt-4 leading-relaxed text-ink-2">{p.text}</p>
              {p.certifications.length > 0 && (
                <p className="mt-4 leading-relaxed">
                  <b>Zertifizierungen:</b> {p.certifications.join(", ")}
                </p>
              )}
              {p.link && (
                <Link
                  href={p.link.href}
                  className="arr ul mt-5 inline-flex items-center gap-2 font-display font-semibold"
                >
                  {p.link.label} <Arrow />
                </Link>
              )}
            </div>
          ))}
        </div>
        <p className="rv mt-12 max-w-[860px] leading-relaxed text-ink-2">
          H2 invent ist Mitglied der{" "}
          <a className="ul" href="https://osb-alliance.de/mitglied/h2-invent-gmbh" rel="noopener noreferrer">
            Open Source Business Alliance
          </a>{" "}
          und Teilnehmer der{" "}
          <a className="ul" href="https://www.allianz-fuer-cybersicherheit.de/" rel="noopener noreferrer">
            Allianz für Cyber-Sicherheit
          </a>{" "}
          des BSI.
        </p>
      </section>

      <section className="wrap pt-24 lg:pt-28" aria-labelledby="prinzipien-h">
        <SectionHead title="Wofür wir stehen" id="prinzipien-h" />
        <div className="mt-12 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLES.map(([t, d], i) => (
            <div key={t} className={`tile rv d${i % 3} px-7 pb-9 pt-8`}>
              <div className="bar" />
              <h3 className="mt-6 text-xl font-bold leading-tight">{t}</h3>
              <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap pt-24 lg:pt-28" aria-labelledby="produkte-h">
        <SectionHead title="Unsere Produkte" id="produkte-h" link={{ href: "/loesungen/", label: "Alle Lösungen" }} />
        <div className="mt-12 grid gap-10 md:grid-cols-3">
          {PRODUCTS.map((p, i) => (
            <Link key={p.logo} href={p.href} className={`group rv d${i} block border-t-2 border-ink pt-6 text-ink`}>
              <Logo name={p.logo} alt={p.alt} height={28} />
              <h3 className="mt-5 text-[22px] font-bold group-hover:text-signal">{p.title}</h3>
              <p className="mt-3 leading-relaxed text-ink-2">{p.text}</p>
              <span className="arr mt-5 inline-flex items-center gap-2 font-display text-sm font-semibold">
                Mehr erfahren <Arrow />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-24 bg-tint lg:mt-28" aria-labelledby="technik-h">
        <div className="wrap grid items-center gap-12 py-24 lg:grid-cols-2 lg:gap-16">
          <div className="rv d1 order-last h-[260px] overflow-hidden sm:h-[420px] lg:order-first">
            <Img
              name="hero-rechenzentrum"
              alt="Technikerin mit Tablet im Serverraum eines Rechenzentrums"
              sizes="(min-width: 1024px) 620px, 100vw"
              className="size-full object-cover"
            />
          </div>
          <div className="rv">
            <div className="bar" />
            <h2 id="technik-h" className="mt-6 text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">
              Unsere Technologien
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Wir entwickeln mit PHP, Symfony, Go, Node.js, React und JavaScript und betreiben unsere Dienste mit
              Docker, Kubernetes, RKE2, Debian und Red Hat.
            </p>
            <Link
              href="/ueber-uns/technologien/"
              className="arr ul mt-7 inline-flex items-center gap-2 font-display font-semibold"
            >
              Zum Tech-Stack <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <CareerTeaser flush />

      <section className="wrap py-24 lg:py-28" aria-labelledby="kontakt-h">
        <div className="rv border-t border-rule pt-20">
          <div className="bar" />
          <h2 id="kontakt-h" className="mt-6 max-w-[760px] text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">
            Lernen Sie uns kennen
          </h2>
          <p className="mt-5 max-w-[680px] text-lg leading-relaxed text-ink-2">
            Sprechen Sie mit uns über Ihr Vorhaben, telefonisch unter{" "}
            <a className="ul" href={`tel:${SITE.phoneIntl}`}>
              {SITE.phone}
            </a>{" "}
            oder über das Kontaktformular.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Link className="btn btn-red" href="/kontakt/">
              Beratung anfragen
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
