// Formular-Definitionen aus dem Content-Repo (forms/<id>.yaml): strenge Prüfung und Prüfung der Werte.
// Wird beim Build (scripts/prepare-content.mjs) und im Formular-Dienst zur Laufzeit gleich verwendet.
// Inhalte aus dem Content-Repo sind fremde Eingabe: Übernommen werden nur bekannte Eigenschaften, Empfänger und
// Webhooks nur als Schlüssel (Adressen und URLs stehen in der Umgebung des Dienstes).

/**
 * @typedef {"text" | "textarea" | "email" | "url" | "href" | "color" | "bool" | "phone" | "select" | "number" | "serverId"} FieldType
 * @typedef {{ value: string, label: string }} Option
 * @typedef {{ key: string, label: string, type: FieldType, required?: boolean, max?: number, min?: number,
 *   help?: string, placeholder?: string, options?: Option[], group?: string, target?: string, width?: "full" | "half" }} Field
 * @typedef {{ title: string, fields: Field[] }} Section
 * @typedef {{ key: string, label: string, types: ("png" | "jpeg" | "pdf")[], maxMb: number, required?: boolean }} Upload
 * @typedef {{ key: string, label: string, required?: boolean }} Consent
 * @typedef {{ mail?: string, webhook?: string, attachment: "zip" | "none", confirmation: boolean }} Delivery
 * @typedef {{ id: string, title: string, description?: string, login: true, submitLabel: string, successText?: string,
 *   module?: "meetling-theme", delivery: Delivery, sections: Section[], uploads: Upload[], consents: Consent[] }} FormDefinition
 */

export const FIELD_TYPES = /** @type {const} */ ([
  "text",
  "textarea",
  "email",
  "url",
  "href",
  "color",
  "bool",
  "phone",
  "select",
  "number",
  "serverId",
]);
export const UPLOAD_TYPES = /** @type {const} */ (["png", "jpeg", "pdf"]);
export const MODULES = /** @type {const} */ (["meetling-theme"]);
export const LIMITS = Object.freeze({
  sections: 20,
  fields: 80,
  uploads: 10,
  consents: 5,
  options: 50,
  label: 120,
  text: 300,
  textMax: 500,
  textareaMax: 5000,
  uploadMb: 5,
  totalUploadMb: 8,
});

export const FORM_ID = /^[a-z0-9][a-z0-9-]{0,62}$/;
export const TARGET_KEY = /^[a-z0-9][a-z0-9-]{0,40}$/;
const KEY_RE = /^[A-Za-z][A-Za-z0-9]{0,40}(\.[A-Za-z][A-Za-z0-9]{0,40}){0,3}$/;
const THEME_TARGET = /^[A-Za-z][A-Za-z0-9_]{0,40}(\.[A-Za-z][A-Za-z0-9_]{0,40}){0,4}$/;
const RESERVED_KEYS = new Set(["themeKey"]);
const RESERVED_TARGETS = new Set(["schemaVersion", "assets", "updatedAt"]);
const FORBIDDEN = new Set(["__proto__", "prototype", "constructor"]);
const CONTROL = /[\u0000-\u001f\u007f\u2028\u2029]/g;
export const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

/** @param {unknown} v */
const plain = (v) => (typeof v === "string" ? v.replace(CONTROL, " ").trim() : "");

/**
 * Prüft eine Formular-Definition. Wirft einen Fehler mit Pfad, z. B. "forms/theme.yaml: sections[1].fields[0].type …".
 * @param {unknown} input
 * @param {string} id erwartete ID (Dateiname ohne Endung)
 * @param {string} [file] für Fehlermeldungen
 * @returns {FormDefinition}
 */
export function parseFormDefinition(input, id, file = `forms/${id}.yaml`) {
  const fail = (/** @type {string} */ m) => {
    throw new Error(`${file}: ${m}`);
  };
  /** @param {unknown} v @param {string} at @param {number} max @param {boolean} [optional] */
  const text = (v, at, max, optional = false) => {
    if (optional && (v === undefined || v === null || v === "")) return undefined;
    const t = plain(v);
    if (!t || t.length > max) fail(`${at}: Text mit 1 bis ${max} Zeichen erwartet`);
    return t;
  };
  /** @param {unknown} v @param {string} at */
  const bool = (v, at) => {
    if (v === undefined) return undefined;
    if (typeof v !== "boolean") fail(`${at}: true oder false erwartet`);
    return /** @type {boolean} */ (v);
  };
  const obj = (/** @type {unknown} */ v, /** @type {string} */ at) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) fail(`${at}: Objekt erwartet`);
    return /** @type {Record<string, any>} */ (v);
  };

  if (!FORM_ID.test(id)) fail("Dateiname muss eine gültige ID sein (a-z, 0-9, -)");
  const d = obj(input, "Formular");
  if (d.id !== undefined && d.id !== id) fail(`id "${d.id}" passt nicht zum Dateinamen "${id}"`);
  if (d.login !== undefined && d.login !== true)
    fail("login: Formulare ohne Anmeldung sind noch nicht möglich (login: true)");

  const formModule = d.module === undefined ? undefined : d.module;
  if (formModule !== undefined && !MODULES.includes(formModule)) fail(`module: erlaubt sind ${MODULES.join(", ")}`);

  const del = obj(d.delivery, "delivery");
  /** @param {unknown} v @param {string} at */
  const targetKey = (v, at) => {
    if (v === undefined) return undefined;
    if (typeof v !== "string" || !TARGET_KEY.test(v)) fail(`${at}: Schlüssel aus a-z, 0-9 und - erwartet`);
    return /** @type {string} */ (v);
  };
  const mail = targetKey(del.mail, "delivery.mail");
  const webhook = targetKey(del.webhook, "delivery.webhook");
  if (!mail && !webhook) fail("delivery: mail und/oder webhook angeben");
  if (del.attachment !== undefined && !["zip", "none"].includes(del.attachment))
    fail("delivery.attachment: zip oder none");
  const confirmation = bool(del.confirmation, "delivery.confirmation") ?? true;

  if (!Array.isArray(d.sections) || d.sections.length === 0 || d.sections.length > LIMITS.sections)
    fail(`sections: 1 bis ${LIMITS.sections} Abschnitte erwartet`);
  const keys = new Set();
  /** @type {string[]} */
  const targets = [];
  let fieldCount = 0;
  /** @type {Section[]} */
  const sections = d.sections.map((/** @type {unknown} */ s, /** @type {number} */ si) => {
    const sat = `sections[${si}]`;
    const so = obj(s, sat);
    const title = /** @type {string} */ (text(so.title, `${sat}.title`, 80));
    if (!Array.isArray(so.fields) || so.fields.length === 0) fail(`${sat}.fields: mindestens ein Feld`);
    fieldCount += so.fields.length;
    if (fieldCount > LIMITS.fields) fail(`höchstens ${LIMITS.fields} Felder`);
    /** @type {Field[]} */
    const fields = so.fields.map((/** @type {unknown} */ f, /** @type {number} */ fi) => {
      const at = `${sat}.fields[${fi}]`;
      const fo = obj(f, at);
      if (typeof fo.key !== "string" || !KEY_RE.test(fo.key))
        fail(`${at}.key ungültig (z. B. organisation, colors.primary)`);
      if (RESERVED_KEYS.has(fo.key)) fail(`${at}.key ${fo.key} ist reserviert`);
      if (keys.has(fo.key)) fail(`${at}.key ${fo.key} doppelt`);
      keys.add(fo.key);
      if (!FIELD_TYPES.includes(fo.type)) fail(`${at}.type: erlaubt sind ${FIELD_TYPES.join(", ")}`);
      /** @type {Field} */
      const out = {
        key: fo.key,
        label: /** @type {string} */ (text(fo.label, `${at}.label`, LIMITS.label)),
        type: fo.type,
      };
      if (bool(fo.required, `${at}.required`)) out.required = true;
      if (fo.max !== undefined) {
        const cap =
          fo.type === "textarea"
            ? LIMITS.textareaMax
            : fo.type === "text"
              ? LIMITS.textMax
              : fo.type === "number"
                ? 1e9
                : 0;
        if (
          !cap ||
          typeof fo.max !== "number" ||
          !Number.isFinite(fo.max) ||
          fo.max < (fo.type === "number" ? -1e9 : 1) ||
          fo.max > cap
        )
          fail(`${at}.max: nur bei text (bis ${LIMITS.textMax}), textarea (bis ${LIMITS.textareaMax}) oder number`);
        out.max = fo.type === "number" ? fo.max : Math.floor(fo.max);
      }
      if (fo.min !== undefined) {
        if (fo.type !== "number" || typeof fo.min !== "number" || !Number.isFinite(fo.min))
          fail(`${at}.min: nur bei number`);
        out.min = fo.min;
      }
      const help = text(fo.help, `${at}.help`, LIMITS.text, true);
      if (help) out.help = help;
      const ph = text(fo.placeholder, `${at}.placeholder`, 80, true);
      if (ph) out.placeholder = ph;
      if (fo.type === "select") {
        if (!Array.isArray(fo.options) || fo.options.length === 0 || fo.options.length > LIMITS.options)
          fail(`${at}.options: 1 bis ${LIMITS.options} Einträge`);
        const seen = new Set();
        out.options = fo.options.map((/** @type {any} */ o, /** @type {number} */ oi) => {
          const v = typeof o === "string" ? o : o?.value;
          const l = typeof o === "string" ? o : o?.label;
          const value = /** @type {string} */ (text(v, `${at}.options[${oi}].value`, 100));
          if (seen.has(value)) fail(`${at}.options[${oi}]: Wert doppelt`);
          seen.add(value);
          return { value, label: /** @type {string} */ (text(l, `${at}.options[${oi}].label`, LIMITS.label)) };
        });
      } else if (fo.options !== undefined) fail(`${at}.options: nur bei type select`);
      if (fo.group !== undefined) {
        if (typeof fo.group !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,40}$/.test(fo.group)) fail(`${at}.group ungültig`);
        out.group = fo.group;
      }
      if (fo.width !== undefined) {
        if (!["full", "half"].includes(fo.width)) fail(`${at}.width: full oder half`);
        out.width = fo.width;
      }
      if (fo.target !== undefined) {
        if (formModule !== "meetling-theme") fail(`${at}.target: nur mit module: meetling-theme`);
        if (typeof fo.target !== "string" || !THEME_TARGET.test(fo.target)) fail(`${at}.target ungültig`);
        const segs = fo.target.split(".");
        if (RESERVED_TARGETS.has(segs[0]) || segs.some((/** @type {string} */ x) => FORBIDDEN.has(x)))
          fail(`${at}.target ${fo.target} ist reserviert`);
        for (const t of targets)
          if (t === fo.target || t.startsWith(`${fo.target}.`) || fo.target.startsWith(`${t}.`))
            fail(`${at}.target ${fo.target} überschneidet sich mit ${t}`);
        targets.push(fo.target);
        out.target = fo.target;
      }
      return out;
    });
    return { title, fields };
  });
  const groups = new Map();
  for (const s of sections) for (const f of s.fields) if (f.group) groups.set(f.group, (groups.get(f.group) ?? 0) + 1);
  for (const [g, n] of groups) if (n < 2) fail(`group ${g} braucht mindestens zwei Felder`);

  const rawUploads = d.uploads ?? [];
  if (!Array.isArray(rawUploads) || rawUploads.length > LIMITS.uploads) fail(`uploads: höchstens ${LIMITS.uploads}`);
  let totalMb = 0;
  /** @type {Upload[]} */
  const uploads = rawUploads.map((/** @type {unknown} */ u, /** @type {number} */ ui) => {
    const at = `uploads[${ui}]`;
    const uo = obj(u, at);
    if (typeof uo.key !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,40}$/.test(uo.key)) fail(`${at}.key ungültig`);
    if (keys.has(uo.key)) fail(`${at}.key ${uo.key} doppelt`);
    keys.add(uo.key);
    const types = uo.types ?? ["png", "jpeg"];
    if (!Array.isArray(types) || types.length === 0 || types.some((/** @type {any} */ t) => !UPLOAD_TYPES.includes(t)))
      fail(`${at}.types: erlaubt sind ${UPLOAD_TYPES.join(", ")}`);
    const maxMb = uo.maxMb ?? 2;
    if (typeof maxMb !== "number" || maxMb <= 0 || maxMb > LIMITS.uploadMb) fail(`${at}.maxMb: bis ${LIMITS.uploadMb}`);
    totalMb += maxMb;
    /** @type {Upload} */
    const out = {
      key: uo.key,
      label: /** @type {string} */ (text(uo.label, `${at}.label`, LIMITS.label)),
      types: [...new Set(types)],
      maxMb,
    };
    if (bool(uo.required, `${at}.required`)) out.required = true;
    return out;
  });
  if (totalMb > LIMITS.totalUploadMb) fail(`uploads: zusammen höchstens ${LIMITS.totalUploadMb} MB`);
  if (formModule === "meetling-theme" && uploads.some((u) => u.types.includes("pdf")))
    fail("uploads: beim Theme nur Bilder (png, jpeg)");

  const rawConsents = d.consents ?? [];
  if (!Array.isArray(rawConsents) || rawConsents.length > LIMITS.consents)
    fail(`consents: höchstens ${LIMITS.consents}`);
  /** @type {Consent[]} */
  const consents = rawConsents.map((/** @type {unknown} */ c, /** @type {number} */ ci) => {
    const at = `consents[${ci}]`;
    const co = obj(c, at);
    if (typeof co.key !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,40}$/.test(co.key)) fail(`${at}.key ungültig`);
    if (co.key === "privacy") fail(`${at}.key privacy ist fest eingebaut (Datenschutz-Einwilligung)`);
    if (keys.has(co.key)) fail(`${at}.key ${co.key} doppelt`);
    keys.add(co.key);
    /** @type {Consent} */
    const out = { key: co.key, label: /** @type {string} */ (text(co.label, `${at}.label`, LIMITS.text)) };
    if (bool(co.required, `${at}.required`)) out.required = true;
    return out;
  });

  /** @type {FormDefinition} */
  const def = {
    id,
    title: /** @type {string} */ (text(d.title, "title", LIMITS.label)),
    login: true,
    submitLabel: text(d.submitLabel, "submitLabel", 40, true) ?? "Absenden",
    delivery: {
      ...(mail ? { mail } : {}),
      ...(webhook ? { webhook } : {}),
      attachment: del.attachment ?? (uploads.length || formModule ? "zip" : "none"),
      confirmation,
    },
    sections,
    uploads,
    consents,
  };
  const description = text(d.description, "description", LIMITS.text, true);
  if (description) def.description = description;
  const successText = text(d.successText, "successText", LIMITS.text, true);
  if (successText) def.successText = successText;
  if (formModule) def.module = formModule;
  return def;
}

/** Alle Felder einer Definition in Reihenfolge @param {FormDefinition} def */
export const allFields = (def) => def.sections.flatMap((s) => s.fields);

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

/**
 * Prüft einen Wert für ein Feld und normalisiert ihn (z. B. Hex-Farben, URLs).
 * @param {Field} f
 * @param {unknown} value
 * @returns {{ ok: true, value: string | number | boolean } | { ok: false, error: string }}
 */
export function validateValue(f, value) {
  if (f.type === "bool") {
    if (typeof value === "boolean") return { ok: true, value };
    return { ok: false, error: "ja oder nein erwartet" };
  }
  if (f.type === "textarea") {
    const t =
      typeof value === "string"
        ? value
            .replace(/\r\n/g, "\n")
            .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
            .trim()
        : "";
    if (!t) return { ok: false, error: "leer" };
    const max = f.max ?? 2000;
    return t.length <= max ? { ok: true, value: t } : { ok: false, error: `höchstens ${max} Zeichen` };
  }
  const t = asText(value);
  if (!t) return { ok: false, error: "leer" };
  switch (f.type) {
    case "text": {
      const max = f.max ?? 100;
      return t.length <= max ? { ok: true, value: t } : { ok: false, error: `höchstens ${max} Zeichen` };
    }
    case "email":
      return EMAIL.test(t) && t.length <= 200
        ? { ok: true, value: t.toLowerCase() }
        : { ok: false, error: "E-Mail-Adresse erwartet" };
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
    case "select":
      return f.options?.some((o) => o.value === t) ? { ok: true, value: t } : { ok: false, error: "ungültige Auswahl" };
    case "number": {
      if (!/^-?\d+([.,]\d+)?$/.test(t)) return { ok: false, error: "Zahl erwartet" };
      const n = Number(t.replace(",", "."));
      if (f.min !== undefined && n < f.min) return { ok: false, error: `mindestens ${f.min}` };
      if (f.max !== undefined && n > f.max) return { ok: false, error: `höchstens ${f.max}` };
      return { ok: true, value: n };
    }
  }
  return { ok: false, error: "unbekannter Typ" };
}

/**
 * Prüft alle Werte einer Anfrage gegen die Definition.
 * @param {FormDefinition} def
 * @param {unknown} input
 */
export function validateValues(def, input) {
  const raw =
    input && typeof input === "object" && !Array.isArray(input) ? /** @type {Record<string, unknown>} */ (input) : {};
  /** @type {Record<string, string | number | boolean>} */
  const values = {};
  /** @type {Record<string, string>} */
  const errors = {};
  const fields = allFields(def);
  for (const f of fields) {
    const v = raw[f.key];
    if (v === undefined || v === null || v === "" || v === false) continue;
    const r = validateValue(f, v);
    if (r.ok) values[f.key] = r.value;
    else errors[f.key] = r.error;
  }
  const groups = new Set(fields.filter((f) => f.group && values[f.key] !== undefined).map((f) => f.group));
  /** @type {string[]} */
  const missing = [];
  for (const f of fields)
    if ((f.required || (f.group && groups.has(f.group))) && values[f.key] === undefined && !errors[f.key])
      missing.push(f.key);
  return { values, errors, missing };
}

/**
 * Lesbare Zusammenfassung der Angaben (für Mails).
 * @param {FormDefinition} def
 * @param {Record<string, string | number | boolean>} values
 * @param {Record<string, boolean>} [consents]
 */
export function summarize(def, values, consents = {}) {
  const lines = [];
  for (const s of def.sections) {
    const set = s.fields.filter((f) => values[f.key] !== undefined);
    if (!set.length) continue;
    lines.push(`## ${s.title}`);
    for (const f of set) {
      const v = values[f.key];
      const shown =
        typeof v === "boolean"
          ? v
            ? "ja"
            : "nein"
          : f.type === "select"
            ? (f.options?.find((o) => o.value === v)?.label ?? v)
            : v;
      lines.push(`${f.label}: ${String(shown).includes("\n") ? `\n${String(shown).replace(/^/gm, "  ")}` : shown}`);
    }
    lines.push("");
  }
  const cs = def.consents.filter((c) => consents[c.key]);
  if (cs.length) lines.push("## Einwilligungen", ...cs.map((c) => `- ${c.label}`), "");
  return lines.join("\n").trim();
}

/** @param {any} o */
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

/**
 * Modul meetling-theme: theme.json aus den Feldern mit target.
 * @param {FormDefinition} def
 * @param {Record<string, string | number | boolean>} values
 * @param {Record<string, string>} assets Dateinamen je Upload
 * @param {string} now ISO-Datum
 */
export function buildTheme(def, values, assets, now) {
  /** @type {Record<string, any>} */
  const theme = { schemaVersion: 1 };
  for (const f of allFields(def)) {
    if (!f.target || values[f.key] === undefined) continue;
    const segs = f.target.split(".");
    let o = theme;
    for (const s of segs.slice(0, -1)) o = o[s] ??= {};
    o[/** @type {string} */ (segs.at(-1))] = values[f.key];
  }
  theme.assets = assets;
  theme.updatedAt = now;
  return dropEmpty(theme);
}
