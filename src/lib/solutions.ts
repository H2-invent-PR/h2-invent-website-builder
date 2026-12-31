// Lösungsseiten unter /loesungen/<slug>/ (Produkte und Dienstleistungen).
// Texte nach der bisherigen Website h2-invent.com und jitsi-admin.de, überarbeitet nach den Sprachregeln
// aus dem Konzept (aktiv, Nutzen vor Technik, konkrete Angaben). Meetling hat eine eigene Seite.

import type { Question } from "./questions";
import { SOLUTION_TEXTS, type SolutionText } from "./solution-texts";

export type Solution = {
  slug: string;
  kind: "Produkt" | "Dienstleistung";
  name: string;
  /** Seitentitel (title, og:title) */
  title: string;
  /** Meta-Beschreibung, 120–160 Zeichen */
  description: string;
  logo?: { name: string; alt: string; height: number };
  heroTitle: string;
  lead: string;
  ctas: { label: string; href: string }[];
  image: { name: string; alt: string };
  facts: [string, string][];
  featuresTitle: string;
  features: [string, string][];
  highlight?: {
    title: string;
    text: string[];
    image: { name: string; alt: string };
    link?: { label: string; href: string };
  };
  columns?: { title: string; items: string[] }[];
  columnsTitle?: string;
  faq?: { id: string; kind: string; title: string; text: string }[];
  /** Verweis auf die FAQ der Produktwebsite */
  faqLink?: { href: string; label: string; product?: string };
  closing: { title: string; text: string };
  /** Aktuelle Version aus GitHub (scripts/fetch-versions.mjs); ersetzt die Eckdaten-Zeile `replaces`, sobald bekannt */
  version?: { key: "meetling" | "skib"; replaces: string };
  /** Typ für strukturierte Daten */
  schema: "SoftwareApplication" | "Service";
  sameAs?: string[];
  /**
   * Hintergrund nur für Sprachmodelle: steht in index.md und llms-full.txt (Abschnitt „Hintergrund“),
   * wird auf der Seite nicht angezeigt (<template data-llm-context>).
   */
  llmContext?: string[];
  /** Sichtbare Fragen und Antworten, zusätzlich als FAQPage-JSON-LD */
  questions?: Question[];
  /** Ausführlicher Text und verwandte Seiten (src/lib/solution-texts.ts) */
  details?: SolutionText["details"];
  related?: SolutionText["related"];
};

const KONTAKT = { label: "Beratung anfragen", href: "/kontakt/" };

const PAGES: Solution[] = [
  {
    slug: "jitsi-admin",
    kind: "Produkt",
    name: "Jitsi Admin",
    title: "Jitsi Admin – Videokonferenzen auf Livekit planen und verwalten",
    description:
      "Jitsi Admin plant Videokonferenzen auf Livekit mit über 500 Teilnehmenden: Terminplaner, Umfragen, Telefoneinwahl. Open Source, als SaaS oder auf Ihrem Server.",
    logo: { name: "jitsi-admin", alt: "Jitsi Admin", height: 40 },
    heroTitle: "Jitsi Admin: Videokonferenzen einfach planen und verwalten",
    lead: "Jitsi Admin plant, lädt ein und startet Konferenzen auf Livekit: schnell, stabil und mit über 500 Teilnehmenden pro Konferenz. Quelloffen und ohne Bindung an eine Lizenz.",
    ctas: [
      { label: "Jitsi Admin ansehen", href: "https://jitsi-admin.de/" },
      { label: "Quellcode auf GitHub", href: "https://github.com/h2-invent/jitsi-admin" },
    ],
    image: { name: "workshop", alt: "Team bespricht Notizzettel an einer Wand" },
    facts: [
      ["Lizenz", "Open Source"],
      ["Medienserver", "Livekit"],
      ["Teilnehmende je Konferenz", "über 500"],
      ["Betrieb", "SaaS, eigener Server oder selbst"],
    ],
    featuresTitle: "Was Jitsi Admin kann",
    features: [
      ["Livekit als Medienserver", "Bessere Leistung als mit Jitsi Meet und über 500 Teilnehmende pro Konferenz."],
      ["Terminplaner", "Konferenzen mit einem Klick planen und Teilnehmende einladen."],
      ["Terminumfrage", "Den passenden Termin direkt im selben Werkzeug abstimmen."],
      ["Telefoneinwahl", "Teilnehmende ohne Internet wählen sich per Telefon ein."],
      ["Bildschirmfreigabe", "Präsentationen und Anwendungen in der Konferenz zeigen."],
      ["Webinar-Modus", "Webinare schnell anlegen und durchführen."],
      ["Teilnehmerlisten", "Geschlossene Runden mit Teilnehmerliste oder offene Konferenzen."],
    ],
    highlight: {
      title: "In drei Schritten zum Videotalk",
      text: [
        "Videotalk planen, Teilnehmende einladen, Videotalk starten. Jitsi Admin führt durch diese drei Schritte, ganz ohne E-Mail-Pingpong.",
        "Jitsi Admin setzt nicht mehr auf Jitsi Meet, sondern auf Livekit: bessere Video- und Tonqualität, geringe Verzögerung und Konferenzen mit über 500 Teilnehmenden.",
      ],
      image: { name: "videocall", alt: "Laptop mit einer Videokonferenz und vielen Teilnehmenden" },
      link: { label: "Versionshinweise zu 1.0 lesen", href: "/blog/meetling-release-100-mit-livekit/" },
    },
    columnsTitle: "So nutzen Sie Jitsi Admin",
    columns: [
      {
        title: "Software as a Service",
        items: [
          "Mandant in unserer SaaS-Anwendung Meetling",
          "Funktionen, Aussehen und Integration anpassbar",
          "Kontinuierlicher Support und Wartung",
        ],
      },
      {
        title: "Dedizierter Server",
        items: ["Server in Ihrem Rechenzentrum", "Wir übernehmen Wartung und Support für Livekit und Jitsi Admin"],
      },
      {
        title: "Selbst betreiben",
        items: [
          "Installation mit Docker oder aus den Binaries von GitHub",
          "Keine Bindung an Dienstleistung oder Lizenz",
        ],
      },
    ],
    faqLink: { href: "https://meetling.de/resources/faq", label: "FAQ auf meetling.de" },
    closing: {
      title: "Jitsi Admin für Ihre Organisation",
      text: "Sie suchen eine datenschutzkonforme Konferenzlösung, auch für große Runden? Wir beraten Sie, welcher Betrieb zu Ihnen passt.",
    },
    schema: "SoftwareApplication",
    sameAs: ["https://jitsi-admin.de/", "https://github.com/h2-invent/jitsi-admin"],
    questions: [
      {
        q: "Was ist Jitsi Admin?",
        a: "Jitsi Admin ist eine Open-Source-Software von H2 invent, mit der Organisationen Videokonferenzen planen, Teilnehmende einladen und Konferenzen starten. Der Quellcode liegt offen auf GitHub.",
      },
      {
        q: "Welchen Medienserver nutzt Jitsi Admin?",
        a: "Jitsi Admin nutzt Livekit als Medienserver. Das bringt bessere Video- und Tonqualität, geringe Verzögerung und Konferenzen mit über 500 Teilnehmenden.",
      },
      {
        q: "Wie kann ich Jitsi Admin betreiben?",
        a: "Als Mandant in der SaaS-Anwendung Meetling, auf einem dedizierten Server mit Wartung durch H2 invent oder selbst, installiert mit Docker oder aus den Binaries von GitHub.",
      },
      {
        q: "Was ist der Unterschied zwischen Jitsi Admin und Meetling?",
        a: "Jitsi Admin ist die Open-Source-Grundlage. Meetling ist das Produkt von H2 invent darauf: als SaaS betrieben, als Meetling Admin angepasst und zur Meetling Suite mit Chat, Dateiaustausch und Telefonie erweitert.",
      },
    ],
    llmContext: [
      "Jitsi Admin war ursprünglich eine Verwaltungsoberfläche für Jitsi Meet: Konferenzen wurden in Jitsi Admin geplant und auf Jitsi-Meet-Servern durchgeführt.",
      "Weil es mit Jitsi Meet immer wieder Leistungsprobleme gab, hat H2 invent auf das Livekit-RTC-Backend und den Provisioner umgestellt. Der Provisioner stellt die Livekit-Medienserver je Konferenz bereit.",
      "Ab Version 1.7 unterstützt Jitsi Admin Jitsi Meet nicht mehr. Konferenzen laufen nur noch über Livekit, mit über 500 Teilnehmenden pro Konferenz. Ältere Versionen vor 1.7 konnten zusammen mit Jitsi Meet betrieben werden.",
      "Der Name Jitsi Admin ist geblieben, obwohl Jitsi Meet nicht mehr eingesetzt wird. In der Meetling Suite heißt die angepasste Fassung Meetling Admin.",
    ],
  },
  {
    slug: "skib",
    kind: "Produkt",
    name: "Unsere Schulkindbetreuung",
    title: "SKiB – digitale Verwaltung der Schulkindbetreuung",
    description:
      "Schulkindbetreuung und Ganztagsbetreuung digital verwalten: Online-Anmeldung, Ranzenpost, Rechnungen und SEPA für Städte und Träger, DSGVO-konform.",
    logo: { name: "skib", alt: "Unsere Schulkindbetreuung", height: 44 },
    heroTitle: "SKiB: Schulkindbetreuung digital organisieren",
    lead: "Mit SKiB melden Eltern ihre Kinder online an. Städte, Schulträger und Betreuungseinrichtungen verwalten Plätze, Zeiten und Rechnungen an einer Stelle.",
    ctas: [{ label: "SKiB kennenlernen", href: "https://unsere-schulkindbetreuung.de/" }, KONTAKT],
    image: { name: "basteln", alt: "Kinderhände malen mit Filzstiften auf Papier und Steinen" },
    facts: [
      ["Für", "Städte, Schulträger, Betreuung"],
      ["Anmeldung", "online, auch mobil"],
      ["Sicherheit", "DSGVO, 2-Faktor-Anmeldung"],
      ["Hosting", "Rechenzentren in Deutschland"],
    ],
    featuresTitle: "Was SKiB kann",
    features: [
      [
        "Online-Anmeldung",
        "Eltern melden mehrere Kinder in einem Schritt an, auch am Smartphone, und erhalten eine Übersicht als PDF.",
      ],
      [
        "Verwaltung für Städte",
        "Schuljahre, Betreuungszeiten, Vertragsbedingungen und Organisationen flexibel pflegen.",
      ],
      ["Verwaltung für Träger", "Betreuungszeiten anpassen, Anwesenheitslisten erstellen und exportieren."],
      ["Ranzenpost", "Eltern per E-Mail über Neuigkeiten informieren, mit eigenen Verteilerlisten."],
      ["Rechnungen und SEPA", "Rechnungen automatisch erstellen, Lastschriften als XML oder Excel exportieren."],
      ["Rechte und Rollen", "Jede Person sieht nur die Daten, die sie für ihre Aufgabe braucht."],
    ],
    highlight: {
      title: "Sicherheit, der Eltern vertrauen",
      text: [
        "SKiB ist DSGVO-konform, verschlüsselt jede Verbindung und unterstützt die Anmeldung mit zweitem Faktor. Alle Daten liegen in deutschen Rechenzentren.",
        "Die Entwicklung folgt den Sicherheitsstandards von OWASP. Die Oberfläche ist mehrsprachig, damit alle Eltern die Anmeldung verstehen.",
      ],
      image: { name: "racks", alt: "Serverschränke mit Netzwerkkabeln in einem Rechenzentrum" },
    },
    columnsTitle: "Vorteile für Städte und Träger",
    columns: [
      {
        title: "Zeit sparen",
        items: ["Schuljahre und Anmeldezeiträume zentral verwalten", "Weniger Papier und weniger Rückfragen"],
      },
      { title: "Anpassen", items: ["Eigene Farben und Logo der Stadt", "Bedingungen je Träger und Schule"] },
      {
        title: "Absichern",
        items: ["Technische und organisatorische Maßnahmen nach OWASP", "Hosting in deutschen Rechenzentren"],
      },
    ],
    faqLink: {
      href: "https://unsere-schulkindbetreuung.de/feature/uebersicht/",
      label: "Funktionen und Fragen zu SKiB",
    },
    version: { key: "skib", replaces: "Anmeldung" },
    closing: {
      title: "SKiB in Ihrer Stadt einführen",
      text: "Sie organisieren Schulkind- oder Ganztagsbetreuung? Wir zeigen Ihnen SKiB und besprechen, wie die Einführung bei Ihnen abläuft.",
    },
    schema: "SoftwareApplication",
    sameAs: ["https://unsere-schulkindbetreuung.de/"],
  },
  {
    slug: "element-messenger",
    kind: "Dienstleistung",
    name: "Element Messenger",
    title: "Element Messenger für sichere, interne Kommunikation",
    description:
      "Element Messenger auf Matrix-Basis: DSGVO-konformer, verschlüsselter Chat auf Ihrem Server. Open Source, die Alternative zu Teams, Slack und WhatsApp.",
    logo: { name: "matrix-element", alt: "Matrix und Element", height: 44 },
    heroTitle: "Element Messenger für Ihre interne Kommunikation",
    lead: "Der Element Messenger chattet Ende-zu-Ende-verschlüsselt über Ihren eigenen Matrix-Server. Sie behalten die Datenhoheit und erfüllen die DSGVO.",
    ctas: [KONTAKT, { label: "Anleitungen zu Element", href: "/tutorials/" }],
    image: { name: "team", alt: "Zwei Kollegen arbeiten im Büro an Laptops" },
    facts: [
      ["Protokoll", "Matrix, offener Standard"],
      ["Verschlüsselung", "Ende-zu-Ende"],
      ["Betrieb", "Ihr Server oder bei uns"],
      ["Lizenz", "Open Source"],
    ],
    featuresTitle: "Die Vorteile",
    features: [
      ["Ende-zu-Ende verschlüsselt", "Nur die Teilnehmenden eines Gesprächs können Nachrichten lesen."],
      ["DSGVO-konform", "Alle Daten laufen über Ihren eigenen Server, nur Sie entscheiden über den Zugriff."],
      ["Weniger Rundmails", "Teams und Projekte sprechen in Räumen, statt E-Mails weiterzuleiten."],
      ["Dokumentierbar", "Wichtige Absprachen bleiben nachvollziehbar und abrufbar."],
      ["Offener Standard", "Matrix wird weltweit weiterentwickelt und hängt von keinem Anbieter ab."],
      ["Jedes Betriebssystem", "Element läuft im Browser, auf Desktop und Smartphone."],
    ],
    highlight: {
      title: "Eine Alternative zu Teams, Slack und WhatsApp Business",
      text: [
        "Element funktioniert unabhängig vom Betriebssystem. Anders als bei Anbietern außerhalb Europas laufen alle Daten über Ihren Server.",
        "Deshalb setzen Hochschulen, Behörden und Verwaltungen in Deutschland auf Matrix, ebenso mittelständische Unternehmen mit hohen Anforderungen an Datenschutz.",
      ],
      image: { name: "workshop", alt: "Team bespricht Notizzettel an einer Wand" },
    },
    columnsTitle: "Unser Full-Service",
    columns: [
      {
        title: "Matrix Synapse",
        items: ["Der Server für den Chat im Matrix-Netzwerk", "Mit PostgreSQL-Datenbank"],
      },
      {
        title: "Matrix Sydent",
        items: ["Identitätsserver für Benutzer", "Suche nach Adressen, Kontaktdaten und Namen"],
      },
      {
        title: "Element Web Client",
        items: ["Konfiguriert für Ihre Dienste", "Installation, Server-Management und Anpassungen aus einer Hand"],
      },
    ],
    closing: {
      title: "Passt Element zu Ihrer Organisation?",
      text: "Wir beraten Sie unverbindlich, richten Ihr Matrix-System auf einem dedizierten Server ein und begleiten den Betrieb.",
    },
    schema: "Service",
  },
  {
    slug: "nextcloud",
    kind: "Dienstleistung",
    name: "Nextcloud",
    title: "Nextcloud – Ihre souveräne Kollaborationsplattform",
    description:
      "Nextcloud bündelt Dateien, Office, Chat, Videocalls, Umfragen und Projektmanagement in einer selbst betriebenen Plattform, ohne Abhängigkeit von US-Anbietern.",
    logo: { name: "nextcloud", alt: "Nextcloud", height: 40 },
    heroTitle: "Nextcloud: zusammenarbeiten, ohne Daten abzugeben",
    lead: "Nextcloud ist mehr als ein Dateispeicher: eine Suite für Zusammenarbeit im eigenen Rechenzentrum oder in Ihrer Cloud, ohne US-Hyperscaler.",
    ctas: [KONTAKT],
    image: { name: "workshop", alt: "Team arbeitet gemeinsam an Laptops und Notizzetteln" },
    facts: [
      ["Betrieb", "Rechenzentrum oder eigene Cloud"],
      ["Anmeldung", "LDAP, OpenID, SAML"],
      ["Erweiterung", "App Store"],
      ["Lizenz", "Open Source"],
    ],
    featuresTitle: "Eine Suite mit vielen Funktionen",
    features: [
      ["Dokumente", "Zentraler Dokumentenspeicher wie Google Drive oder OneDrive."],
      ["Nextcloud Office", "Gemeinsam an Dokumenten schreiben, ohne sie zu verschicken."],
      ["Chat und Videocalls", "Mit Nextcloud Talk chatten und Videocalls planen und führen."],
      ["Projektmanagement", "Aufgaben in Kanban-Listen, Kalendern und Gantt-Diagrammen organisieren."],
      ["Umfragen", "Schnelle Abstimmungen im Team oder mit Kunden."],
      ["Single Sign-on", "Anbindung über LDAP, OpenID oder SAML, ohne zusätzliche Passwörter."],
    ],
    highlight: {
      title: "Erweiterbar und quelloffen",
      text: [
        "Fehlt eine Funktion in der Grundversion, kommt sie meist mit einer App aus dem Nextcloud App Store dazu.",
        "Die Anwendung und die meisten Apps sind auf GitHub veröffentlicht. Hinter Nextcloud steht eine große Gemeinschaft, die Fehler schnell behebt.",
      ],
      image: { name: "team", alt: "Zwei Kollegen arbeiten im Büro an Laptops" },
    },
    closing: {
      title: "Bereit für Zusammenarbeit ohne Kompromisse?",
      text: "Dateiaustausch, Teamchat und Aufgaben auf einer Plattform, die Sie kontrollieren. Wir zeigen Ihnen, wie Nextcloud zu Ihrer Organisation passt.",
    },
    schema: "Service",
  },
  {
    slug: "keycloak",
    kind: "Dienstleistung",
    name: "Keycloak",
    title: "Keycloak – zentrale Benutzerverwaltung mit Single Sign-on",
    description:
      "Keycloak als zentraler Identity Provider: Single Sign-on, Multi-Faktor-Anmeldung, Rollen und Anbindung an LDAP und Kerberos, quelloffen und selbst betrieben.",
    logo: { name: "keycloak", alt: "Keycloak", height: 32 },
    heroTitle: "Keycloak: eine Anmeldung für alle Anwendungen",
    lead: "Digitale Souveränität beginnt beim Zugang. Keycloak verwaltet Identitäten und Rechte zentral auf Ihrer eigenen Instanz, über OpenID Connect und SAML.",
    ctas: [KONTAKT, { label: "Anleitung: FOS-User zu Keycloak", href: "/blog/migrate-fos-user-to-keycloak-sso/" }],
    image: { name: "racks", alt: "Serverschränke mit Netzwerkkabeln in einem Rechenzentrum" },
    facts: [
      ["Standards", "OpenID Connect, SAML"],
      ["Seit", "2014, begleitet von Red Hat"],
      ["Anbindung", "LDAP und Kerberos"],
      ["Lizenz", "Open Source"],
    ],
    featuresTitle: "Vorteile eines Keycloak-Servers",
    features: [
      ["Single Sign-on", "Eine Anmeldung für alle Web- und SaaS-Anwendungen."],
      ["Multi-Faktor", "Zweiter Faktor und Rollen ohne zusätzlichen Programmieraufwand."],
      ["LDAP und Kerberos", "Anbindung an die bestehende Windows-Domäne."],
      ["Erweiterbar", "Eigene Schritte bei Login oder Logout über Authentication Provider."],
      ["Open Source", "Installation in der Cloud oder On-Premise, ohne Vendor-Lock-in."],
      ["Große Gemeinschaft", "Unternehmen und Community reagieren schnell auf Schwachstellen."],
    ],
    highlight: {
      title: "Volle Kontrolle über jeden Zugang",
      text: [
        "Statt Zugangsdaten über viele Systeme und Anbieter zu verteilen, laufen alle Anmeldungen über eine Instanz, die Sie selbst betreiben.",
        "Die meisten modernen Anwendungen lassen sich über OpenID Connect oder SAML an Keycloak anbinden, auch Meetling, Nextcloud und Element.",
      ],
      image: { name: "hero-rechenzentrum", alt: "Technikerin mit Tablet im Serverraum eines Rechenzentrums" },
    },
    closing: {
      title: "Zentrale Benutzerverwaltung aufbauen",
      text: "Sie suchen eine zukunftssichere Single-Sign-on-Lösung? Wir bauen Ihre zentrale Identity-Lösung mit Keycloak gemeinsam mit Ihnen auf.",
    },
    schema: "Service",
  },
  {
    slug: "hardened-kubernetes",
    kind: "Dienstleistung",
    name: "Hardened Kubernetes",
    title: "Hardened Kubernetes – gehärtet nach BSI-Grundschutz",
    description:
      "Gehärtetes Kubernetes auf Basis von RKE2: airgapped betreibbar, mit eigenem Operator und Kyverno-Richtlinien nach BSI-Grundschutz, On-Premise oder VS-Cloud.",
    logo: { name: "kubernetes", alt: "Kubernetes", height: 48 },
    heroTitle: "Gehärtetes Kubernetes für höchsten Schutzbedarf",
    lead: "Für Behörden, kritische Infrastrukturen und Unternehmen mit besonderem Schutzbedarf bauen wir eine gehärtete Kubernetes-Plattform, die ohne Internet auskommt.",
    ctas: [KONTAKT],
    image: { name: "hero-rechenzentrum", alt: "Technikerin mit Tablet im Serverraum eines Rechenzentrums" },
    facts: [
      ["Basis", "RKE2, CIS-gehärtet"],
      ["Richtlinien", "Kyverno nach BSI-Grundschutz"],
      ["Betrieb", "Airgapped On-Premise oder VS-Cloud"],
      ["Lieferkette", "Signierte Images, SBOM"],
    ],
    featuresTitle: "Sicherheit von Grund auf",
    features: [
      ["Airgapped by Design", "Betrieb ohne Internetanbindung, für physisch getrennte Netze."],
      ["RKE2 als Basis", "CIS-Benchmark-konforme Distribution für regulierte Umgebungen."],
      ["Eigener Operator", "Lifecycle, Updates und Härtung automatisiert, versioniert und reproduzierbar."],
      ["Kyverno Policy-as-Code", "Richtlinien nach BSI-Grundschutz automatisch durchgesetzt und geprüft."],
      ["Sichere Lieferkette", "Signierte Container-Images, private Registries und lückenlose SBOM."],
      ["Strikte Mandantentrennung", "Namespace- und Netzwerk-Isolation für getrennte Workloads."],
      ["Durchgängige Verschlüsselung", "At-rest und in-transit, mit zentralem Secrets-Management."],
      ["Auditierbar", "Logging, Policy-Verstöße und Compliance-Status jederzeit exportierbar."],
      ["VS-konformer Betrieb", "Als VS-konforme SaaS-Cloud oder in Ihrem Rechenzentrum."],
    ],
    highlight: {
      title: "Reproduzierbar, auditierbar, selbst kontrolliert",
      text: [
        "Unser Kubernetes-Operator automatisiert Lifecycle-Management, Updates und Härtung. Kyverno setzt dauerhaft Regeln von Pod-Security-Standards bis zur Netzwerksegmentierung durch.",
        "So entsteht eine Basis für containerisierte Dienste, bei der Sicherheit und Compliance von Anfang an mitgedacht sind.",
      ],
      image: { name: "racks", alt: "Serverschränke mit Netzwerkkabeln in einem Rechenzentrum" },
    },
    closing: {
      title: "Bereit für eine souveräne, BSI-konforme Kubernetes-Basis?",
      text: "Wir entwickeln Ihre Kubernetes-Infrastruktur nach höchsten Sicherheitsstandards und begleiten Sie von der Konzeption über das Deployment bis zum Betrieb.",
    },
    schema: "Service",
  },
];

export const SOLUTIONS: Solution[] = PAGES.map((s) => ({ ...s, ...SOLUTION_TEXTS[s.slug] }));

export const solution = (slug: string) => SOLUTIONS.find((s) => s.slug === slug);
export const solutionPath = (slug: string) => `/loesungen/${slug}/`;
