/** Meta-Beschreibung der Seite /loesungen/meetling/ (auch in llms.txt) */
export const MEETLING_DESCRIPTION =
  "Meetling Suite: Videokonferenz, Chat, Dateien, Telefonie und E-Mail aus Open Source, cloud-nativ auf Hardened Kubernetes, auch air-gapped und On-Premise.";

/** Basisadresse für spontane Meetling-Konferenzen zum kostenlosen Testen. */
export const MEETLING_ROOM_BASE = "https://app.meetling.de/m/";

/**
 * Macht aus einem frei gewählten Konferenznamen einen Namen für die URL:
 * Kleinbuchstaben, Umlaute ausgeschrieben, alles außer a–z und 0–9 wird zu einem Bindestrich.
 */
export function meetlingRoomName(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
}

/** Link zur Konferenz oder null, wenn der Name nichts Verwertbares enthält. */
export function meetlingRoomUrl(input: string): string | null {
  const name = meetlingRoomName(input);
  return name ? `${MEETLING_ROOM_BASE}${name}` : null;
}
