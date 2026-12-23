"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Arrow } from "./Icons";
import { THEME_ASSETS, THEME_MAX_IMAGE_BYTES, type ThemeAssetKey, type ThemeField } from "@/lib/theme-fields";

type Draft = Record<string, string | boolean>;
type Permission = "ok" | "needs-key" | "denied";
type Asset = { name: string; data: string; preview: string };

const SIGN_IN = "/oauth2/start?rd=%2Ftools%2Fkonfigurator%2F";
const STORE = "h2-theme-form";

/** Liest eine Datei als Base64 (ohne Data-URL-Präfix) und als Vorschau. */
function readImage(file: File): Promise<Asset> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const url = String(r.result);
      resolve({ name: file.name, data: url.slice(url.indexOf(",") + 1), preview: url });
    };
    r.onerror = () => reject(new Error("Datei konnte nicht gelesen werden"));
    r.readAsDataURL(file);
  });
}

async function api<T>(path: string, body?: unknown): Promise<{ status: number; data: T }> {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) {
    // Anmeldung über oauth2-proxy, keine Next-Seite
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = SIGN_IN;
    throw new Error("Nicht angemeldet");
  }
  return { status: res.status, data: (await res.json().catch(() => ({}))) as T };
}

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const URL_RE = /^https:\/\/[^\s/?#@:]+\.[^\s]{2,}$/i;
const MAIL_RE = /^(mailto:)?[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

/** Schnelle Prüfung im Browser; verbindlich prüft der Theme-Service. */
function check(f: ThemeField, v: string | boolean | undefined): string {
  if (v === undefined || v === "") return "";
  if (typeof v === "boolean") return "";
  const t = v.trim();
  switch (f.type) {
    case "text":
      return t.length > (f.max ?? 100) ? `Höchstens ${f.max ?? 100} Zeichen.` : "";
    case "url":
      return URL_RE.test(t) ? "" : "Bitte eine vollständige https-Adresse angeben.";
    case "href":
      return URL_RE.test(t) || MAIL_RE.test(t) ? "" : "Bitte eine https-Adresse oder E-Mail-Adresse angeben.";
    case "color":
      // Beispielwert im Hinweistext, keine Gestaltung
      // eslint-disable-next-line no-restricted-syntax
      return HEX.test(t) ? "" : "Bitte eine Hex-Farbe angeben, z. B. #1d3557.";
    case "phone":
      return /^\+?[0-9 ()/-]{5,30}$/.test(t) ? "" : "Bitte eine Telefonnummer angeben.";
    case "serverId":
      return /^[A-Za-z0-9._-]{1,64}$/.test(t) ? "" : "Nur Buchstaben, Ziffern, Punkt, Minus und Unterstrich.";
    case "slug":
      return /^[a-z0-9][a-z0-9-]{0,62}$/.test(t.toLowerCase()) ? "" : "Nur Kleinbuchstaben, Ziffern und Bindestrich.";
  }
  return "";
}

const toHex = (v: unknown) => {
  if (typeof v !== "string" || !HEX.test(v.trim())) return undefined;
  const h = v.trim().replace(/^#/, "");
  return `#${h.length === 3 ? [...h].map((c) => c + c).join("") : h}`.toLowerCase();
};

/**
 * Theme-Formular: Angaben ausfüllen, Logos hochladen, absenden. Der Theme-Service prüft alles, baut ein ZIP
 * (theme.json + Bilder) und schickt es per E-Mail an H2 invent; die Person erhält eine Bestätigung.
 * Die E-Mail-Adresse kommt aus der Anmeldung (oauth2-proxy) und lässt sich nicht ändern.
 */
export function ThemeForm() {
  const [email, setEmail] = useState<string | null>(null);
  const [permission, setPermission] = useState<Permission | null>(null);
  const [fields, setFields] = useState<ThemeField[]>([]);
  const [draft, setDraft] = useState<Draft>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [assets, setAssets] = useState<Partial<Record<ThemeAssetKey, Asset>>>({});
  const [assetError, setAssetError] = useState("");
  const [inputGen, setInputGen] = useState<Partial<Record<ThemeAssetKey, number>>>({});
  const [privacy, setPrivacy] = useState(false);
  const [screenshot, setScreenshot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    api<{ email?: string; permission?: Permission; fields?: ThemeField[]; error?: string }>("/api/theme/session")
      .then(({ status, data }) => {
        if (status !== 200 || !data.email || !data.permission)
          throw new Error(data.error ?? "Der Theme-Konfigurator ist gerade nicht erreichbar.");
        setEmail(data.email);
        setPermission(data.permission);
        setFields(Array.isArray(data.fields) ? data.fields : []);
        // Entwurf aus diesem Browser wiederherstellen (ohne Bilder)
        try {
          const saved = JSON.parse(localStorage.getItem(STORE) ?? "null");
          if (saved && saved.email === data.email && saved.draft && typeof saved.draft === "object")
            setDraft(saved.draft as Draft);
        } catch {
          /* Speicher nicht verfügbar */
        }
      })
      .catch((e: unknown) => setLoadError(e instanceof Error ? e.message : "Nicht erreichbar"));
  }, []);

  useEffect(() => {
    if (!email) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ email, draft }));
    } catch {
      /* Speicher nicht verfügbar */
    }
  }, [draft, email]);

  const visible = useMemo(
    () => fields.filter((f) => f.key !== "themeKey" || permission === "needs-key"),
    [fields, permission],
  );
  // Abschnitte in der Reihenfolge des Fragenkatalogs; das Kürzel zuerst
  const sections = useMemo(() => {
    const map = new Map<string, ThemeField[]>();
    for (const f of visible) {
      const s = f.key === "themeKey" ? "Theme" : (f.section ?? "Weitere Angaben");
      map.set(s, [...(map.get(s) ?? []), f]);
    }
    return [...map.entries()];
  }, [visible]);

  const set = (key: string, value: string | boolean) => {
    setDraft(({ [key]: _old, ...rest }) => (value === "" || value === false ? rest : { ...rest, [key]: value }));
    setServerErrors(({ [key]: _e, ...rest }) => rest);
  };

  const groupsSet = new Set(visible.filter((f) => f.group && draft[f.key] !== undefined).map((f) => f.group));
  const isRequired = (f: ThemeField) => !!f.required || (!!f.group && groupsSet.has(f.group));
  const errorOf = (f: ThemeField) => serverErrors[f.key] || check(f, draft[f.key]);
  const missing = visible.filter((f) => isRequired(f) && (draft[f.key] === undefined || draft[f.key] === ""));
  const invalid = visible.filter((f) => errorOf(f));
  const ready = permission === "ok" || (permission === "needs-key" && !!draft.themeKey);
  const canSend = ready && missing.length === 0 && invalid.length === 0 && privacy && !busy && !result?.ok;

  const onFile = async (key: ThemeAssetKey, file: File | undefined) => {
    setAssetError("");
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) return setAssetError("Bitte PNG oder JPEG verwenden.");
    if (file.size > THEME_MAX_IMAGE_BYTES) return setAssetError("Die Datei ist größer als 2 MB.");
    try {
      const a = await readImage(file);
      setAssets((x) => ({ ...x, [key]: a }));
    } catch {
      setAssetError("Die Datei konnte nicht gelesen werden.");
    }
  };
  const removeAsset = (key: ThemeAssetKey) => {
    setAssets(({ [key]: _removed, ...rest }) => rest);
    setInputGen((g) => ({ ...g, [key]: (g[key] ?? 0) + 1 }));
    setAssetError("");
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setTried(true);
    if (!canSend) return;
    setBusy(true);
    setResult(null);
    try {
      const { status, data } = await api<{
        ok?: boolean;
        reference?: string;
        error?: string;
        missing?: string[];
        errors?: Record<string, string>;
      }>("/api/theme/submit", {
        draft,
        consent: { privacy, screenshot },
        assets: Object.fromEntries(Object.entries(assets).map(([k, v]) => [k, v?.data])),
      });
      if (status === 200 && data.ok) {
        setResult({
          ok: true,
          text: `Vielen Dank! Ihre Anfrage ${data.reference} ist eingegangen. Eine Bestätigung geht an ${email}.`,
        });
        try {
          localStorage.removeItem(STORE);
        } catch {
          /* Speicher nicht verfügbar */
        }
      } else {
        if (data.errors) setServerErrors(data.errors);
        setResult({ ok: false, text: data.error ?? "Das Absenden hat nicht geklappt." });
      }
    } catch {
      setResult({ ok: false, text: "Das Absenden hat nicht geklappt." });
    } finally {
      setBusy(false);
    }
  };

  if (loadError) return <p className="border-l-2 border-signal pl-4">{loadError}</p>;
  if (!permission) return <p className="text-ink-2">Wird geladen …</p>;
  if (permission === "denied")
    return (
      <p className="max-w-[720px] border-l-2 border-signal pl-4">
        Sie sind als <strong>{email}</strong> angemeldet. Diese Adresse ist noch nicht für Themes freigeschaltet. Bitte
        wenden Sie sich an Ihre Ansprechperson bei H2 invent oder nutzen Sie das{" "}
        <Link href="/kontakt/" className="ul">
          Kontaktformular
        </Link>
        .
      </p>
    );
  if (result?.ok)
    return (
      <div className="max-w-[720px] border-l-2 border-signal pl-4" role="status">
        <p className="text-lg">{result.text}</p>
        <p className="mt-2 text-ink-2">Wir prüfen die Angaben und melden uns, sobald das Theme bereitsteht.</p>
      </div>
    );

  const showError = (f: ThemeField) => (touched[f.key] || tried) && errorOf(f);

  return (
    <form noValidate onSubmit={submit} className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-10">
        <p className="text-sm text-ink-2">
          Angemeldet als <strong className="text-ink">{email}</strong>. Pflichtfelder sind mit * markiert.
        </p>
        {sections.map(([title, list]) => (
          <fieldset key={title} className="border-t border-rule pt-6">
            <legend className="pr-3 font-display text-xl font-bold">{title}</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              {list.map((f) => {
                const id = `f-${f.key.replace(/\./g, "-")}`;
                const err = showError(f);
                const req = isRequired(f);
                const v = draft[f.key];
                if (f.type === "bool")
                  return (
                    <label key={f.key} htmlFor={id} className="flex items-start gap-3 sm:col-span-2">
                      <input
                        id={id}
                        type="checkbox"
                        className="mt-1"
                        checked={v === true}
                        onChange={(e) => set(f.key, e.target.checked)}
                      />
                      <span>
                        {f.label}
                        {req && " *"}
                        {f.help && <span className="block text-sm text-ink-2">{f.help}</span>}
                        {(tried || touched[f.key]) && req && v !== true && (
                          <span className="block text-sm text-signal">Bitte bestätigen.</span>
                        )}
                      </span>
                    </label>
                  );
                const hex = f.type === "color" ? toHex(v) : undefined;
                return (
                  <div key={f.key} className={f.type === "text" && (f.max ?? 100) > 60 ? "sm:col-span-2" : ""}>
                    <label htmlFor={id} className="block text-sm font-semibold">
                      {f.label}
                      {req && " *"}
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      {f.type === "color" && (
                        <input
                          type="color"
                          aria-label={`${f.label} wählen`}
                          className={`h-11 w-12 shrink-0 cursor-pointer border border-rule-2 bg-paper p-1 ${hex ? "" : "opacity-25"}`}
                          // Startwert des Farbwählers, keine Gestaltung
                          // eslint-disable-next-line no-restricted-syntax
                          value={hex ?? "#000000"}
                          onChange={(e) => set(f.key, e.target.value)}
                        />
                      )}
                      <input
                        id={id}
                        type={f.type === "url" ? "url" : f.type === "phone" ? "tel" : "text"}
                        inputMode={f.type === "url" ? "url" : f.type === "phone" ? "tel" : undefined}
                        placeholder={
                          f.type === "url"
                            ? "https://"
                            : f.type === "href"
                              ? "https://… oder support@…"
                              : f.type === "color"
                                ? // Platzhalter im Eingabefeld, keine Gestaltung
                                  // eslint-disable-next-line no-restricted-syntax
                                  "#1d3557"
                                : undefined
                        }
                        maxLength={f.type === "text" ? (f.max ?? 100) : 300}
                        value={typeof v === "string" ? v : ""}
                        onChange={(e) => set(f.key, e.target.value)}
                        onBlur={() => setTouched((t) => ({ ...t, [f.key]: true }))}
                        aria-invalid={err ? true : undefined}
                        aria-describedby={err || f.help ? `${id}-hint` : undefined}
                        className={`h-11 w-full border bg-paper px-3 ${err ? "border-signal" : "border-rule-2"}`}
                      />
                    </div>
                    {(err || f.help) && (
                      <p id={`${id}-hint`} className={`mt-1 text-sm ${err ? "text-signal" : "text-ink-2"}`}>
                        {err || f.help}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}

        <fieldset className="border-t border-rule pt-6">
          <legend className="pr-3 font-display text-xl font-bold">Logos</legend>
          <p className="mt-2 text-sm text-ink-2">Optional. PNG oder JPEG, höchstens 2 MB je Bild.</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            {THEME_ASSETS.map((a) => (
              <div key={a.key}>
                <label htmlFor={`asset-${a.key}`} className="block text-sm font-semibold">
                  {a.label}
                </label>
                <input
                  key={`${a.key}-${inputGen[a.key] ?? 0}`}
                  id={`asset-${a.key}`}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="mt-1.5 block w-full text-sm"
                  onChange={(e) => void onFile(a.key, e.target.files?.[0])}
                />
                {assets[a.key] && (
                  <div className="mt-2 flex items-center gap-3">
                    {/* Vorschau aus der lokal gelesenen Datei (data:-URL, von der CSP erlaubt) */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={assets[a.key]!.preview}
                      alt={`Vorschau ${a.label}`}
                      className="h-10 w-auto border border-rule"
                    />
                    <button
                      type="button"
                      className="ul text-sm text-ink-2"
                      aria-label={`${a.label} entfernen`}
                      onClick={() => removeAsset(a.key)}
                    >
                      Entfernen
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {assetError && <p className="mt-2 text-sm text-signal">{assetError}</p>}
        </fieldset>

        <fieldset className="space-y-3 border-t border-rule pt-6">
          <legend className="pr-3 font-display text-xl font-bold">Abschluss</legend>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
            <span>
              Ich habe die{" "}
              <Link href="/datenschutz/" className="ul">
                Datenschutzhinweise
              </Link>{" "}
              gelesen. Meine Angaben werden zur Erstellung des Themes gespeichert. *
            </span>
          </label>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1"
              checked={screenshot}
              onChange={(e) => setScreenshot(e.target.checked)}
            />
            <span>H2 invent darf einen Screenshot meines Meetlings zu Demonstrationszwecken verwenden (optional).</span>
          </label>
          <div className="pt-3">
            <button
              type="submit"
              className="arr btn btn-red inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={busy}
              aria-describedby="theme-submit-hint"
            >
              {busy ? "Wird gesendet …" : "Theme senden"} <Arrow />
            </button>
            <div id="theme-submit-hint" className="mt-3 space-y-1 text-sm" aria-live="polite">
              {result && !result.ok && <p className="text-signal">{result.text}</p>}
              {!canSend && !busy && (
                <ul className="space-y-1 text-ink-2">
                  {!ready && <li>Bitte das Kürzel Ihres Themes angeben.</li>}
                  {missing.length > 0 && (
                    <li>Es fehlen noch Pflichtangaben: {missing.map((f) => f.label).join(", ")}.</li>
                  )}
                  {invalid.length > 0 && <li>Bitte prüfen: {invalid.map((f) => f.label).join(", ")}.</li>}
                  {!privacy && <li>Bitte bestätigen Sie die Datenschutzhinweise.</li>}
                </ul>
              )}
            </div>
          </div>
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-24" aria-label="Vorschau">
        <Preview draft={draft} logo={assets.logo?.preview} favicon={assets.favicon?.preview} />
      </aside>
    </form>
  );
}

/** Vereinfachte Vorschau: Header, Buttons, Badges, Footer mit den gewählten Farben und Texten. */
function Preview({ draft, logo, favicon }: { draft: Draft; logo?: string; favicon?: string }) {
  const s = (k: string) => (typeof draft[k] === "string" ? String(draft[k]) : "");
  const primary = toHex(draft["colors.primary"]) ?? "var(--ink)";
  const secondary = toHex(draft["colors.secondary"]) ?? "var(--ink-2)";
  const header = toHex(draft["header.color"]) ?? primary;
  const badges = [
    ["Organisator", toHex(draft["badges.organizer"]) ?? secondary],
    ["Terminplanung", toHex(draft["badges.scheduling"]) ?? secondary],
    ["Intern", toHex(draft["badges.internal"]) ?? secondary],
  ] as const;
  const links = [
    s("support.text") && s("support.text"),
    s("footerLink.text") && s("footerLink.text"),
    "Impressum",
    "Datenschutz",
  ].filter(Boolean);
  return (
    <div>
      <p className="text-sm font-semibold">Vorschau</p>
      <div className="mt-2 border border-rule bg-paper text-[14px]" aria-hidden>
        <div className="flex items-center gap-3 px-4 py-3 text-paper" style={{ background: header }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {favicon && <img src={favicon} alt="" className="size-5 bg-paper" />}
          <span className="truncate font-semibold">{s("header.text") || s("organisation") || "Ihr Meetling"}</span>
        </div>
        <div className="space-y-4 p-4">
          <div className="flex h-12 items-center">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="max-h-12 w-auto" />
            ) : (
              <span className="text-ink-2">Logo</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-2 font-semibold text-paper" style={{ background: primary }}>
              Konferenz starten
            </span>
            <span className="border-2 px-3 py-1.5 font-semibold" style={{ borderColor: secondary, color: secondary }}>
              Termin planen
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {badges.map(([label, c]) => (
              <span key={label} className="px-2 py-0.5 text-[12px] text-paper" style={{ background: c }}>
                {label}
              </span>
            ))}
          </div>
          <p className="truncate text-ink-2">{s("meetingUrl") || "https://ihr-meetling.example"}</p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule px-4 py-3 text-[12px] text-ink-2">
          {links.map((l) => (
            <span key={l} className="underline">
              {l}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[12px] text-ink-2">Vereinfachte Darstellung, das fertige Theme kann abweichen.</p>
    </div>
  );
}
