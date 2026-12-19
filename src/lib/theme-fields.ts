/**
 * Felder des Theme-Konfigurators für die Oberfläche (Beschriftung, Pflicht).
 * Muss zu theme-service/src/schema.mjs passen; tests/unit/theme-service.test.ts prüft das.
 */
export const THEME_FIELDS: readonly { key: string; label: string; required?: boolean }[] = [
  { key: "contact.name", label: "Name für Rückfragen" },
  { key: "contact.phone", label: "Telefonnummer für Rückfragen" },
  { key: "themeKey", label: "Kürzel des Themes" },
  { key: "organisation", label: "Name der Organisation", required: true },
  { key: "meetingUrl", label: "URL des Meetings", required: true },
  { key: "serverId", label: "Server-ID" },
  { key: "header.text", label: "Header-Text" },
  { key: "header.color", label: "Header-Farbe" },
  { key: "support.text", label: "Support im Footer: Text" },
  { key: "support.href", label: "Support im Footer: Link oder E-Mail" },
  { key: "footerLink.text", label: "Optionaler Footer-Link: Text" },
  { key: "footerLink.url", label: "Optionaler Footer-Link: URL" },
  { key: "imprint", label: "URL des Impressums", required: true },
  { key: "privacy", label: "URL der Datenschutzhinweise", required: true },
  { key: "colors.primary", label: "Primäre Farbe", required: true },
  { key: "colors.secondary", label: "Sekundäre Farbe", required: true },
  { key: "badges.organizer", label: "Badge-Farbe Organisator" },
  { key: "badges.scheduling", label: "Badge-Farbe Terminplanung" },
  { key: "badges.internal", label: "Badge-Farbe interne Konferenz" },
  { key: "phone.freeDialIn", label: "Kostenlose Telefoneinwahl aktivieren" },
  { key: "phone.dedicatedDialIn", label: "Individuelle, garantierte Telefoneinwahl beantragen" },
  {
    key: "firewallConfigured",
    label: "Firewall nach den Vorgaben aus den Livekit-Tutorials eingerichtet",
    required: true,
  },
];

export const THEME_ASSETS = [
  { key: "logo", label: "Logo" },
  { key: "favicon", label: "Icon/Favicon" },
  { key: "favoriteLogo", label: "Favoriten-Logo" },
] as const;

export type ThemeAssetKey = (typeof THEME_ASSETS)[number]["key"];

/** Höchstgröße je Bild (wie im Theme-Service) */
export const THEME_MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const themeLabel = (key: string) => THEME_FIELDS.find((f) => f.key === key)?.label ?? key;
