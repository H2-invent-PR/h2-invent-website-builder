// Zentrale Konfiguration der Website h2-invent.com (Domain, Navigation, Kontakt, Metadaten).
export const SITE = {
  id: "h2-invent",
  url: process.env.SITE_URL ?? "https://h2-invent.com",
  name: "H2 invent",
  legalName: "H2 invent GmbH",
  title: "H2 invent – Sichere Kommunikation mit Open Source",
  description:
    "H2 invent entwickelt und betreibt Open-Source-Lösungen für vertrauliche Kommunikation: Videokonferenz, Messenger, Dateiablage und Anmeldung, aus Lörrach.",
  slogan: "Open Source. Digitale Souveränität. Seit Tag eins.",
  locale: "de_DE",
  phone: "07621 9515700",
  phoneIntl: "+4976219515700",
  email: "info@h2-invent.com",
  foundingYear: "2019",
  address: { street: "Gewerbestraße 9", zip: "79539", city: "Lörrach", country: "DE" },
  // Standort wie in den strukturierten Daten der bisherigen Website
  geo: { latitude: 47.6252, longitude: 7.67059 },
  // Profile wie auf der bisherigen Website
  social: [
    { label: "LinkedIn", href: "https://www.linkedin.com/company/88966827" },
    { label: "Instagram", href: "https://www.instagram.com/videocalls.mit.meetling_by.h2" },
    { label: "Facebook", href: "https://www.facebook.com/people/H2-invent-GmbH/100086395461975/" },
  ],
  // Mitgliedschaften wie auf der bisherigen Website (für JSON-LD memberOf und llms.txt)
  memberships: [
    {
      name: "Open Source Business Alliance – Bundesverband für digitale Souveränität e.V.",
      url: "https://osb-alliance.de/mitglied/h2-invent-gmbh",
    },
    { name: "Allianz für Cyber-Sicherheit (BSI)", url: "https://www.allianz-fuer-cybersicherheit.de/" },
  ],
  // Themen für JSON-LD knowsAbout
  topics: [
    "Videokonferenz",
    "Open Source",
    "Digitale Souveränität",
    "Datenschutz",
    "Matrix und Element",
    "Nextcloud",
    "Keycloak",
    "Kubernetes",
    "Jitsi",
    "LiveKit",
  ],
  // Externe Dienste wie auf der bisherigen Website
  statusUrl: "https://status.h2-invent.com/status/h2-cloud",
  jobsUrl: "https://h2-invent.workwise.io/jobsuche",
  // Bewerbungen (Karriereseite /karriere/)
  jobsEmail: "personal@h2-invent.com",
  // Chat-Proxy (siehe chat-proxy/). Leer = Chat zeigt nur den Hinweis zum Anrufen.
  chatEndpoint: process.env.NEXT_PUBLIC_CHAT_ENDPOINT ?? "/api/chat",
} as const;

export const PRODUCTS = [
  {
    slug: "meetling",
    name: "Meetling Suite",
    logo: "logo:meetling",
    href: "/loesungen/meetling/",
    teaser: "Videokonferenz, Chat, Dateien, Telefonie",
  },
  {
    slug: "jitsi-admin",
    name: "Jitsi Admin",
    logo: "logo:jitsi-admin",
    href: "/loesungen/jitsi-admin/",
    teaser: "Jitsi verwalten und betreiben",
  },
  {
    slug: "skib",
    name: "Unsere Schulkindbetreuung",
    logo: "logo:skib",
    href: "/loesungen/skib/",
    teaser: "Ganztagsbetreuung verwalten",
  },
] as const;

// Gestaltete Seiten unter /loesungen/<slug>/ (Inhalte in src/lib/solutions.ts)
export const SERVICES = [
  {
    name: "Element Messenger",
    href: "/loesungen/element-messenger/",
    teaser: "Chat auf Basis von Matrix, Ende-zu-Ende-verschlüsselt",
  },
  { name: "Nextcloud", href: "/loesungen/nextcloud/", teaser: "Dateien teilen und gemeinsam bearbeiten" },
  { name: "Keycloak", href: "/loesungen/keycloak/", teaser: "Eine Anmeldung für alle Anwendungen" },
  {
    name: "Hardened Kubernetes",
    href: "/loesungen/hardened-kubernetes/",
    teaser: "Gehärtet nach Empfehlungen des BSI",
  },
] as const;

export const NAV = [
  { label: "Branchen", href: "/branchen/" },
  { label: "Projekte", href: "/#projekte" },
  { label: "Blog", href: "/blog/" },
  { label: "Tutorials", href: "/tutorials/" },
  { label: "Über uns", href: "/ueber-uns/" },
  { label: "Karriere", href: "/karriere/" },
] as const;

/** Routen, die als Code im Repo liegen. temp-Seiten dürfen diese Pfade nicht belegen. */
export const CODE_ROUTES = [
  "/",
  "/loesungen/",
  "/loesungen/meetling/",
  "/loesungen/meetling/architektur/",
  "/loesungen/jitsi-admin/",
  "/loesungen/skib/",
  "/loesungen/element-messenger/",
  "/loesungen/nextcloud/",
  "/loesungen/keycloak/",
  "/loesungen/hardened-kubernetes/",
  "/branchen/",
  "/branchen/behoerden/",
  "/branchen/kommunen/",
  "/branchen/bildung/",
  "/branchen/gesundheitswesen/",
  "/branchen/industrie-mittelstand/",
  "/karriere/",
  "/ueber-uns/",
  "/ueber-uns/technologien/",
  "/blog/",
  "/tutorials/",
  "/suche/",
];
/** Seiten, die vom Content-Repo in den Code umgezogen sind. Alte temp-Einträge mit diesen Pfaden werden ignoriert. */
export const MOVED_TO_CODE = ["/ueber-uns/"];
export const RESERVED_PREFIXES = [
  "/blog/",
  "/tutorials/",
  "/protect/",
  "/zugriff-verweigert/",
  "/oauth2/",
  "/loesungen/",
  "/branchen/",
  "/img/",
  "/content/",
  "/_next/",
];

/** Entscheidungen zu Suchmaschinen und Sprachmodellen. */
export const SEO = {
  /** Dürfen Trainings-Crawler (GPTBot, ClaudeBot, Google-Extended, …) die öffentlichen Seiten lesen? */
  allowAiTraining: process.env.SEO_ALLOW_AI_TRAINING !== "false",
} as const;
