import type { Metadata } from "next";
import Link from "next/link";
import { Img, Logo } from "@/components/Img";
import { Arrow, Hand } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { Projects } from "@/components/Projects";
import { PostCard } from "@/components/PostCard";
import { ChatPanel } from "@/components/Chat";
import { getSection } from "@/lib/content";
import { SERVICES, SITE } from "@/site.config";
import { JsonLd } from "@/components/JsonLd";
import { assetImage, graph, pageMetadata, webPageNode } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: SITE.title,
  absoluteTitle: true,
  description: SITE.description,
  path: "/",
  image: assetImage("hero-rechenzentrum", "Technikerin mit Tablet im Serverraum eines Rechenzentrums"),
});

const INDUSTRIES = [
  ["Behörden und Ministerien", "Betrieb nach BSI-Vorgaben, auf Wunsch On-Premise."],
  ["Kommunen", "Videokonferenz für Rat und Verwaltung, Bürgergespräche."],
  ["Bildung", "Anmeldung und Verwaltung der Ganztagsbetreuung."],
  ["Gesundheitswesen", "Vertrauliche Videosprechstunde und Dateiaustausch."],
  ["Industrie und Mittelstand", "Souveräne Alternative zu US-Clouddiensten."],
] as const;

const STATS = [
  ["2019", "gegründet in Lörrach"],
  ["3", "eigene Open-Source-Produkte"],
  ["6", "Schulträger verwalten ihre Betreuung mit SKiB"],
  ["[ZAHL]", "Konferenzminuten pro Monat auf Meetling"],
] as const;

const PROJECTS = [
  {
    id: "calw",
    kind: "Kommune, Meetling",
    title: "Landkreis Calw",
    text: "Die Verwaltung führt ihre Videokonferenzen mit Meetling. [Ausgangslage, Lösung und Ergebnis nach Freigabe des Kunden]",
  },
  {
    id: "loerrach",
    kind: "Bildung, SKiB",
    title: "Stadt Lörrach",
    text: "Eltern melden ihre Kinder online zur Schulkindbetreuung an. [Ergebnis nach Freigabe des Kunden]",
  },
  {
    id: "secunet",
    kind: "Unternehmen, Meetling",
    title: "secunet",
    text: "Nutzt Meetling für vertrauliche Besprechungen. [Ergebnis nach Freigabe des Kunden]",
  },
];

const LOGOS = [
  ["landkreis-calw", "Landkreis Calw", 36],
  ["baden-baden", "Stadt Baden-Baden", 40],
  ["rastatt", "Stadt Rastatt", 40],
  ["kaltenbach-stiftung", "Dieter-Kaltenbach-Stiftung", 28],
  ["pensionskasse_hoechst", "Höchster Pensionskasse", 22],
  ["acs", "Allianz für Cyber-Sicherheit, Teilnehmer", 52],
  ["osba", "Open Source Business Alliance, Mitglied", 42],
] as const;

export default async function Home() {
  const posts = [...(await getSection("blog")), ...(await getSection("tutorials"))].slice(0, 3);
  return (
    <>
      <JsonLd
        data={graph(
          webPageNode({
            path: "/",
            name: SITE.title,
            description: SITE.description,
            image: assetImage("hero-rechenzentrum", "Technikerin mit Tablet im Serverraum eines Rechenzentrums"),
            extra: { mainEntity: { "@id": `${SITE.url}/#organization` } },
          }),
        )}
      />
      {/* Hero */}
      <section className="hero-bg overflow-hidden">
        <div className="grid min-h-[620px] md:grid-cols-2">
          <div className="flex justify-end">
            <div className="w-full max-w-[660px] px-5 pb-16 pt-12 sm:px-10 md:pb-24 md:pt-28">
              <div className="bar hx-bar" />
              <h1 className="hx-1 mt-7 text-[clamp(36px,4.4vw,64px)] font-bold leading-[1.06] [hyphens:auto]">
                Wir sichern die Kommunikation, auf die es ankommt
              </h1>
              <p className="hx-2 mt-7 max-w-[520px] text-lg leading-relaxed text-ink-2 md:text-xl">
                Von der Videokonferenz bis zum Rechenzentrum. Open Source, entwickelt und betrieben in Deutschland.
              </p>
              <div className="hx-3 mt-10 flex flex-wrap gap-3.5">
                <a className="btn btn-red" href="#kontakt">
                  Beratung anfragen
                </a>
                <Link className="btn btn-line" href="/loesungen/meetling/">
                  Lösungen entdecken
                </Link>
              </div>
            </div>
          </div>
          <div className="hero-img relative order-first min-h-[300px] md:order-none md:min-h-[620px]">
            <Img
              name="hero-rechenzentrum"
              alt="Technikerin mit Tablet im Serverraum eines Rechenzentrums"
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="absolute inset-0 size-full object-cover object-[72%_35%]"
            />
          </div>
        </div>
      </section>

      {/* Kennzahlen */}
      <section className="wrap" aria-label="Kennzahlen">
        <div className="rv grid grid-cols-2 border-b border-rule lg:grid-cols-4">
          {STATS.map(([n, label], i) => (
            <div
              key={label}
              className={`py-8 pr-4 lg:py-11 ${i % 2 ? "border-l border-rule pl-4 lg:pl-8" : ""} ${i === 2 ? "lg:border-l lg:pl-8" : ""}`}
            >
              <div className={`nm n${i} font-display text-[32px] font-bold tabular-nums lg:text-[52px]`}>{n}</div>
              <p className="mt-2 text-sm text-ink-2 lg:text-base">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Branchen */}
      <section className="wrap pt-24 lg:pt-32" aria-labelledby="branchen">
        <SectionHead title="Lösungen für Ihre Branche" id="branchen" />
        <p className="rv mt-5 max-w-[660px] text-lg leading-relaxed text-ink-2">
          Jede Branche hat eigene Vorgaben zu Datenschutz und Betrieb. Wir kennen sie und richten unsere Lösungen danach
          aus.
        </p>
        <div className="mt-14 grid gap-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {INDUSTRIES.map(([t, d], i) => (
            <a key={t} href="#kontakt" className={`tile rv d${i} flex min-h-[240px] flex-col px-7 pb-8 pt-9`}>
              <div className="bar" />
              <h3 className="mt-7 text-xl font-bold leading-tight">{t}</h3>
              <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{d}</p>
              <span className="more arr mt-auto flex items-center gap-2 pt-4 font-display text-sm font-semibold text-signal">
                Mehr erfahren <Arrow />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Produkte */}
      <section className="wrap pt-24 lg:pt-32" aria-label="Produkte">
        <SectionHead title="Unsere Produkte" link={{ href: "/loesungen/meetling/", label: "Alle Produkte" }} />
        <div className="mt-14 grid gap-8 lg:grid-cols-3">
          <Link href="/loesungen/meetling/" className="pic rv lg:col-span-2">
            <div className="media h-[260px] sm:h-[420px]">
              <Img
                name="videocall"
                alt="Laptop mit laufender Videokonferenz mit vielen Teilnehmenden"
                sizes="(min-width: 1024px) 860px, 100vw"
                className="size-full object-cover"
              />
              <div className="ov" aria-hidden>
                <b className="font-display text-[22px]">Videokonferenzen, die vertraulich bleiben</b>
                <p>
                  Neu in Version 1.5: Transkription mit Whisper und Mistral, Chrome-Extension und besseres Debugging.
                </p>
                <span className="flex items-center gap-3 font-display text-[15px] font-semibold">
                  <Hand />
                  Meetling entdecken
                </span>
              </div>
            </div>
            <div className="pt-7">
              <Logo name="meetling" alt="Meetling" height={28} />
              <h3 className="mt-4 text-[clamp(24px,2.4vw,30px)] font-bold leading-tight">
                Videokonferenzen, die vertraulich bleiben
              </h3>
              <p className="mt-2.5 max-w-[620px] leading-relaxed text-ink-2">
                Im Browser, mit Ende-zu-Ende-Verschlüsselung, Transkription und sicherem Dokumententausch. In der
                H2-Cloud oder auf Ihren Servern.
              </p>
            </div>
          </Link>
          <div className="grid content-start gap-8">
            {[
              {
                img: "workshop",
                alt: "Team in einem Workshop vor einer Wand mit Notizzetteln",
                logo: "jitsi-admin",
                lalt: "Jitsi Admin",
                title: "Jitsi verwalten und betreiben",
                href: "https://jitsi-admin.de/",
                cta: "Zu Jitsi Admin",
              },
              {
                img: "basteln",
                alt: "Kinderhand beim Malen mit Stiften und Wasserfarben",
                logo: "skib",
                lalt: "Unsere Schulkindbetreuung",
                title: "Ganztagsbetreuung digital verwalten",
                href: "https://unsere-schulkindbetreuung.de/",
                cta: "Zu SKiB",
              },
            ].map((p, i) => (
              <a key={p.logo} href={p.href} className={`pic rv d${i + 1}`}>
                <div className="media h-[190px]">
                  <Img
                    name={p.img}
                    alt={p.alt}
                    sizes="(min-width: 1024px) 420px, 100vw"
                    className="size-full object-cover"
                  />
                  <div className="ov !px-6 !py-5" aria-hidden>
                    <b className="font-display text-lg">{p.title}</b>
                    <span className="flex items-center gap-3 font-display text-[15px] font-semibold">
                      <Hand />
                      {p.cta}
                    </span>
                  </div>
                </div>
                <div className="pt-5">
                  <Logo name={p.logo} alt={p.lalt} height={24} />
                  <h3 className="mt-3 text-[21px] font-bold leading-tight">{p.title}</h3>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Plattform */}
      <section className="mt-24 bg-tint lg:mt-32" aria-label="Plattform und Betrieb">
        <div className="wrap grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-28">
          <div className="rv h-[240px] overflow-hidden sm:h-[420px] lg:h-[560px]">
            <Img
              name="racks"
              alt="Serverschränke mit Netzwerkkabeln im Rechenzentrum"
              sizes="(min-width: 1024px) 620px, 100vw"
              className="size-full object-cover"
            />
          </div>
          <div className="rv d1">
            <div className="bar" />
            <h2 className="mt-6 text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">
              Von der Videokonferenz bis zum Rechenzentrum
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Wir betreiben auch die Plattform unter unseren Produkten: Planung, Entwicklung, Deployment und Betrieb aus
              einer Hand.
            </p>
            <dl className="mt-9 border-t border-rule-2">
              {SERVICES.map((s) => (
                <div key={s.name} className="flex flex-col gap-1 border-b border-rule-2 py-4 sm:flex-row sm:gap-6">
                  <dt className="w-[210px] shrink-0 font-display text-lg font-bold">
                    <Link className="ul" href={s.href}>
                      {s.name}
                    </Link>
                  </dt>
                  <dd className="text-ink-2">{s.teaser}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Projekte */}
      <section className="wrap pt-24 lg:pt-32" aria-labelledby="projekte">
        <SectionHead title="Unsere Projekte" id="projekte" />
        <Projects items={PROJECTS} />
        <div className="mqw mt-14 overflow-hidden border-y border-rule py-7" aria-label="Kunden und Mitgliedschaften">
          <div className="track items-center gap-[72px]">
            {[...LOGOS, ...LOGOS].map(([name, alt, h], i) => (
              <span
                key={i}
                aria-hidden={i >= LOGOS.length}
                className={i < 5 || (i >= LOGOS.length && i < LOGOS.length + 5) ? "opacity-75 grayscale" : ""}
              >
                <Logo name={name} alt={i >= LOGOS.length ? "" : alt} height={h} />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* News */}
      <section className="wrap pt-24 lg:pt-32" aria-label="News und Termine">
        <SectionHead title="News und Termine" link={{ href: "/blog/", label: "Alle Beiträge" }} />
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {posts.map((e, i) => (
            <PostCard key={e.href} e={e} i={i} />
          ))}
        </div>
      </section>

      {/* Karriere */}
      <section className="mt-24 bg-ink text-paper lg:mt-32" aria-labelledby="karriere-h" id="karriere">
        <div className="wrap grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div className="rv">
            <div className="bar" />
            <h2 id="karriere-h" className="mt-6 text-[clamp(32px,4vw,48px)] font-bold leading-[1.1]">
              Arbeiten bei H2 invent
            </h2>
            <p className="mt-5 max-w-[560px] text-lg leading-relaxed opacity-85">
              Wir entwickeln und betreiben Open-Source-Software für sichere Kommunikation, für Behörden, Kommunen und
              den Mittelstand. Unsere offenen Stellen finden Sie auf Workwise, Initiativbewerbungen gehen an{" "}
              {SITE.jobsEmail}.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link className="btn btn-red" href="/karriere/">
                Karriere bei uns
              </Link>
              <a
                className="arr ul inline-flex items-center gap-2 font-display font-semibold text-paper"
                href={SITE.jobsUrl}
                rel="noopener noreferrer"
              >
                Offene Stellen auf Workwise <Arrow />
              </a>
            </div>
          </div>
          <div className="rv d1 h-[240px] overflow-hidden sm:h-[360px]">
            <Img
              name="workshop"
              alt="Team bespricht Notizzettel an einer Wand"
              sizes="(min-width: 1024px) 620px, 100vw"
              className="size-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Kontakt per Chat oder Telefon */}
      <section className="wrap py-24 lg:py-32" id="kontakt" aria-labelledby="kontakt-h">
        <div className="rv grid gap-12 border-t border-rule pt-20 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="bar" />
            <h2 id="kontakt-h" className="mt-6 text-[clamp(30px,3.4vw,44px)] font-bold leading-[1.12]">
              Sprechen Sie mit uns
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Stellen Sie Ihre Frage direkt im Chat oder rufen Sie uns an. Der Assistent antwortet aus unserer
              Wissensdatenbank, für alles Weitere sind wir am Telefon für Sie da.
            </p>
            <p className="mt-10 text-sm text-ink-2">Telefon</p>
            <a href={`tel:${SITE.phoneIntl}`} className="font-display text-[32px] font-bold text-ink">
              {SITE.phone}
            </a>
            <p className="mt-7 text-sm text-ink-2">Adresse</p>
            <p className="mt-1 leading-relaxed">
              {SITE.legalName}
              <br />
              {SITE.address.street}, {SITE.address.zip} {SITE.address.city}
            </p>
          </div>
          <div
            data-llm-skip
            className="flex h-[520px] flex-col border border-rule bg-paper lg:col-span-6 lg:col-start-7"
          >
            <div className="flex items-center gap-3 border-b border-rule px-5 py-4">
              <span className="size-2.5 bg-signal" />
              <div>
                <h3 className="text-[17px] font-bold">H2 Assistent</h3>
                <p className="text-[13px] text-ink-2">Antwortet aus unserer Wissensdatenbank</p>
              </div>
            </div>
            <ChatPanel />
          </div>
        </div>
      </section>
    </>
  );
}
