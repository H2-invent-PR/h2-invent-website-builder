/**
 * Formulare aus dem Content-Repo (forms/<id>.yaml). Die Definition prüft beim Build
 * form-service/src/definition.mjs; hier nur Typen und die schnelle Prüfung im Browser.
 * Verbindlich prüft der Formular-Dienst.
 */
export type FieldType =
  "text" | "textarea" | "email" | "url" | "href" | "color" | "bool" | "phone" | "select" | "number" | "serverId";

export type FormField = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  min?: number;
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  group?: string;
  target?: string;
  width?: "full" | "half";
};

export type FormDefinition = {
  id: string;
  title: string;
  description?: string;
  login: true;
  submitLabel: string;
  successText?: string;
  module?: "meetling-theme";
  delivery: { mail?: string; webhook?: string; attachment: "zip" | "none"; confirmation: boolean };
  sections: { title: string; fields: FormField[] }[];
  uploads: { key: string; label: string; types: ("png" | "jpeg" | "pdf")[]; maxMb: number; required?: boolean }[];
  consents: { key: string; label: string; required?: boolean }[];
};

export type FormValue = string | boolean;

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const URL_RE = /^https:\/\/[^\s/?#@:]+\.[^\s]{2,}$/i;
const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

/** Schnelle Prüfung im Browser; leere Werte sind hier kein Fehler (Pflicht prüft der Aufrufer). */
export function checkField(f: FormField, v: FormValue | undefined): string {
  if (v === undefined || v === "" || typeof v === "boolean") return "";
  const t = v.trim();
  switch (f.type) {
    case "text":
      return t.length > (f.max ?? 100) ? `Höchstens ${f.max ?? 100} Zeichen.` : "";
    case "textarea":
      return t.length > (f.max ?? 2000) ? `Höchstens ${f.max ?? 2000} Zeichen.` : "";
    case "email":
      return MAIL_RE.test(t) ? "" : "Bitte eine E-Mail-Adresse angeben.";
    case "url":
      return URL_RE.test(t) ? "" : "Bitte eine vollständige https-Adresse angeben.";
    case "href":
      return URL_RE.test(t) || MAIL_RE.test(t.replace(/^mailto:/i, ""))
        ? ""
        : "Bitte eine https-Adresse oder E-Mail-Adresse angeben.";
    case "color":
      // Beispielwert im Hinweistext, keine Gestaltung
      // eslint-disable-next-line no-restricted-syntax
      return HEX.test(t) ? "" : "Bitte eine Hex-Farbe angeben, z. B. #1d3557.";
    case "phone":
      return /^\+?[0-9 ()/-]{5,30}$/.test(t) ? "" : "Bitte eine Telefonnummer angeben.";
    case "serverId":
      return /^[A-Za-z0-9._-]{1,64}$/.test(t) ? "" : "Nur Buchstaben, Ziffern, Punkt, Minus und Unterstrich.";
    case "select":
      return f.options?.some((o) => o.value === t) ? "" : "Bitte eine Auswahl treffen.";
    case "number": {
      if (!/^-?\d+([.,]\d+)?$/.test(t)) return "Bitte eine Zahl angeben.";
      const n = Number(t.replace(",", "."));
      if (f.min !== undefined && n < f.min) return `Mindestens ${f.min}.`;
      if (f.max !== undefined && n > f.max) return `Höchstens ${f.max}.`;
      return "";
    }
  }
  return "";
}

/** Hex-Farbe normalisieren (#abc → #aabbcc) oder undefined */
export function toHex(v: unknown): string | undefined {
  if (typeof v !== "string" || !HEX.test(v.trim())) return undefined;
  const h = v.trim().replace(/^#/, "");
  return `#${h.length === 3 ? [...h].map((c) => c + c).join("") : h}`.toLowerCase();
}
