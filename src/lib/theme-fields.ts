/**
 * Felder des Theme-Konfigurators kommen zur Laufzeit vom Theme-Service (Fragenkatalog questions.json im Theme-Repo).
 * Die Oberfläche bekommt davon nur Schlüssel, Beschriftung und Pflicht.
 */
export type ThemeField = { key: string; label: string; required?: boolean };

export const THEME_ASSETS = [
  { key: "logo", label: "Logo" },
  { key: "favicon", label: "Icon/Favicon" },
  { key: "favoriteLogo", label: "Favoriten-Logo" },
] as const;

export type ThemeAssetKey = (typeof THEME_ASSETS)[number]["key"];

/** Höchstgröße je Bild (wie im Theme-Service) */
export const THEME_MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const themeLabel = (fields: readonly ThemeField[], key: string) =>
  fields.find((f) => f.key === key)?.label ?? key;
