import type { Metadata } from "next";
import Link from "next/link";
import { Img, Logo } from "@/components/Img";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { formatVersion, productVersions } from "@/lib/versions";
import { FaqLink } from "@/components/FaqLink";
import { MeetlingTrial } from "@/components/MeetlingTrial";
import { MeetlingSuiteDiagram } from "@/components/MeetlingSuiteDiagram";
import { JsonLd } from "@/components/JsonLd";
import { abs, assetImage, breadcrumbNode, graph, ID, imageObject, pageMetadata, webPageNode } from "@/lib/seo";

const PATH = "/loesungen/meetling/";
const TITLE = "Meetling Suite – sichere Kommunikation für den Hochsicherheitsbereich";
const DESCRIPTION =
  "Meetling Suite: Videokonferenz, Chat, Dateien, Telefonie und E-Mail aus Open Source, cloud-nativ auf Hardened Kubernetes, auch air-gapped und On-Premise.";
const IMAGE = assetImage("videocall", "Laptop mit laufender Meetling-Konferenz");

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH, image: IMAGE });

const FEATURES = [
  ["Ende-zu-Ende-Verschlüsselung", "Gespräche bleiben vertraulich, auch gegenüber dem Betreiber."],
  [
    "Hot Standby",
    "Mehrere Geräte einer Person treten als ein Teilnehmer bei. Fällt ein Gerät aus, geht es nahtlos auf dem anderen weiter. Seit 1.7.",
  ],
  ["Ad-hoc-Konferenzen", "Spontane Konferenzen per Schnellwahl, mit dem Chrome-Plugin und der Browser-App. Seit 1.7."],
  ["Outlook-Plugin", "Meetling ist über das Plugin direkt im Kalender von Outlook Classic integriert. Seit 1.6."],
  [
    "Telefoneinwahl",
    "Auch die hochsichere Videokonferenz ist per Telefon erreichbar, mit Raum-PIN, persönlicher PIN und vorgeschalteter Lobby. Seit 1.6.",
  ],
  ["Transkription", "Mitschriften mit Whisper und Mistral. Seit 1.5."],
  ["Secure-Document-Share", "Dokumente während der Konferenz sicher teilen. Seit 1.4."],
  ["Anmeldung über Keycloak", "Mitarbeitende melden sich mit dem bestehenden Konto an."],
] as const;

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
    name: "Jitsi Admin Customized",
    base: "Jitsi Admin",
    text: "Das Herz der Suite: Konferenzen planen, Räume und Teilnehmende verwalten, Lobby und Einladungen. Angepasst an Ihre Organisation.",
    href: "/loesungen/jitsi-admin/",
  },
  {
    name: "Livekit Provisioner Backends",
    base: "Livekit",
    text: "Stellen die Livekit-Medienserver für jede Konferenz bereit. So bleiben auch große Runden stabil.",
  },
  {
    name: "Livekit Telefonanlagen-Integration",
    base: "Livekit, SIP",
    text: "Holt Telefonteilnehmende in die Konferenz, mit Raum-PIN, persönlicher PIN und vorgeschalteter Lobby.",
    optional: true,
  },
  {
    name: "Jitsi Admin Transkription",
    base: "Whisper, Mistral",
    text: "Erstellt auf Wunsch Mitschriften der Konferenz und legt sie in Jitsi Admin ab.",
    optional: true,
  },
  {
    name: "Meetling Chat",
    base: "Matrix, Element",
    text: "Ende-zu-Ende-verschlüsselter Chat für Teams und Organisationen, vor, während und nach der Konferenz.",
    href: "/loesungen/element-messenger/",
  },
  {
    name: "Meetling Data Share",
    base: "Nextcloud",
    text: "Dateien sicher teilen und gemeinsam bearbeiten, auf Servern unter Ihrer Kontrolle.",
    href: "/loesungen/nextcloud/",
  },
  {
    name: "Meetling Phone",
    base: "Asterisk",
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
        ...FEATURES.map(([t, d]) => `${t}: ${d}`),
      ],
      publisher: { "@id": ID.org },
      author: { "@id": ID.org },
    },
    breadcrumbNode(PATH, crumbs),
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
                Die Meetling Suite für den Hochsicherheitsbereich
              </h1>
              <p className="hx-2 mt-6 max-w-[540px] text-xl leading-relaxed text-ink-2">
                Videokonferenz, Chat, Dateiaustausch, Telefonie und optional E-Mail aus Open-Source-Anwendungen.
                Cloud-nativ auf Hardened Kubernetes, in einer hochsicheren deutschen Cloud, On-Premise oder in der H2
                invent Cloud, auch air-gapped.
              </p>
              <div className="hx-3 mt-9 flex flex-wrap gap-3.5">
                <a className="btn btn-red" href="#kostenlos-testen">
                  Meetling testen
                </a>
                <Link className="btn btn-line" href="/#kontakt">
                  Demo vereinbaren
                </Link>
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
      </section>
      <section className="wrap pt-24 lg:pt-28" aria-label="Zusammenspiel der Anwendungen">
        <SectionHead title="So arbeitet die Suite zusammen" />
        <MeetlingSuiteDiagram />
        <ol className="rv mt-10 grid gap-x-12 gap-y-4 text-[15px] leading-relaxed text-ink-2 md:grid-cols-2">
          {[
            "Teilnehmende planen und betreten Konferenzen über Jitsi Admin, im Browser, in der App oder im Outlook-Plugin.",
            "Jitsi Admin fordert die Konferenz beim Livekit Provisioner an, der die Medienserver bereitstellt.",
            "Audio und Video laufen direkt zwischen den Teilnehmenden und den Livekit-Medienservern.",
            "Wer per Telefon teilnimmt, kommt über Meetling Phone (Asterisk) und die optionale Telefonanlagen-Integration in die Konferenz.",
            "Die optionale Transkription erstellt Mitschriften und gibt sie an Jitsi Admin zurück.",
            "Chat, Dateiaustausch und die optionale E-Mail laufen über eigene Anwendungen der Suite, mit einer Anmeldung über Keycloak.",
          ].map((t, i) => (
            <li key={i} className="flex gap-4">
              <span className="nm font-display text-xl font-bold text-signal">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="mt-24 bg-tint lg:mt-28" aria-label="Betrieb">
        <div className="wrap py-24">
          <SectionHead title="Cloud-nativ auf Hardened Kubernetes" />
          <p className="rv mt-6 max-w-[760px] text-lg leading-relaxed text-ink-2">
            Alle Anwendungen der Suite laufen als Container auf unserem gehärteten Kubernetes. Sie wählen, wo:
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
      <section className="wrap pt-24 lg:pt-28" aria-label="Funktionen">
        <SectionHead title="Was die Videokonferenz kann" />
        <div className="mt-12 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([t, d], i) => (
            <div key={t} className={`tile rv d${i % 3} px-7 pb-9 pt-8`}>
              <div className="bar" />
              <h3 className="mt-6 text-xl font-bold leading-tight">{t}</h3>
              <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-24 bg-tint lg:mt-28">
        <div className="wrap grid items-center gap-12 py-24 lg:grid-cols-2 lg:gap-16">
          <div className="rv">
            <div className="bar" />
            <h2 className="mt-6 text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">Neu in Version 1.7</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Mit Hot Standby treten mehrere Geräte einer Person als ein Teilnehmer bei. Bricht ein Gerät ab, schwenkt
              die Konferenz nahtlos auf das andere. Ad-hoc-Konferenzen starten Sie mit dem Chrome-Plugin und der
              Browser-App per Schnellwahl.
            </p>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">
              Seit Version 1.6 ist Meetling über das Outlook-Plugin direkt im Kalender von Outlook Classic. Die
              hochsichere Videokonferenz ist per Telefon erreichbar, mit Raum-PIN, persönlicher PIN und vorgeschalteter
              Lobby.
            </p>
            <Link href="/blog/" className="arr ul mt-7 inline-flex items-center gap-2 font-display font-semibold">
              Neuigkeiten im Blog <Arrow />
            </Link>
          </div>
          <div className="rv d1 h-[260px] overflow-hidden sm:h-[420px]">
            <Img
              name="team"
              alt="Entwickler arbeiten an Laptops im Büro"
              sizes="(min-width: 1024px) 620px, 100vw"
              className="size-full object-cover"
            />
          </div>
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
      <FaqLink product="Meetling" href="https://meetling.de/resources/faq" label="FAQ auf meetling.de" />
      <div className="pb-24 lg:pb-28" />
    </>
  );
}
