import fs from "node:fs";
import path from "node:path";
import { contentRoot } from "./content";

export type ProductVersion = { version: string; date?: string };
export type ProductKey = "meetling" | "skib";

/** Standardwerte, wenn der Abruf beim Build fehlschlägt (scripts/fetch-versions.mjs). */
export const DEFAULT_VERSIONS: Record<ProductKey, ProductVersion> = {
  meetling: { version: "1.7", date: "2026-12-10" },
  skib: { version: "5.7", date: "2026-08-12" },
};

const VALID = /^\d+\.\d+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Liest .content/versions.json; ungültige oder fehlende Einträge ersetzt der Standardwert. */
export function productVersions(root = contentRoot()): Record<ProductKey, ProductVersion> {
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(fs.readFileSync(path.join(root, "versions.json"), "utf8")) as Record<string, unknown>;
  } catch {
    /* Datei fehlt: Standardwerte */
  }
  const pick = (key: ProductKey): ProductVersion => {
    const v = data[key] as { version?: unknown; date?: unknown } | undefined;
    if (!v || typeof v.version !== "string" || !VALID.test(v.version)) return DEFAULT_VERSIONS[key];
    return typeof v.date === "string" && DATE.test(v.date)
      ? { version: v.version, date: v.date }
      : { version: v.version };
  };
  return { meetling: pick("meetling"), skib: pick("skib") };
}

/** "1.5" + "2026-09-14" → "1.5, September 2026"; ohne Datum nur "1.5" */
export function formatVersion(v: ProductVersion): string {
  if (!v.date) return v.version;
  const month = new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${v.date}T00:00:00Z`),
  );
  return `${v.version}, ${month}`;
}
