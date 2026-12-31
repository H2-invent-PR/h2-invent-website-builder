import type { Metadata } from "next";
import Link from "next/link";
import { Img, Logo } from "@/components/Img";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { formatVersion, productVersions } from "@/lib/versions";
import { FaqLink } from "@/components/FaqLink";
import { MeetlingTrial } from "@/components/MeetlingTrial";
import { MEETLING_DESCRIPTION } from "@/lib/meetling";
import { QuestionsAnswers } from "@/components/QuestionsAnswers";
import { LlmContext } from "@/components/LlmContext";
import { faqPageNode, type Question } from "@/lib/questions";
import { JsonLd } from "@/components/JsonLd";
import { abs, assetImage, breadcrumbNode, graph, ID, imageObject, pageMetadata, webPageNode } from "@/lib/seo";

const PATH = "/loesungen/meetling/";
const TITLE = "Meetling – sichere Videokonferenz für Behörden und Unternehmen";
const DESCRIPTION = MEETLING_DESCRIPTION;
const IMAGE = assetImage("videocall", "Laptop mit laufender Meetling-Konferenz");

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH, image: IMAGE });

const TRIAL_STEPS = [
  [
    "Konferenzname wählen",
    "Hängen Sie einen frei gewählten Namen an https://app.meetling.de/m/ an, zum Beispiel https://app.meetling.de/m/projekt-start.",
  ],
  ["Konferenz öffnen", "Öffnen Sie den Link im Browser. Die Konferenz entsteht beim ersten Beitritt."],
  [
    "Name und Organisation angeben",
    "Beim Beitreten fragt Meetling nach Ihrem Namen und optional nach Ihrer Organisation, damit alle wissen, wer dabei ist.",
  ],
  ["Link teilen", "Andere Teilnehmende brauchen nur denselben Link, um beizutreten."],
] as const;

/** Bausteine der Suite: [Name, Grundlage, Beschreibung, optional, Link] */
const SUITE: { name: string; base?: string; text: string; optional?: boolean; href?: string }[] = [
  {
    name: "Meetling Admin",
    base: "Jitsi Admin",
    text: "Das Herz der Suite: Konferenzen planen, Räume und Teilnehmende verwalten, Lobby und Einladungen. Angepasst an Ihre Organisation.",
    href: "/loesungen/jitsi-admin/",
  },
  {
    name: "Meetling Provisioner",
    text: "Stellt die Medienserver für jede Konferenz bereit. So bleiben auch große Runden stabil.",
  },
  {
    name: "Meetling Telefoneinwahl",
    text: "Holt Telefonteilnehmende in die Konferenz, mit Raum-PIN, persönlicher PIN und vorgeschalteter Lobby.",
    optional: true,
  },
  {
    name: "Meetling Transkription",
    text: "Erstellt auf Wunsch Mitschriften der Konferenz und legt sie in Meetling Admin ab.",
    optional: true,
  },
  {
    name: "Meetling Chat",
    text: "Ende-zu-Ende-verschlüsselter Chat für Teams und Organisationen, vor, während und nach der Konferenz.",
    href: "/loesungen/element-messenger/",
  },
  {
    name: "Meetling Data Share",
    text: "Dateien sicher teilen und gemeinsam bearbeiten, auf Servern unter Ihrer Kontrolle.",
    href: "/loesungen/nextcloud/",
  },
  {
    name: "Meetling Phone",
    text: "Die Telefonanlage der Suite: verbindet Konferenzen mit dem Telefonnetz und bestehenden Telefonanlagen.",
  },
  {
    name: "E-Mail",
    text: "Sichere E-Mail für Ihre Organisation, betrieben auf derselben Plattform wie die übrigen Anwendungen der Suite.",
    optional: true,
  },
];

const SUITE_GROUPS = [
  { title: "Videokonferenz", items: SUITE.slice(0, 4) },
  { title: "Chat, Dateien, Telefonie und E-Mail", items: SUITE.slice(4) },
];

/** Nutzen der Suite aus Sicht von Geschäftsführung, Finanzen und Informationssicherheit */
const ROLES: { role: string; title: string; points: [string, string][] }[] = [
  {
    role: "Geschäftsführung · CEO",
    title: "Souverän und handlungsfähig",
    points: [
      ["Digitale Souveränität", "Keine Abhängigkeit von einem einzelnen Hersteller oder einer US-Cloud."],
      ["Eine Plattform", "Konferenz, Chat, Dateien, Telefonie und E-Mail aus einer Hand statt vieler Einzellösungen."],
      ["Handlungsfähig in jeder Lage", "Betrieb On-Premise und air-gapped möglich, auch ohne Verbindung ins Internet."],
      ["Schnell akzeptiert", "Im Browser ohne Installation, mit Outlook-Plugin und Telefoneinwahl."],
    ],
  },
  {
    role: "Finanzen · CFO",
    title: "Planbar und ohne Herstellerbindung",
    points: [
      ["Open Source", "Offene Lizenzen statt Bindung an einen einzelnen Hersteller."],
      ["Modular", "Optionale Bausteine wie Telefoneinwahl, Transkription und E-Mail nur, wenn Sie sie brauchen."],
      ["Weniger Einzelverträge", "Eine Suite bündelt Kommunikation, die sonst über mehrere Anbieter läuft."],
      ["Betrieb nach Wahl", "Als SaaS aus der H2 invent Cloud, bei VS-Cloud-Partnern oder im eigenen Rechenzentrum."],
    ],
  },
  {
    role: "Informationssicherheit · CISO",
    title: "Kontrolle über Daten und Betrieb",
    points: [
      ["Daten bleiben bei Ihnen", "Betrieb in deutschen Rechenzentren, On-Premise oder air-gapped."],
      ["Gehärtete Plattform", "Hardened Kubernetes, gehärtet nach Empfehlungen des BSI."],
      ["Verschlüsselt", "Ende-zu-Ende-Verschlüsselung für Konferenzen und Chat."],
      ["Prüfbar", "Offener Quellcode, zentrale Anmeldung über Keycloak mit Ihren bestehenden Konten."],
    ],
  },
];

/** W-Fragen mit direkten Antworten, sichtbar und als FAQPage-JSON-LD */
const QUESTIONS: Question[] = [
  {
    q: "Was ist die Meetling Suite?",
    a: "Die Meetling Suite ist eine Plattform von H2 invent für sichere Kommunikation im Hochsicherheitsbereich: Videokonferenz, Chat, Dateiaustausch, Telefonie und optional E-Mail. Alle Anwendungen sind Open Source und laufen cloud-nativ auf Hardened Kubernetes.",
  },
  {
    q: "Für wen ist Meetling gedacht?",
    a: "Für Behörden, Kommunen, Schulen, Vereine, Unternehmen und VS-Bereiche, die vertraulich kommunizieren und ihre Daten nicht bei US-Anbietern ablegen wollen.",
  },
  {
    q: "Ist Meetling DSGVO-konform?",
    a: "Meetling wird von H2 invent in Lörrach entwickelt und in Deutschland betrieben. Die Daten liegen in deutschen Rechenzentren, bei VS-Cloud-Partnern oder in Ihrem eigenen Rechenzentrum. So setzen Sie Meetling datenschutzkonform nach DSGVO ein.",
  },
  {
    q: "Ist Meetling Open Source?",
    a: "Ja. Alle Anwendungen der Suite sind Open Source. Meetling Admin basiert auf Jitsi Admin, dessen Quellcode offen auf GitHub liegt.",
  },
  {
    q: "Wo kann Meetling betrieben werden?",
    a: "Als SaaS aus der H2 invent Cloud, bei VS-Cloud-Partnern in deutschen Rechenzentren oder On-Premise in Ihrem Rechenzentrum, auf Wunsch air-gapped ohne Verbindung ins Internet. Grundlage ist Hardened Kubernetes, gehärtet nach Empfehlungen des BSI.",
  },
  {
    q: "Welche Funktionen hat die Videokonferenz?",
    a: "Die wichtigsten Funktionen:",
    list: [
      "Ende-zu-Ende-Verschlüsselung",
      "Secure-Document-Share: Dokumente während der Konferenz vertraulich teilen",
      "Telefoneinwahl mit Raum-PIN, persönlicher PIN und Lobby",
      "Transkription mit Whisper und Mistral (optional)",
      "Outlook-Plugin und Chrome-Extension",
      "Hot Standby: nahtloser Wechsel zwischen Geräten einer Person",
      "Anmeldung über Keycloak mit dem bestehenden Konto",
    ],
  },
  {
    q: "Wie viele Personen können an einer Konferenz teilnehmen?",
    a: "Über 500 Teilnehmende je Konferenz. Der Meetling Provisioner stellt dafür für jede Konferenz eigene Medienserver bereit.",
  },
  {
    q: "Wie melden sich Nutzerinnen und Nutzer an?",
    a: "Über Keycloak mit einer Anmeldung für alle Anwendungen der Suite. Keycloak bindet bestehende Verzeichnisse und Anmeldesysteme an, etwa per LDAP, OpenID Connect oder SAML.",
  },
  {
    q: "Wie nehmen Gäste an einer Videokonferenz teil?",
    a: "Über den Browser, eine App oder per Telefon. Konferenzen und Terminumfragen planen Sie direkt in Meetling, ohne umständlichen E-Mail-Verkehr.",
  },
  {
    q: "Lässt sich Meetling an unser Unternehmen anpassen?",
    a: "Ja. Unternehmen erhalten ein eigenes Theme mit Logo und Farben, eine eigene URL und auf Wunsch spezifische Funktionen.",
  },
  {
    q: "Was kostet Meetling?",
    a: "Es gibt verschiedene Preismodelle: eine kostenlose Version für Freiberufler sowie Starter- und Enterprise-Pakete mit erweiterten Funktionen wie Single Sign-on und höherer Videoqualität. Stiftungen und gemeinnützige Organisationen erhalten Sonderkonditionen. Meetling richtet sich ausschließlich an gewerbliche Nutzer.",
  },
  {
    q: "Welchen Service bietet H2 invent zu Meetling?",
    a: "Wir übernehmen Installation, Wartung und Helpdesk. Meetling betreiben Sie auf eigenen Servern oder nutzen es als SaaS.",
  },
  {
    q: "Wie kann ich Meetling kostenlos testen?",
    a: "Öffnen Sie https://app.meetling.de/m/ mit einem frei gewählten Konferenznamen dahinter, zum Beispiel https://app.meetling.de/m/projekt-start, und treten Sie bei. Andere Teilnehmende brauchen nur denselben Link.",
  },
];

/** Hintergrund nur für Sprachmodelle (index.md, llms-full.txt), nicht sichtbar */
const LLM_CONTEXT = [
  "Bausteine der Meetling Suite und ihre technische Grundlage: Meetling Admin basiert auf Jitsi Admin. Meetling Provisioner stellt Livekit-Medienserver je Konferenz bereit. Meetling Telefoneinwahl (optional) verbindet Livekit mit der Telefonanlage. Meetling Transkription (optional) nutzt Whisper und Mistral; Whisper kann lokal oder über OpenAI angebunden werden. Meetling Chat basiert auf Matrix und Element. Meetling Data Share basiert auf Nextcloud. Meetling Phone basiert auf Asterisk. E-Mail ist optional.",
  "Die Videokonferenz läuft seit Version 1.7 von Jitsi Admin nur noch über Livekit, nicht mehr über Jitsi Meet. Der Name Jitsi Admin ist geblieben.",
  "Installation bevorzugt über Kubernetes mit dem Helm-Chart von H2 invent; Docker Compose ist die Alternative. Container-Images liegen in der Registry reg.h2-invent.com.",
  "Meetling heißt als Produkt auch Meetling Suite; die Website des Produkts ist meetling.de, Anleitungen gibt es unter tutorial.meetling.de.",
];

const PLATFORM = [
  ["Hochsichere deutsche Cloud", "Betrieb bei unseren Partnern für VS-Clouds in deutschen Rechenzentren."],
  ["On-Premise", "In Ihrem eigenen Rechenzentrum, auf Wunsch air-gapped ohne Verbindung ins Internet."],
  ["H2 invent Cloud", "Als SaaS aus der H2 invent Cloud, betrieben von uns in Deutschland."],
] as const;

export default function Page() {
  const version = productVersions().meetling;
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Meetling Suite", path: PATH },
  ];
  const ld = graph(
    webPageNode({
      path: PATH,
      name: TITLE,
      description: DESCRIPTION,
      image: IMAGE,
      crumbs,
      extra: { mainEntity: { "@id": `${abs(PATH)}#software` } },
    }),
    {
      "@type": "SoftwareApplication",
      "@id": `${abs(PATH)}#software`,
      name: "Meetling Suite",
      alternateName: "Meetling",
      description: DESCRIPTION,
      url: abs(PATH),
      sameAs: ["https://meetling.de/"],
      applicationCategory: "CommunicationApplication",
      applicationSubCategory: "Videokonferenz",
      operatingSystem: "Web",
      softwareVersion: version.version,
      inLanguage: "de-DE",
      image: imageObject(IMAGE),
      featureList: [
        ...SUITE.map((m) => `${m.name}${m.base ? ` (${m.base})` : ""}${m.optional ? " (optional)" : ""}: ${m.text}`),
      ],
      publisher: { "@id": ID.org },
      author: { "@id": ID.org },
      audience: { "@type": "Audience", audienceType: "Behörden, Kommunen, Unternehmen und VS-Bereiche" },
      keywords:
        "Videokonferenz, Open Source, On-Premise, air-gapped, DSGVO, VS-Cloud, Hardened Kubernetes, Keycloak, Secure-Document-Share, Transkription",
      isBasedOn: { "@type": "SoftwareApplication", name: "Jitsi Admin", url: abs("/loesungen/jitsi-admin/") },
      hasPart: SUITE.map((m) => ({
        "@type": "SoftwareApplication",
        name: m.name,
        description: m.text,
        applicationCategory: "CommunicationApplication",
        ...(m.optional ? { additionalProperty: { "@type": "PropertyValue", name: "optional", value: true } } : {}),
      })),
    },
    breadcrumbNode(PATH, crumbs),
    faqPageNode(abs(PATH), QUESTIONS),
  );
  return (
    <>
      <JsonLd data={ld} />
      <nav aria-label="Brotkrumen" className="wrap pt-6 text-sm text-ink-2">
        <Link className="ul" href="/">
          Start
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-ink">Meetling Suite</span>
      </nav>
      <section className="hero-bg mt-6 overflow-hidden">
        <div className="grid min-h-[600px] md:grid-cols-2">
          <div className="flex justify-end">
            <div className="w-full max-w-[660px] px-5 pb-20 pt-14 sm:px-10">
              <Logo name="meetling" alt="Meetling" height={34} />
              <div className="bar hx-bar mt-9" />
              <h1 className="hx-1 mt-6 text-[clamp(36px,4.2vw,60px)] font-bold leading-[1.06] [hyphens:auto]">
                Meetling Suite: sichere Kommunikation für den Hochsicherheitsbereich
              </h1>
              <p className="hx-2 mt-6 max-w-[540px] text-xl leading-relaxed text-ink-2">
                Eine Plattform für sichere Videokonferenz, Chat, Dateiaustausch, Telefonie und optional E-Mail. Ihre
                Daten bleiben in Deutschland oder in Ihrem Rechenzentrum, der Quellcode ist offen und prüfbar.
              </p>
              <div className="hx-3 mt-9 flex flex-wrap gap-3.5">
                <Link className="btn btn-red" href="/kontakt/">
                  Beratung vereinbaren
                </Link>
                <a className="btn btn-line" href="#kostenlos-testen">
                  Meetling testen
                </a>
              </div>
            </div>
          </div>
          <div className="hero-img relative order-first min-h-[300px] md:order-none">
            <Img
              name="videocall"
              alt="Laptop mit laufender Meetling-Konferenz"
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
            ["Lizenz", "Open Source"],
            ["Betrieb", "Cloud, On-Premise, air-gapped"],
            ["Plattform", "Hardened Kubernetes"],
            ["Aktuelle Version", formatVersion(version)],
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
      <section className="wrap pt-24 lg:pt-28" aria-label="Nutzen für Ihre Entscheidung">
        <SectionHead title="Worauf es bei Ihrer Entscheidung ankommt" />
        <div className="mt-12 grid gap-1 lg:grid-cols-3">
          {ROLES.map((r, i) => (
            <div key={r.role} className={`tile rv d${i} flex flex-col px-8 pb-10 pt-9`}>
              <div className="bar" />
              <h3 className="mt-6 text-2xl font-bold leading-tight">{r.title}</h3>
              <ul className="mt-6 grid gap-4">
                {r.points.map(([t, d]) => (
                  <li key={t} className="border-t border-rule pt-4">
                    <p className="font-semibold">{t}</p>
                    <p className="mt-1 text-[15px] leading-normal text-ink-2">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap pt-24 lg:pt-28" aria-label="Bausteine der Suite">
        <SectionHead title="Die Bausteine der Suite" />
        <p className="rv mt-6 max-w-[760px] text-lg leading-relaxed text-ink-2">
          Jede Anwendung ist Open Source und für den Hochsicherheitsbereich gehärtet. Sie setzen die Suite vollständig
          ein oder starten mit der Videokonferenz und ergänzen Chat, Dateiaustausch und Telefonie später.
        </p>
        {SUITE_GROUPS.map((g) => (
          <div key={g.title} className="mt-12">
            <h3 className="rv text-sm font-semibold uppercase tracking-wide text-ink-2">{g.title}</h3>
            <ul
              className={`mt-4 grid gap-1 sm:grid-cols-2 ${g.items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}
            >
              {g.items.map((m, i) => (
                <li key={m.name} className={`tile rv d${i % 3} relative flex flex-col px-7 pb-8 pt-8`}>
                  {m.optional && (
                    <span className="absolute right-5 top-5 border border-signal px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-signal">
                      Optional
                    </span>
                  )}
                  <div className="bar" />
                  <h4 className="mt-6 text-xl font-bold leading-tight">{m.name}</h4>
                  {m.base && <p className="mt-1 text-sm font-semibold text-ink-2">basiert auf {m.base}</p>}
                  <p className="mt-3 flex-1 text-[15px] leading-normal text-ink-2">{m.text}</p>
                  {m.href && (
                    <Link
                      href={m.href}
                      className="arr ul mt-5 inline-flex items-center gap-2 font-display font-semibold"
                    >
                      Mehr erfahren <Arrow />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <Link
          href="/loesungen/meetling/architektur/"
          className="rv group mt-1 flex flex-wrap items-center justify-between gap-4 border border-rule px-7 py-6 hover:border-ink"
        >
          <span>
            <span className="block font-display text-lg font-bold">Für Ihre IT: Architektur der Suite</span>
            <span className="mt-1 block text-[15px] text-ink-2">
              Zeichnung, wie die Anwendungen zusammenarbeiten, dazu alle Funktionen der Videokonferenz.
            </span>
          </span>
          <span className="arr inline-flex items-center gap-2 font-display font-semibold">
            Zur Architektur <Arrow />
          </span>
        </Link>
      </section>
      <section className="mt-24 bg-tint lg:mt-28" aria-label="Betrieb">
        <div className="wrap py-24">
          <SectionHead title="Cloud-nativ auf Hardened Kubernetes" />
          <p className="rv mt-6 text-lg leading-relaxed text-ink-2">
            Alle Anwendungen der Suite laufen als Container auf unserem gehärteten Kubernetes.{" "}
            <span className="whitespace-nowrap">Sie wählen, wo:</span>
          </p>
          <div className="mt-12 grid gap-1 md:grid-cols-3">
            {PLATFORM.map(([t, d], i) => (
              <div key={t} className={`rv d${i} bg-paper px-7 pb-9 pt-8`}>
                <div className="bar" />
                <h3 className="mt-6 text-xl font-bold leading-tight">{t}</h3>
                <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{d}</p>
              </div>
            ))}
          </div>
          <Link
            href="/loesungen/hardened-kubernetes/"
            className="arr ul mt-9 inline-flex items-center gap-2 font-display font-semibold"
          >
            Mehr über Hardened Kubernetes <Arrow />
          </Link>
        </div>
      </section>
      <section id="kostenlos-testen" className="wrap scroll-mt-24 pt-24 lg:pt-28" aria-label="Kostenlos testen">
        <SectionHead title="Meetling kostenlos testen" />
        <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
          <ol className="rv grid gap-1">
            {TRIAL_STEPS.map(([t, d], i) => (
              <li key={t} className="tile flex gap-6 px-7 py-7">
                <span className="nm font-display text-3xl font-bold text-signal">{i + 1}</span>
                <div>
                  <h3 className="text-xl font-bold leading-tight">{t}</h3>
                  <p className="mt-2 text-[15px] leading-normal text-ink-2">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="rv d1 bg-tint px-9 py-10">
            <div className="bar" />
            <h3 className="mt-6 text-2xl font-bold leading-tight">Ihren Link erstellen</h3>
            <p className="mt-3 text-lg leading-relaxed text-ink-2">
              Ohne Anmeldung und ohne Installation. Wählen Sie einen Namen, öffnen Sie die Konferenz und schicken Sie
              den Link an alle, die dabei sein sollen.
            </p>
            <MeetlingTrial />
          </div>
        </div>
      </section>
      <QuestionsAnswers title="Fragen und Antworten zur Meetling Suite" items={QUESTIONS} />
      <section className="wrap pt-24 lg:pt-28" aria-label="Beratung">
        <div className="rv grid items-center gap-8 bg-ink px-8 py-14 text-paper sm:px-12 lg:grid-cols-[1fr_auto]">
          <div>
            <div className="bar" />
            <h2 className="mt-6 text-[clamp(26px,3vw,38px)] font-bold leading-[1.15]">
              Wir prüfen Ihr Szenario gemeinsam
            </h2>
            <p className="mt-4 max-w-[640px] text-lg leading-relaxed text-ink-3">
              Welche Bausteine Sie brauchen, wo die Suite laufen soll und welche Anforderungen Ihre
              Informationssicherheit stellt: Das klären wir in einem Gespräch.
            </p>
          </div>
          <Link className="btn btn-red justify-self-start" href="/kontakt/">
            Beratung vereinbaren
          </Link>
        </div>
      </section>
      <FaqLink product="Meetling" href="https://meetling.de/resources/faq" label="FAQ auf meetling.de" />
      <div className="pb-24 lg:pb-28" />
      <LlmContext items={LLM_CONTEXT} />
    </>
  );
}
