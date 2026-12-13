// Zentrale Konfiguration der Website h2-invent.com (Domain, Navigation, Kontakt, Metadaten).
export const SITE = {
  id: "h2-invent",
  url: process.env.SITE_URL ?? "https://h2-invent.com",
  name: "H2 invent",
  legalName: "H2 invent GmbH",
  title: "H2 invent – Sichere Kommunikation unter Ihrer Kontrolle",
  description:
    "H2 invent entwickelt und betreibt Open-Source-Lösungen für vertrauliche Kommunikation: Videokonferenz, Messenger, Dateiablage und Anmeldung, aus Lörrach.",
  slogan: "Open Source. Digitale Souveränität. Seit Tag eins.",
  locale: "de_DE",
  phone: "07621 9515700",
  phoneIntl: "+4976219515700",
  address: { street: "Gewerbestraße 9", zip: "79539", city: "Lörrach", country: "DE" },
  social: [
    { label: "LinkedIn", href: "https://www.linkedin.com/company/h2-invent/" },
    { label: "Instagram", href: "https://www.instagram.com/h2invent/" },
  ],
  // Chat-Proxy (siehe chat-proxy/). Leer = Chat zeigt nur den Hinweis zum Anrufen.
  chatEndpoint: process.env.NEXT_PUBLIC_CHAT_ENDPOINT ?? "/api/chat",
} as const;

export const PRODUCTS = [
  {
    slug: "meetling",
    name: "Meetling",
    logo: "logo:meetling",
    href: "/loesungen/meetling/",
    teaser: "Vertrauliche Videokonferenzen",
  },
  {
    slug: "jitsi-admin",
    name: "Jitsi Admin",
    logo: "logo:jitsi-admin",
    href: "https://jitsi-admin.de/",
    teaser: "Jitsi verwalten und betreiben",
  },
  {
    slug: "skib",
    name: "Unsere Schulkindbetreuung",
    logo: "logo:skib",
    href: "https://unsere-schulkindbetreuung.de/",
    teaser: "Ganztagsbetreuung verwalten",
  },
] as const;

export const SERVICES = [
  { name: "Element Messenger", teaser: "Chat auf Basis von Matrix, Ende-zu-Ende-verschlüsselt" },
  { name: "Nextcloud", teaser: "Dateien teilen und gemeinsam bearbeiten" },
  { name: "Keycloak", teaser: "Eine Anmeldung für alle Anwendungen" },
  { name: "Hardened Kubernetes", teaser: "Gehärtet nach Empfehlungen des BSI" },
] as const;

export const NAV = [
  { label: "Branchen", href: "/#branchen" },
  { label: "Projekte", href: "/#projekte" },
  { label: "Blog", href: "/blog/" },
  { label: "Tutorials", href: "/tutorials/" },
] as const;

/** Routen, die als Code im Repo liegen. temp-Seiten dürfen diese Pfade nicht belegen. */
export const CODE_ROUTES = ["/", "/loesungen/meetling/", "/blog/", "/tutorials/", "/suche/"];
export const RESERVED_PREFIXES = ["/blog/", "/tutorials/", "/protect/", "/loesungen/", "/img/", "/content/", "/_next/"];
