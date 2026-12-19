// Prüfung hochgeladener Logos: nur PNG oder JPEG, höchstens 2 MB, plausible Abmessungen.

export const ASSETS = Object.freeze({
  logo: { label: "Logo", min: 32, max: 4096 },
  favicon: { label: "Icon/Favicon", min: 16, max: 1024 },
  favoriteLogo: { label: "Favoriten-Logo", min: 32, max: 4096 },
});
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/**
 * Liest Typ und Größe aus den ersten Bytes, ohne das Bild zu dekodieren.
 * @param {Buffer} buf
 * @returns {{ type: "png" | "jpeg", width: number, height: number } | null}
 */
export function sniffImage(buf) {
  if (buf.length > 24 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    if (buf.subarray(12, 16).toString("latin1") !== "IHDR") return null;
    return { type: "png", width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      // SOF0–SOF15 außer DHT (C4), JPG (C8), DAC (CC)
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return { type: "jpeg", height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  }
  return null;
}

/**
 * Prüft ein hochgeladenes Bild (Base64).
 * @param {keyof typeof ASSETS} kind
 * @param {unknown} data Base64 ohne Data-URL-Präfix
 * @returns {{ ok: true, buf: Buffer, ext: "png" | "jpg" } | { ok: false, error: string }}
 */
export function checkImage(kind, data) {
  const spec = ASSETS[kind];
  if (typeof data !== "string" || !/^[A-Za-z0-9+/=\s]+$/.test(data))
    return { ok: false, error: `${spec.label}: ungültige Daten` };
  const buf = Buffer.from(data, "base64");
  if (buf.length === 0) return { ok: false, error: `${spec.label}: leer` };
  if (buf.length > MAX_IMAGE_BYTES) return { ok: false, error: `${spec.label}: größer als 2 MB` };
  const img = sniffImage(buf);
  if (!img) return { ok: false, error: `${spec.label}: nur PNG oder JPEG` };
  if (img.width < spec.min || img.height < spec.min || img.width > spec.max || img.height > spec.max)
    return { ok: false, error: `${spec.label}: Abmessungen ${img.width}×${img.height} px nicht erlaubt` };
  return { ok: true, buf, ext: img.type === "png" ? "png" : "jpg" };
}
