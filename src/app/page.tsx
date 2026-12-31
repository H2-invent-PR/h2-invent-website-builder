import type { Metadata } from "next";
import Link from "next/link";
import { Img, Logo } from "@/components/Img";
import { Arrow, Hand } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { Projects } from "@/components/Projects";
import { PostCard } from "@/components/PostCard";
import { ChatPanel } from "@/components/Chat";
import { CareerTeaser } from "@/components/CareerTeaser";
import { getSection } from "@/lib/content";
import { INDUSTRIES, industryPath } from "@/lib/industries";
import { SERVICES, SITE } from "@/site.config";
import { JsonLd } from "@/components/JsonLd";
import { assetImage, graph, pageMetadata, webPageNode } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: SITE.title,
  absoluteTitle: true,
  description: SITE.description,
  path: "/",
  image: assetImage(
    "hero-besprechung",
    "Besprechung am Tisch, ein Teilnehmer ist per Video auf dem Laptop zugeschaltet",
  ),
});

const STATS = [
  ["2019", "gegründet in Lörrach"],
  ["3", "eigene Open-Source-Produkte"],
  ["30+", "Organisationen auf der Meetling Cloud"],
  ["10 Mio.+", "Konferenzminuten pro Monat"],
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

/** Laufband: Kunden (grau) und Mitgliedschaften, jeweils mit Link auf die Website der Organisation */
const LOGOS = [
  { name: "landkreis-calw", alt: "Landkreis Calw", height: 36, href: "https://www.kreis-calw.de/", customer: true },
  { name: "baden-baden", alt: "Stadt Baden-Baden", height: 40, href: "https://www.baden-baden.de/", customer: true },
  { name: "rastatt", alt: "Stadt Rastatt", height: 40, href: "https://www.rastatt.de/", customer: true },
  {
    name: "kaltenbach-stiftung",
    alt: "Dieter-Kaltenbach-Stiftung",
    height: 28,
    href: "https://www.kaltenbach-stiftung.de/",
    customer: true,
  },
  {
    name: "pensionskasse_hoechst",
    alt: "Höchster Pensionskasse",
    height: 22,
    href: "https://www.hoechster-pensionskasse.de/",
    customer: true,
  },
  {
    name: "acs",
    alt: "Allianz für Cyber-Sicherheit, Teilnehmer",
    height: 52,
    href: "https://www.allianz-fuer-cybersicherheit.de/",
    customer: false,
  },
  {
    name: "osba",
    alt: "Open Source Business Alliance, Mitglied",
    height: 42,
    href: "https://osb-alliance.de/mitglied/h2-invent-gmbh",
    customer: false,
  },
];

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
            image: assetImage(
              "hero-besprechung",
              "Besprechung am Tisch, ein Teilnehmer ist per Video auf dem Laptop zugeschaltet",
            ),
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
                Sichere Kommunikation unter Ihrer Kontrolle: von der Videokonferenz bis zum Rechenzentrum. Open Source,
                entwickelt und betrieben in Deutschland.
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
              name="hero-besprechung"
              alt="Besprechung am Tisch, ein Teilnehmer ist per Video auf dem Laptop zugeschaltet"
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="absolute inset-0 size-full object-cover object-[25%_50%]"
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
        <SectionHead
          title="Lösungen für Ihre Branche"
          id="branchen"
          link={{ href: "/branchen/", label: "Alle Branchen" }}
        />
        <p className="rv mt-5 max-w-[660px] text-lg leading-relaxed text-ink-2">
          Wir kennen Ihre Anforderungen und richten unsere Lösungen danach aus.
        </p>
        <div className="mt-14 grid gap-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {INDUSTRIES.map((x, i) => (
            <Link
              key={x.slug}
              href={industryPath(x.slug)}
              className={`tile rv d${i} flex min-h-[240px] flex-col px-7 pb-8 pt-9`}
            >
              <div className="bar" />
              <h3 className="mt-7 text-xl font-bold leading-tight">{x.name}</h3>
              <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{x.teaser}</p>
              <span className="more arr mt-auto flex items-center gap-2 pt-4 font-display text-sm font-semibold text-signal">
                Mehr erfahren <Arrow />
              </span>
            </Link>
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
                <b className="font-display text-[22px]">Videokonferenzen, die vertraulich sind und bleiben sollen</b>
                <p>
                  Neu in Version 1.7: Hot Standby über mehrere Geräte und Ad-hoc-Konferenzen per Chrome-Plugin und
                  Browser-App.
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
                Videokonferenzen, die vertraulich sind und bleiben sollen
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
                title: "Jitsi Admin: Videokonferenzen verwalten und betreiben",
                href: "/loesungen/jitsi-admin/",
                cta: "Zu Jitsi Admin",
              },
              {
                img: "basteln",
                alt: "Kinderhand beim Malen mit Stiften und Wasserfarben",
                logo: "skib",
                lalt: "Unsere Schulkindbetreuung",
                title: "Schulkindbetreuung und Ganztagsbetreuung digital verwalten",
                href: "/loesungen/skib/",
                cta: "Zu SKiB",
              },
            ].map((p, i) => (
              <Link key={p.logo} href={p.href} className={`pic rv d${i + 1}`}>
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
              </Link>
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

      {/* Über uns */}
      <section className="wrap pt-24 lg:pt-32" aria-label="Über uns">
        <SectionHead
          title="Spezialisten für hochsichere Kommunikation"
          link={{ href: "/ueber-uns/", label: "Mehr über uns" }}
        />
        <div className="rv mt-10 grid gap-x-16 gap-y-5 text-lg leading-relaxed text-ink-2 lg:grid-cols-2">
          <p>
            Seit 2019 entwickeln wir sichere IT-Lösungen für Organisationen mit besonderen Sicherheitsanforderungen: für
            den Mittelstand, Kommunen und Behörden. Open Source, deutsches Hosting und vollständige Datenkontrolle,
            kombiniert mit der Agilität eines regionalen Unternehmens.
          </p>
          <p>
            Sichere Videokonferenz und Audiokonferenz, verschlüsselter Chat, sicheres Teilen und sichere
            Dokumentenablage: Wir begleiten Sie von der Planung über Entwicklung und Deployment bis zum laufenden
            Betrieb.
          </p>
        </div>
      </section>

      {/* Projekte */}
      <section className="wrap pt-24 lg:pt-32" aria-labelledby="projekte">
        <SectionHead title="Unsere Projekte" id="projekte" />
        <Projects items={PROJECTS} />
        <div className="mqw mt-14 overflow-hidden border-y border-rule py-7" aria-label="Kunden und Mitgliedschaften">
          <div className="track items-center gap-[72px]">
            {/* Zweite Hälfte ist die Wiederholung für das Laufband: klickbar, aber nicht für Tastatur und Vorleser */}
            {[...LOGOS, ...LOGOS].map((l, i) => (
              <span key={i} aria-hidden={i >= LOGOS.length}>
                <a
                  href={l.href}
                  rel="noopener noreferrer"
                  tabIndex={i >= LOGOS.length ? -1 : undefined}
                  className={`block transition ${l.customer ? "opacity-75 grayscale hover:opacity-100 hover:grayscale-0" : ""}`}
                >
                  <Logo name={l.name} alt={l.alt} height={l.height} />
                </a>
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

      <CareerTeaser />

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
