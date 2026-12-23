// Felder des Theme-Konfigurators: Beschreibung, Prüfung und Umwandlung in theme.json.
// Die Felder kommen aus questions.json im Theme-Repo (Hauptbranch) bzw. questions.default.json.
// Alle Werte kommen von der anfragenden Person (über die KI oder die Oberfläche) und werden hier streng geprüft.
import fs from "node:fs";

/**
 * @typedef {"text" | "url" | "href" | "color" | "bool" | "serverId" | "phone" | "slug"} FieldType
 * @typedef {{ key: string, label: string, type: FieldType, required?: boolean, max?: number, help?: string,
 *   question?: string, target?: string, group?: string, section?: string, ui?: boolean, fixed?: boolean }} Field
 * @typedef {{ version: 1, notes: string[], fields: Field[] }} Questions
 */

export const FIELD_TYPES = /** @type {const} */ (["text", "url", "href", "color", "bool", "serverId", "phone", "slug"]);

/** Feste Felder, die nicht in questions.json stehen dürfen (eigene Logik im Dienst) */
const THEME_KEY = /** @type {Field} */ ({
  key: "themeKey",
  label: "Kürzel des Themes",
  type: "slug",
  help: "nur nötig, wenn das Konto mehrere Themes pflegen darf",
  fixed: true,
});
// Nur über die Oberfläche (Checkbox), nie über die KI
const SCREENSHOT = /** @type {Field} */ ({
  key: "screenshotConsent",
  label: "Einwilligung Screenshot zu Demonstrationszwecken",
  type: "bool",
  ui: true,
  fixed: true,
});
const RESERVED_KEYS = new Set([THEME_KEY.key, SCREENSHOT.key]);
// Diese Teile der theme.json setzt der Dienst selbst
const RESERVED_TARGETS = new Set(["schemaVersion", "assets", "updatedAt"]);
const FORBIDDEN_SEGMENTS = new Set(["__proto__", "prototype", "constructor"]);
const KEY_RE = /^[A-Za-z][A-Za-z0-9]{0,40}(\.[A-Za-z][A-Za-z0-9]{0,40}){0,3}$/;
const TARGET_RE = /^[A-Za-z][A-Za-z0-9_]{0,40}(\.[A-Za-z][A-Za-z0-9_]{0,40}){0,4}$/;
const QLIMITS = Object.freeze({ fields: 60, notes: 10, label: 120, text: 300, max: 500, bytes: 64 * 1024 });

const CONTROL = /[\u0000-\u001f\u007f\u2028\u2029]/g;
/** @param {unknown} v */
const plain = (v) => (typeof v === "string" ? v.replace(CONTROL, " ").trim() : "");

/**
 * Prüft questions.json streng. Übernommen werden nur bekannte Eigenschaften.
 * @param {unknown} input
 * @returns {Questions}
 */
export function parseQuestions(input) {
  const fail = (/** @type {string} */ m) => {
    throw new Error(`questions.json: ${m}`);
  };
  if (!input || typeof input !== "object" || Array.isArray(input)) fail("Objekt erwartet");
  const q = /** @type {any} */ (input);
  if (q.version !== 1) fail("version muss 1 sein");
  if (!Array.isArray(q.fields) || q.fields.length === 0 || q.fields.length > QLIMITS.fields)
    fail(`fields: 1 bis ${QLIMITS.fields} Einträge erwartet`);
  const notes = q.notes === undefined ? [] : q.notes;
  if (!Array.isArray(notes) || notes.length > QLIMITS.notes) fail(`notes: höchstens ${QLIMITS.notes} Einträge`);
  const cleanNotes = notes.map((/** @type {unknown} */ n, /** @type {number} */ i) => {
    const t = plain(n);
    if (!t || t.length > QLIMITS.text) fail(`notes[${i}]: Text mit 1 bis ${QLIMITS.text} Zeichen erwartet`);
    return t;
  });
  const keys = new Set();
  /** @type {string[]} */
  const targets = [];
  /** @type {Field[]} */
  const fields = q.fields.map((/** @type {any} */ f, /** @type {number} */ i) => {
    const at = `fields[${i}]`;
    if (!f || typeof f !== "object" || Array.isArray(f)) fail(`${at}: Objekt erwartet`);
    if (typeof f.key !== "string" || !KEY_RE.test(f.key)) fail(`${at}.key ungültig`);
    if (RESERVED_KEYS.has(f.key)) fail(`${at}.key ${f.key} ist fest eingebaut`);
    if (keys.has(f.key)) fail(`${at}.key ${f.key} doppelt`);
    keys.add(f.key);
    const label = plain(f.label);
    if (!label || label.length > QLIMITS.label) fail(`${at}.label: 1 bis ${QLIMITS.label} Zeichen`);
    if (!FIELD_TYPES.includes(f.type)) fail(`${at}.type: erlaubt sind ${FIELD_TYPES.join(", ")}`);
    /** @type {Field} */
    const out = { key: f.key, label, type: f.type };
    if (f.required !== undefined) {
      if (typeof f.required !== "boolean") fail(`${at}.required: true oder false`);
      if (f.required) out.required = true;
    }
    if (f.max !== undefined) {
      if (f.type !== "text" || !Number.isInteger(f.max) || f.max < 1 || f.max > QLIMITS.max)
        fail(`${at}.max: nur bei type text, 1 bis ${QLIMITS.max}`);
      out.max = f.max;
    }
    for (const prop of /** @type {const} */ (["question", "help"])) {
      if (f[prop] === undefined) continue;
      const t = plain(f[prop]);
      if (!t || t.length > QLIMITS.text) fail(`${at}.${prop}: 1 bis ${QLIMITS.text} Zeichen`);
      out[prop] = t;
    }
    if (f.section !== undefined) {
      const t = plain(f.section);
      if (!t || t.length > 60) fail(`${at}.section: 1 bis 60 Zeichen`);
      out.section = t;
    }
    if (f.group !== undefined) {
      if (typeof f.group !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,40}$/.test(f.group)) fail(`${at}.group ungültig`);
      out.group = f.group;
    }
    if (f.target !== undefined) {
      if (typeof f.target !== "string" || !TARGET_RE.test(f.target)) fail(`${at}.target ungültig`);
      const segs = f.target.split(".");
      if (RESERVED_TARGETS.has(segs[0])) fail(`${at}.target ${segs[0]} setzt der Dienst selbst`);
      if (segs.some((s) => FORBIDDEN_SEGMENTS.has(s))) fail(`${at}.target ungültig`);
      for (const t of targets)
        if (t === f.target || t.startsWith(`${f.target}.`) || f.target.startsWith(`${t}.`))
          fail(`${at}.target ${f.target} überschneidet sich mit ${t}`);
      targets.push(f.target);
      out.target = f.target;
    }
    return out;
  });
  const groups = new Map();
  for (const f of fields) if (f.group) groups.set(f.group, (groups.get(f.group) ?? 0) + 1);
  for (const [g, n] of groups) if (n < 2) fail(`group ${g} braucht mindestens zwei Felder`);
  return { version: 1, notes: cleanNotes, fields };
}

/** Standardfragen aus dem Image (questions.default.json), Fallback ohne Datei im Repo */
export const DEFAULT_QUESTIONS = parseQuestions(
  JSON.parse(fs.readFileSync(new URL("../questions.default.json", import.meta.url), "utf8")),
);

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

/** @param {Field} f @param {unknown} value @returns {{ ok: true, value: string | boolean } | { ok: false, error: string }} */
function validateValue(f, value) {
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
    case "text": {
      const max = f.max ?? 100;
      return t.length <= max ? { ok: true, value: t } : { ok: false, error: `höchstens ${max} Zeichen` };
    }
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

/** @param {any} o leere Objekte entfernen (z. B. header ohne Angaben) */
function dropEmpty(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return o;
  /** @type {Record<string, unknown>} */
  const out = {};
  for (const [k, v] of Object.entries(o)) {
    const c = dropEmpty(v);
    if (c && typeof c === "object" && !Array.isArray(c) && Object.keys(c).length === 0) continue;
    out[k] = c;
  }
  return out;
}

/** @param {any} a @param {any} b */
function merge(a, b) {
  const out = { ...(a && typeof a === "object" && !Array.isArray(a) ? a : {}) };
  for (const [k, v] of Object.entries(b)) {
    if (v === undefined) continue;
    out[k] = v && typeof v === "object" && !Array.isArray(v) ? merge(out[k], v) : v;
  }
  return out;
}

/**
 * Erstellt Prüfung und Umwandlung für einen Fragenkatalog.
 * @param {Questions} questions
 */
export function createSchema(questions) {
  // themeKey direkt vor dem ersten Pflichtfeld, Einwilligung immer am Ende
  const firstReq = questions.fields.findIndex((f) => f.required);
  const list = [...questions.fields];
  list.splice(firstReq < 0 ? 0 : firstReq, 0, THEME_KEY);
  list.push(SCREENSHOT);
  /** @type {readonly Field[]} */
  const fields = Object.freeze(list);
  const byKey = new Map(fields.map((f) => [f.key, f]));

  /**
   * Prüft einen Wert für ein Feld.
   * @param {string} key
   * @param {unknown} value
   */
  const validateField = (key, value) => {
    const f = byKey.get(key);
    return f ? validateValue(f, value) : /** @type {const} */ ({ ok: false, error: "unbekanntes Feld" });
  };

  /**
   * Übernimmt eine Änderung in den Entwurf. Felder mit `ui: true` darf nur die Oberfläche setzen.
   * @param {Record<string, string | boolean>} draft
   * @param {unknown} patch
   * @param {{ fromUi?: boolean }} [opts]
   */
  const applyPatch = (draft, patch, { fromUi = false } = {}) => {
    /** @type {Record<string, string | boolean>} */
    const next = {};
    // Entwurf nur mit bekannten Feldern weiterführen (Fragenkatalog kann sich geändert haben)
    for (const [k, v] of Object.entries(draft)) if (byKey.has(k)) next[k] = v;
    /** @type {Record<string, string>} */
    const errors = {};
    /** @type {string[]} */
    const accepted = [];
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) return { draft: next, accepted, errors };
    for (const [key, value] of Object.entries(patch)) {
      const f = byKey.get(key);
      if (!f) continue;
      if (f.ui && !fromUi) continue;
      if (value === null || value === "") {
        delete next[key];
        continue;
      }
      const r = validateValue(f, value);
      if (r.ok) {
        next[key] = r.value;
        accepted.push(key);
      } else errors[key] = r.error;
    }
    return { draft: next, accepted, errors };
  };

  /**
   * Entwurf vom Client erneut vollständig prüfen (der Client kann ihn verändert haben).
   * @param {unknown} input
   */
  const cleanDraft = (input) => applyPatch({}, input, { fromUi: true }).draft;

  /**
   * Fehlende Pflichtfelder und Gruppen (ist ein Feld einer Gruppe gesetzt, braucht es alle).
   * @param {Record<string, string | boolean>} draft
   * @param {{ needsThemeKey?: boolean }} [opts]
   */
  const missingFields = (draft, { needsThemeKey = false } = {}) => {
    const miss = fields.filter((f) => f.required && draft[f.key] === undefined).map((f) => f.key);
    if (needsThemeKey && !draft.themeKey) miss.unshift("themeKey");
    const groups = new Set(fields.filter((f) => f.group && draft[f.key] !== undefined).map((f) => f.group));
    for (const f of fields)
      if (f.group && groups.has(f.group) && draft[f.key] === undefined && !miss.includes(f.key)) miss.push(f.key);
    return miss;
  };

  /** @param {string} key */
  const labelOf = (key) => byKey.get(key)?.label ?? key;

  /**
   * Antwort der Person direkt einem erfragten Pflichtfeld zuordnen, falls der Assistent keine Daten liefert.
   * Bewusst vorsichtig: nur eindeutige Werte (Prüfregel des Feldes), keine Rückfragen oder Ablehnungen.
   * @param {string} key
   * @param {string} message
   * @returns {string | boolean | undefined}
   */
  const guessValue = (key, message) => {
    const f = byKey.get(key);
    if (!f || f.ui) return undefined;
    const t = message
      .replace(CONTROL, " ")
      .trim()
      .replace(/[.!]+$/, "");
    if (!t || t.length > 300 || t.includes("?")) return undefined;
    if (f.type === "bool") {
      const neg = /\b(nein|nö|nicht|kein|keine|noch nicht)\b/i.test(t);
      if (/^(nein|nö)\b/i.test(t) || (neg && t.split(/\s+/).length <= 8)) return false;
      if (/^(ja|jawohl|jep|korrekt|richtig|stimmt|genau|erledigt)\b/i.test(t)) return true;
      if (/\b(eingerichtet|erledigt|konfiguriert|aktiviert|umgesetzt|vorhanden)\b/i.test(t)) return true;
      return undefined;
    }
    if (f.type === "text") {
      if (/^(nein|ja|ok|okay|danke|passt|weiter|egal|keine?)\b/i.test(t) || t.split(/\s+/).length > 12)
        return undefined;
    }
    // Bei URLs, Farben usw. das erste passende Wort nehmen ("Die URL ist https://…")
    const candidates = f.type === "text" ? [t] : [t, ...t.split(/[\s,;]+/)];
    for (const c of candidates) {
      const r = validateValue(f, c);
      if (r.ok) return r.value;
    }
    return undefined;
  };

  /**
   * Baut die theme.json: vorhandene Datei aus dem Repo + neue Angaben (neue Angaben gewinnen).
   * Nur Felder mit `target` landen im Theme (z. B. nicht Kontaktdaten, Firewall-Angabe, Einwilligung).
   * @param {Record<string, unknown> | null} existing
   * @param {Record<string, string | boolean>} d
   * @param {Record<string, string>} assets Dateinamen je Asset
   * @param {string} now ISO-Datum
   */
  const buildTheme = (existing, d, assets, now) => {
    const base = existing && typeof existing === "object" && !Array.isArray(existing) ? existing : {};
    /** @type {Record<string, any>} */
    const update = { schemaVersion: 1 };
    for (const f of fields) {
      if (!f.target || d[f.key] === undefined) continue;
      const segs = f.target.split(".");
      let o = update;
      for (const s of segs.slice(0, -1)) o = o[s] ??= {};
      o[/** @type {string} */ (segs.at(-1))] = d[f.key];
    }
    update.assets = assets;
    update.updatedAt = now;
    return dropEmpty(merge(base, update));
  };

  /**
   * Zusammenfassung nur der Angaben der anfragenden Person (nie Inhalte aus dem Repo).
   * @param {Record<string, string | boolean>} d
   */
  const summary = (d) =>
    fields
      .filter((f) => d[f.key] !== undefined)
      .map((f) => `${f.label}: ${typeof d[f.key] === "boolean" ? (d[f.key] ? "ja" : "nein") : d[f.key]}`)
      .join("\n");

  /** Felder für die Oberfläche: Beschriftung, Typ, Hilfe, Abschnitt; keine Ziele in der theme.json */
  const publicFields = () =>
    fields
      .filter((f) => !f.ui)
      .map((f) => ({
        key: f.key,
        label: f.label,
        type: f.type,
        ...(f.required ? { required: true } : {}),
        ...(f.max ? { max: f.max } : {}),
        ...(f.help ? { help: f.help } : {}),
        ...(f.section ? { section: f.section } : {}),
        ...(f.group ? { group: f.group } : {}),
      }));

  return Object.freeze({
    fields,
    notes: questions.notes,
    validateField,
    applyPatch,
    cleanDraft,
    missingFields,
    labelOf,
    guessValue,
    buildTheme,
    summary,
    publicFields,
  });
}

/** Schema mit den Standardfragen */
export const defaultSchema = createSchema(DEFAULT_QUESTIONS);
export const FIELDS = defaultSchema.fields;
export const { validateField, applyPatch, cleanDraft, missingFields, labelOf, buildTheme, summary } = defaultSchema;
