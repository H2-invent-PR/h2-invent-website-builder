// Felder des Theme-Konfigurators: Beschreibung, Prüfung und Umwandlung in theme.json.
// Alle Werte kommen von der anfragenden Person (über die KI oder die Oberfläche) und werden hier streng geprüft.

/**
 * @typedef {"text" | "url" | "href" | "color" | "bool" | "serverId" | "phone" | "slug"} FieldType
 * @typedef {{ key: string, label: string, type: FieldType, required?: boolean, max?: number, help?: string, ui?: boolean }} Field
 */

/** @type {readonly Field[]} */
export const FIELDS = Object.freeze([
  { key: "contact.name", label: "Name für Rückfragen", type: "text", max: 100 },
  { key: "contact.phone", label: "Telefonnummer für Rückfragen", type: "phone" },
  {
    key: "themeKey",
    label: "Kürzel des Themes",
    type: "slug",
    help: "nur nötig, wenn das Konto mehrere Themes pflegen darf",
  },
  { key: "organisation", label: "Name der Organisation", type: "text", required: true, max: 100 },
  { key: "meetingUrl", label: "URL des Meetings", type: "url", required: true },
  { key: "serverId", label: "Server-ID", type: "serverId", help: "bei SaaS stellt H2 invent die Server-ID bereit" },
  { key: "header.text", label: "Header-Text", type: "text", max: 60 },
  { key: "header.color", label: "Header-Farbe", type: "color" },
  { key: "support.text", label: "Support im Footer: Text", type: "text", max: 60 },
  { key: "support.href", label: "Support im Footer: Link oder E-Mail", type: "href" },
  { key: "footerLink.text", label: "Optionaler Footer-Link: Text", type: "text", max: 40 },
  { key: "footerLink.url", label: "Optionaler Footer-Link: URL", type: "url" },
  { key: "imprint", label: "URL des Impressums", type: "url", required: true },
  { key: "privacy", label: "URL der Datenschutzhinweise", type: "url", required: true },
  { key: "colors.primary", label: "Primäre Farbe", type: "color", required: true },
  { key: "colors.secondary", label: "Sekundäre Farbe", type: "color", required: true },
  { key: "badges.organizer", label: "Badge-Farbe Organisator", type: "color" },
  { key: "badges.scheduling", label: "Badge-Farbe Terminplanung", type: "color" },
  { key: "badges.internal", label: "Badge-Farbe interne Konferenz", type: "color" },
  { key: "phone.freeDialIn", label: "Kostenlose Telefoneinwahl aktivieren", type: "bool" },
  { key: "phone.dedicatedDialIn", label: "Individuelle, garantierte Telefoneinwahl beantragen", type: "bool" },
  {
    key: "firewallConfigured",
    label: "Firewall nach den Vorgaben aus den Livekit-Tutorials eingerichtet",
    type: "bool",
    required: true,
  },
  // Nur über die Oberfläche (Checkbox), nie über die KI
  { key: "screenshotConsent", label: "Einwilligung Screenshot zu Demonstrationszwecken", type: "bool", ui: true },
]);

const BY_KEY = new Map(FIELDS.map((f) => [f.key, f]));
const CONTROL = /[\u0000-\u001f\u007f\u2028\u2029]/g;

/** @param {unknown} v */
const asText = (v) => (typeof v === "string" || typeof v === "number" ? String(v).replace(CONTROL, " ").trim() : "");

/** @param {string} s */
function httpsUrl(s) {
  if (s.length > 300) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

/**
 * Prüft einen Wert für ein Feld.
 * @param {string} key
 * @param {unknown} value
 * @returns {{ ok: true, value: string | boolean } | { ok: false, error: string }}
 */
export function validateField(key, value) {
  const f = BY_KEY.get(key);
  if (!f) return { ok: false, error: "unbekanntes Feld" };
  if (f.type === "bool") {
    if (typeof value === "boolean") return { ok: true, value };
    const t = asText(value).toLowerCase();
    if (["ja", "true", "yes"].includes(t)) return { ok: true, value: true };
    if (["nein", "false", "no"].includes(t)) return { ok: true, value: false };
    return { ok: false, error: "ja oder nein erwartet" };
  }
  const t = asText(value);
  if (!t) return { ok: false, error: "leer" };
  switch (f.type) {
    case "text":
      return t.length <= (f.max ?? 100) ? { ok: true, value: t } : { ok: false, error: `höchstens ${f.max} Zeichen` };
    case "url": {
      const u = httpsUrl(t);
      return u ? { ok: true, value: u } : { ok: false, error: "vollständige https-Adresse erwartet" };
    }
    case "href": {
      const mail = t.replace(/^mailto:/i, "");
      if (EMAIL.test(mail) && mail.length <= 200) return { ok: true, value: `mailto:${mail.toLowerCase()}` };
      const u = httpsUrl(t);
      return u ? { ok: true, value: u } : { ok: false, error: "https-Adresse oder E-Mail-Adresse erwartet" };
    }
    case "color": {
      const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(t);
      // Beispielwert in der Fehlermeldung ist Text für Nutzer, keine Gestaltung
      // eslint-disable-next-line no-restricted-syntax
      if (!m) return { ok: false, error: "Hex-Farbe erwartet, z. B. #c8102e" };
      const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
      return { ok: true, value: `#${hex.toLowerCase()}` };
    }
    case "serverId":
      return /^[A-Za-z0-9._-]{1,64}$/.test(t)
        ? { ok: true, value: t }
        : { ok: false, error: "nur Buchstaben, Ziffern, . _ -" };
    case "phone":
      return /^\+?[0-9 ()/-]{5,30}$/.test(t) ? { ok: true, value: t } : { ok: false, error: "Telefonnummer erwartet" };
    case "slug":
      return /^[a-z0-9][a-z0-9-]{0,62}$/.test(t.toLowerCase())
        ? { ok: true, value: t.toLowerCase() }
        : { ok: false, error: "Kürzel aus Kleinbuchstaben, Ziffern und Bindestrich" };
  }
  return { ok: false, error: "unbekannter Typ" };
}

/**
 * Übernimmt eine Änderung in den Entwurf. Felder mit `ui: true` darf nur die Oberfläche setzen.
 * @param {Record<string, string | boolean>} draft
 * @param {unknown} patch
 * @param {{ fromUi?: boolean }} [opts]
 */
export function applyPatch(draft, patch, { fromUi = false } = {}) {
  /** @type {Record<string, string | boolean>} */
  const next = { ...draft };
  /** @type {Record<string, string>} */
  const errors = {};
  /** @type {string[]} */
  const accepted = [];
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return { draft: next, accepted, errors };
  for (const [key, value] of Object.entries(patch)) {
    const f = BY_KEY.get(key);
    if (!f) continue;
    if (f.ui && !fromUi) continue;
    if (value === null || value === "") {
      delete next[key];
      continue;
    }
    const r = validateField(key, value);
    if (r.ok) {
      next[key] = r.value;
      accepted.push(key);
    } else errors[key] = r.error;
  }
  return { draft: next, accepted, errors };
}

/**
 * Entwurf vom Client erneut vollständig prüfen (der Client kann ihn verändert haben).
 * @param {unknown} input
 */
export function cleanDraft(input) {
  return applyPatch({}, input, { fromUi: true }).draft;
}

/**
 * Fehlende Pflichtfelder und Abhängigkeiten.
 * @param {Record<string, string | boolean>} draft
 * @param {{ needsThemeKey?: boolean }} [opts]
 */
export function missingFields(draft, { needsThemeKey = false } = {}) {
  const miss = FIELDS.filter((f) => f.required && draft[f.key] === undefined).map((f) => f.key);
  if (needsThemeKey && !draft.themeKey) miss.unshift("themeKey");
  if (draft["footerLink.text"] !== undefined && draft["footerLink.url"] === undefined) miss.push("footerLink.url");
  if (draft["footerLink.url"] !== undefined && draft["footerLink.text"] === undefined) miss.push("footerLink.text");
  return miss;
}

/** @param {string} key */
export const labelOf = (key) => BY_KEY.get(key)?.label ?? key;

/**
 * Baut die theme.json: vorhandene Datei aus dem Repo + neue Angaben (neue Angaben gewinnen).
 * Kontaktdaten, Firewall-Angabe und Einwilligung gehören nicht ins Theme.
 * @param {Record<string, unknown> | null} existing
 * @param {Record<string, string | boolean>} d
 * @param {Record<string, string>} assets Dateinamen je Asset
 * @param {string} now ISO-Datum
 */
export function buildTheme(existing, d, assets, now) {
  /** @param {Record<string, unknown>} o */
  const prune = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  const base = existing && typeof existing === "object" && !Array.isArray(existing) ? existing : {};
  /** @param {any} a @param {any} b */
  const merge = (a, b) => {
    const out = { ...(a && typeof a === "object" && !Array.isArray(a) ? a : {}) };
    for (const [k, v] of Object.entries(b)) {
      if (v === undefined) continue;
      out[k] = v && typeof v === "object" && !Array.isArray(v) ? merge(out[k], v) : v;
    }
    return out;
  };
  const update = {
    schemaVersion: 1,
    organisation: d.organisation,
    meetingUrl: d.meetingUrl,
    serverId: d.serverId,
    header: prune({ text: d["header.text"], color: d["header.color"] }),
    colors: {
      primary: d["colors.primary"],
      secondary: d["colors.secondary"],
      badges: prune({
        organizer: d["badges.organizer"],
        scheduling: d["badges.scheduling"],
        internal: d["badges.internal"],
      }),
    },
    footer: prune({
      support:
        d["support.text"] || d["support.href"]
          ? prune({ text: d["support.text"], href: d["support.href"] })
          : undefined,
      link: d["footerLink.text"] ? { text: d["footerLink.text"], url: d["footerLink.url"] } : undefined,
      imprint: d.imprint,
      privacy: d.privacy,
    }),
    phone: prune({ freeDialIn: d["phone.freeDialIn"], dedicatedDialIn: d["phone.dedicatedDialIn"] }),
    assets,
    updatedAt: now,
  };
  /** @param {any} o leere Objekte entfernen (z. B. header ohne Angaben) */
  const dropEmpty = (o) => {
    if (!o || typeof o !== "object" || Array.isArray(o)) return o;
    /** @type {Record<string, unknown>} */
    const out = {};
    for (const [k, v] of Object.entries(o)) {
      const c = dropEmpty(v);
      if (c && typeof c === "object" && !Array.isArray(c) && Object.keys(c).length === 0) continue;
      out[k] = c;
    }
    return out;
  };
  return dropEmpty(merge(base, update));
}

/**
 * Zusammenfassung nur der Angaben der anfragenden Person (nie Inhalte aus dem Repo).
 * @param {Record<string, string | boolean>} d
 */
export function summary(d) {
  return FIELDS.filter((f) => d[f.key] !== undefined)
    .map((f) => `${f.label}: ${typeof d[f.key] === "boolean" ? (d[f.key] ? "ja" : "nein") : d[f.key]}`)
    .join("\n");
}
