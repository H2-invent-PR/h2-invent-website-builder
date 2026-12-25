// Prüfung hochgeladener Dateien: nur PNG, JPEG oder PDF laut Formular-Definition, Größe begrenzt.
// Der Typ wird aus den ersten Bytes gelesen, nicht aus Dateiname oder Browser-Angabe.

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

const EXT = { png: "png", jpeg: "jpg", pdf: "pdf" };
const MIME = { png: "image/png", jpeg: "image/jpeg", pdf: "application/pdf" };

/**
 * Prüft eine hochgeladene Datei (Base64) gegen die Upload-Definition.
 * @param {{ label: string, types: ("png" | "jpeg" | "pdf")[], maxMb: number }} spec
 * @param {unknown} data Base64 ohne Data-URL-Präfix
 * @returns {{ ok: true, buf: Buffer, ext: string, type: "png" | "jpeg" | "pdf", contentType: string } | { ok: false, error: string }}
 */
export function checkUpload(spec, data) {
  if (typeof data !== "string" || !/^[A-Za-z0-9+/=\s]+$/.test(data))
    return { ok: false, error: `${spec.label}: ungültige Daten` };
  const buf = Buffer.from(data, "base64");
  if (buf.length === 0) return { ok: false, error: `${spec.label}: leer` };
  if (buf.length > spec.maxMb * 1024 * 1024) return { ok: false, error: `${spec.label}: größer als ${spec.maxMb} MB` };
  /** @type {"png" | "jpeg" | "pdf" | null} */
  let type = null;
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") type = "pdf";
  else {
    const img = sniffImage(buf);
    if (img) {
      if (img.width < 16 || img.height < 16 || img.width > 8192 || img.height > 8192)
        return { ok: false, error: `${spec.label}: Abmessungen ${img.width}×${img.height} px nicht erlaubt` };
      type = img.type;
    }
  }
  if (!type || !spec.types.includes(type))
    return { ok: false, error: `${spec.label}: erlaubt sind ${spec.types.map((t) => t.toUpperCase()).join(", ")}` };
  return { ok: true, buf, ext: EXT[type], type, contentType: MIME[type] };
}
