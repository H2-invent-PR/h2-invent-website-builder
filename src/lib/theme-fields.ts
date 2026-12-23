/**
 * Felder des Theme-Formulars kommen zur Laufzeit vom Theme-Service (Fragenkatalog questions.json im Theme-Repo):
 * Schlüssel, Beschriftung, Prüftyp, Pflicht, Höchstlänge, Hilfetext, Abschnitt und Gruppe.
 */
export type ThemeField = {
  key: string;
  label: string;
  type?: "text" | "url" | "href" | "color" | "bool" | "serverId" | "phone" | "slug";
  required?: boolean;
  max?: number;
  help?: string;
  section?: string;
  group?: string;
};

export const THEME_ASSETS = [
  { key: "logo", label: "Logo" },
  { key: "favicon", label: "Icon/Favicon" },
  { key: "favoriteLogo", label: "Favoriten-Logo" },
] as const;

export type ThemeAssetKey = (typeof THEME_ASSETS)[number]["key"];

/** Höchstgröße je Bild (wie im Theme-Service) */
export const THEME_MAX_IMAGE_BYTES = 2 * 1024 * 1024;
