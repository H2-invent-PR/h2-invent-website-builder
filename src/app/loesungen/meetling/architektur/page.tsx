import type { Metadata } from "next";
import Link from "next/link";
import { Img } from "@/components/Img";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { MeetlingSuiteDiagram } from "@/components/MeetlingSuiteDiagram";
import { JsonLd } from "@/components/JsonLd";
import { assetImage, breadcrumbNode, graph, pageMetadata, webPageNode } from "@/lib/seo";

const PATH = "/loesungen/meetling/architektur/";
const TITLE = "Architektur der Meetling Suite – so arbeiten die Anwendungen zusammen";
const DESCRIPTION =
  "Architektur der Meetling Suite: Meetling Admin, Provisioner, Medienserver, Telefonie, Chat, Data Share und E-Mail auf Hardened Kubernetes, auch air-gapped.";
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

export default function Page() {
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Meetling Suite", path: "/loesungen/meetling/" },
    { name: "Architektur", path: PATH },
  ];
  const ld = graph(
    webPageNode({ path: PATH, name: TITLE, description: DESCRIPTION, image: IMAGE, crumbs }),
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
        <Link className="ul" href="/loesungen/meetling/">
          Meetling Suite
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-ink">Architektur</span>
      </nav>
      <section className="wrap pt-14" aria-label="Einleitung">
        <div className="bar hx-bar" />
        <h1 className="hx-1 mt-6 max-w-[900px] text-[clamp(34px,4vw,56px)] font-bold leading-[1.08]">
          So arbeitet die Meetling Suite zusammen
        </h1>
        <p className="hx-2 mt-6 max-w-[760px] text-xl leading-relaxed text-ink-2">
          Für Ihre IT: welche Anwendung welche Aufgabe übernimmt, wie Konferenzen, Telefonie und Mitschriften
          zusammenlaufen und worauf die Suite technisch aufbaut.
        </p>
      </section>
      <section className="wrap pt-6" aria-label="Zusammenspiel der Anwendungen">
        <MeetlingSuiteDiagram />
        <ol className="rv mt-10 grid gap-x-12 gap-y-4 text-[15px] leading-relaxed text-ink-2 md:grid-cols-2">
          {[
            "Teilnehmende planen und betreten Konferenzen über Meetling Admin, im Browser, in der App oder im Outlook-Plugin.",
            "Meetling Admin fordert die Konferenz beim Meetling Provisioner an, der die Medienserver bereitstellt.",
            "Audio und Video laufen direkt zwischen den Teilnehmenden und den Medienservern.",
            "Wer per Telefon teilnimmt, kommt über Meetling Phone und die optionale Meetling Telefoneinwahl in die Konferenz.",
            "Die optionale Meetling Transkription erstellt Mitschriften und gibt sie an Meetling Admin zurück.",
            "Chat, Dateiaustausch und die optionale E-Mail laufen über eigene Anwendungen der Suite, mit einer Anmeldung über Keycloak.",
          ].map((t, i) => (
            <li key={i} className="flex gap-4">
              <span className="nm font-display text-xl font-bold text-signal">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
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
      <section className="wrap py-24 lg:py-28" aria-label="Weiter">
        <Link
          href="/loesungen/meetling/"
          className="arr ul inline-flex items-center gap-2 font-display text-lg font-semibold"
        >
          Zurück zur Meetling Suite <Arrow />
        </Link>
      </section>
    </>
  );
}
