"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Arrow } from "./Icons";
import { ThemePreview } from "./ThemePreview";
import { checkField, toHex, type FormDefinition, type FormField, type FormValue } from "@/lib/forms";

type Permission = "ok" | "needs-key" | "denied";
type Upload = { name: string; data: string; preview: string; type: string };
type State = "loading" | "login" | "ready" | "error";

const MIME: Record<string, string> = { png: "image/png", jpeg: "image/jpeg", pdf: "application/pdf" };

/** Liest eine Datei als Base64 (ohne Data-URL-Präfix) und als Vorschau. */
function readFile(file: File): Promise<Upload> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const url = String(r.result);
      resolve({ name: file.name, data: url.slice(url.indexOf(",") + 1), preview: url, type: file.type });
    };
    r.onerror = () => reject(new Error("Datei konnte nicht gelesen werden"));
    r.readAsDataURL(file);
  });
}

/**
 * Formular aus dem Content-Repo (forms/<id>.yaml), eingebunden per ```form-Block in einer Content-Seite.
 * Senden nur nach Anmeldung (oauth2-proxy); der Formular-Dienst prüft alles und stellt per E-Mail/Webhook zu.
 */
export function Form({ def }: { def: FormDefinition }) {
  const api = `/api/form/${def.id}`;
  const store = `h2-form-${def.id}`;
  const [state, setState] = useState<State>("loading");
  const [email, setEmail] = useState<string | null>(null);
  const [permission, setPermission] = useState<Permission>("ok");
  const [values, setValues] = useState<Record<string, FormValue>>({});
  const [themeKey, setThemeKey] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [uploads, setUploads] = useState<Record<string, Upload>>({});
  const [uploadError, setUploadError] = useState("");
  const [inputGen, setInputGen] = useState<Record<string, number>>({});
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [loadError, setLoadError] = useState("");
  const pathname = usePathname();
  const loginHref = `/oauth2/start?rd=${encodeURIComponent(pathname ?? "/")}`;

  useEffect(() => {
    fetch(`${api}/session`, { credentials: "same-origin" })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          email?: string;
          permission?: Permission;
          error?: string;
        };
        if (res.status === 401) return setState("login");
        if (res.status !== 200 || !data.email || !data.permission)
          throw new Error(data.error ?? "Das Formular ist gerade nicht erreichbar.");
        setEmail(data.email);
        setPermission(data.permission);
        try {
          const saved = JSON.parse(localStorage.getItem(store) ?? "null");
          if (saved && saved.email === data.email && saved.values && typeof saved.values === "object")
            setValues(saved.values as Record<string, FormValue>);
        } catch {
          /* Speicher nicht verfügbar */
        }
        setState("ready");
      })
      .catch((e: unknown) => {
        setLoadError(e instanceof Error ? e.message : "Nicht erreichbar");
        setState("error");
      });
  }, [api, store]);

  useEffect(() => {
    if (!email) return;
    try {
      localStorage.setItem(store, JSON.stringify({ email, values }));
    } catch {
      /* Speicher nicht verfügbar */
    }
  }, [values, email, store]);

  const fields = useMemo(() => def.sections.flatMap((s) => s.fields), [def]);
  const set = (key: string, value: FormValue) => {
    setValues(({ [key]: _old, ...rest }) => (value === "" || value === false ? rest : { ...rest, [key]: value }));
    setServerErrors(({ [key]: _e, ...rest }) => rest);
  };
  const groupsSet = new Set(fields.filter((f) => f.group && values[f.key] !== undefined).map((f) => f.group));
  const isRequired = (f: FormField) => !!f.required || (!!f.group && groupsSet.has(f.group));
  const errorOf = (f: FormField) => serverErrors[f.key] || checkField(f, values[f.key]);
  const missing = fields.filter((f) => isRequired(f) && (values[f.key] === undefined || values[f.key] === ""));
  const invalid = fields.filter((f) => errorOf(f));
  const missingUploads = def.uploads.filter((u) => u.required && !uploads[u.key]);
  const missingConsents = def.consents.filter((c) => c.required && !consents[c.key]);
  const keyOk = permission === "ok" || (permission === "needs-key" && themeKey.trim() !== "");
  const canSend =
    keyOk &&
    !missing.length &&
    !invalid.length &&
    !missingUploads.length &&
    !missingConsents.length &&
    !!consents.privacy &&
    !busy &&
    !result?.ok;

  const onFile = async (u: FormDefinition["uploads"][number], file: File | undefined) => {
    setUploadError("");
    if (!file) return;
    if (!u.types.some((t) => MIME[t] === file.type))
      return setUploadError(`${u.label}: erlaubt sind ${u.types.map((t) => t.toUpperCase()).join(", ")}.`);
    if (file.size > u.maxMb * 1024 * 1024) return setUploadError(`${u.label}: größer als ${u.maxMb} MB.`);
    try {
      const a = await readFile(file);
      setUploads((x) => ({ ...x, [u.key]: a }));
    } catch {
      setUploadError(`${u.label}: Datei konnte nicht gelesen werden.`);
    }
  };
  const removeUpload = (key: string) => {
    setUploads(({ [key]: _removed, ...rest }) => rest);
    setInputGen((g) => ({ ...g, [key]: (g[key] ?? 0) + 1 }));
    setUploadError("");
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setTried(true);
    if (!canSend) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch(`${api}/submit`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          values,
          consents,
          uploads: Object.fromEntries(Object.entries(uploads).map(([k, v]) => [k, v.data])),
          ...(permission === "needs-key" ? { themeKey } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        reference?: string;
        error?: string;
        errors?: Record<string, string>;
      };
      if (res.status === 401) {
        setState("login");
        return;
      }
      if (res.status === 200 && data.ok) {
        setResult({
          ok: true,
          text: `Vielen Dank! Ihre Anfrage ${data.reference} ist eingegangen.${def.delivery.confirmation ? ` Eine Bestätigung geht an ${email}.` : ""}`,
        });
        try {
          localStorage.removeItem(store);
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

  const box = "not-prose border border-rule bg-paper p-6 sm:p-8";
  if (state === "loading")
    return (
      <div className={box}>
        <p className="text-ink-2">Formular wird geladen …</p>
      </div>
    );
  if (state === "error")
    return (
      <div className={box}>
        <p className="border-l-2 border-signal pl-4">{loadError}</p>
      </div>
    );
  if (state === "login")
    return (
      <div className={box}>
        <p className="font-display text-xl font-bold">{def.title}</p>
        <p className="mt-2 text-ink-2">Bitte melden Sie sich an, um das Formular auszufüllen.</p>
        <a href={loginHref} className="arr btn btn-red mt-5 inline-flex items-center gap-2">
          Anmelden <Arrow />
        </a>
      </div>
    );
  if (permission === "denied")
    return (
      <div className={box}>
        <p className="border-l-2 border-signal pl-4">
          Sie sind als <strong>{email}</strong> angemeldet. Diese Adresse ist für dieses Formular noch nicht
          freigeschaltet. Bitte wenden Sie sich an Ihre Ansprechperson bei H2 invent oder nutzen Sie das{" "}
          <Link href="/kontakt/" className="ul">
            Kontaktformular
          </Link>
          .
        </p>
      </div>
    );
  if (result?.ok)
    return (
      <div className={box} role="status">
        <p className="text-lg">{result.text}</p>
        {def.successText && <p className="mt-2 text-ink-2">{def.successText}</p>}
      </div>
    );

  const showError = (f: FormField) => (touched[f.key] || tried) && errorOf(f);
  const preview = def.module === "meetling-theme";

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label={def.title}
      className={`not-prose grid items-start gap-10 ${preview ? "xl:grid-cols-[minmax(0,1fr)_340px]" : ""}`}
    >
      <div className="space-y-10">
        <div>
          <p className="font-display text-2xl font-bold">{def.title}</p>
          {def.description && <p className="mt-2 text-ink-2">{def.description}</p>}
          <p className="mt-2 text-sm text-ink-2">
            Angemeldet als <strong className="text-ink">{email}</strong>. Pflichtfelder sind mit * markiert.
          </p>
        </div>
        {permission === "needs-key" && (
          <div>
            <label htmlFor={`${def.id}-themeKey`} className="block text-sm font-semibold">
              Kürzel Ihres Themes *
            </label>
            <input
              id={`${def.id}-themeKey`}
              className="mt-1.5 h-11 w-full max-w-sm border border-rule-2 bg-paper px-3"
              value={themeKey}
              maxLength={63}
              onChange={(e) => setThemeKey(e.target.value)}
            />
            <p className="mt-1 text-sm text-ink-2">
              Ihr Konto darf mehrere Themes pflegen. Das Kürzel erhalten Sie von uns.
            </p>
          </div>
        )}
        {def.sections.map((s) => (
          <fieldset key={s.title} className="border-t border-rule pt-6">
            <legend className="pr-3 font-display text-xl font-bold">{s.title}</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              {s.fields.map((f) => (
                <Field
                  key={f.key}
                  id={`${def.id}-${f.key.replace(/\./g, "-")}`}
                  f={f}
                  value={values[f.key]}
                  required={isRequired(f)}
                  error={showError(f) || ""}
                  boolError={(tried || !!touched[f.key]) && isRequired(f) && values[f.key] !== true}
                  onChange={(v) => set(f.key, v)}
                  onBlur={() => setTouched((t) => ({ ...t, [f.key]: true }))}
                />
              ))}
            </div>
          </fieldset>
        ))}

        {def.uploads.length > 0 && (
          <fieldset className="border-t border-rule pt-6">
            <legend className="pr-3 font-display text-xl font-bold">Dateien</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-3">
              {def.uploads.map((u) => {
                const up = uploads[u.key];
                return (
                  <div key={u.key}>
                    <label htmlFor={`${def.id}-upload-${u.key}`} className="block text-sm font-semibold">
                      {u.label}
                      {u.required && " *"}
                    </label>
                    <input
                      key={`${u.key}-${inputGen[u.key] ?? 0}`}
                      id={`${def.id}-upload-${u.key}`}
                      type="file"
                      accept={u.types.map((t) => MIME[t]).join(",")}
                      className="mt-1.5 block w-full text-sm"
                      onChange={(e) => void onFile(u, e.target.files?.[0])}
                    />
                    <p className="mt-1 text-[13px] text-ink-2">
                      {u.types.map((t) => t.toUpperCase()).join(", ")}, höchstens {u.maxMb} MB
                    </p>
                    {up && (
                      <div className="mt-2 flex items-center gap-3">
                        {up.type.startsWith("image/") ? (
                          // Vorschau aus der lokal gelesenen Datei (data:-URL, von der CSP erlaubt)
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={up.preview}
                            alt={`Vorschau ${u.label}`}
                            className="h-10 w-auto border border-rule"
                          />
                        ) : (
                          <span className="truncate text-sm">{up.name}</span>
                        )}
                        <button
                          type="button"
                          className="ul text-sm text-ink-2"
                          aria-label={`${u.label} entfernen`}
                          onClick={() => removeUpload(u.key)}
                        >
                          Entfernen
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {uploadError && <p className="mt-2 text-sm text-signal">{uploadError}</p>}
          </fieldset>
        )}

        <fieldset className="space-y-3 border-t border-rule pt-6">
          <legend className="pr-3 font-display text-xl font-bold">Abschluss</legend>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1"
              checked={!!consents.privacy}
              onChange={(e) => setConsents((c) => ({ ...c, privacy: e.target.checked }))}
            />
            <span>
              Ich habe die{" "}
              <Link href="/datenschutz/" className="ul">
                Datenschutzhinweise
              </Link>{" "}
              gelesen. Meine Angaben werden zur Bearbeitung der Anfrage gespeichert. *
            </span>
          </label>
          {def.consents.map((c) => (
            <label key={c.key} className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1"
                checked={!!consents[c.key]}
                onChange={(e) => setConsents((x) => ({ ...x, [c.key]: e.target.checked }))}
              />
              <span>
                {c.label}
                {c.required ? " *" : ""}
              </span>
            </label>
          ))}
          <div className="pt-3">
            <button
              type="submit"
              className="arr btn btn-red inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={busy}
              aria-describedby={`${def.id}-submit-hint`}
            >
              {busy ? "Wird gesendet …" : def.submitLabel} <Arrow />
            </button>
            <div id={`${def.id}-submit-hint`} className="mt-3 space-y-1 text-sm" aria-live="polite">
              {result && !result.ok && <p className="text-signal">{result.text}</p>}
              {!canSend && !busy && (
                <ul className="space-y-1 text-ink-2">
                  {!keyOk && <li>Bitte das Kürzel Ihres Themes angeben.</li>}
                  {missing.length > 0 && (
                    <li>Es fehlen noch Pflichtangaben: {missing.map((f) => f.label).join(", ")}.</li>
                  )}
                  {invalid.length > 0 && <li>Bitte prüfen: {invalid.map((f) => f.label).join(", ")}.</li>}
                  {missingUploads.length > 0 && (
                    <li>Bitte hochladen: {missingUploads.map((u) => u.label).join(", ")}.</li>
                  )}
                  {!consents.privacy && <li>Bitte bestätigen Sie die Datenschutzhinweise.</li>}
                  {missingConsents.length > 0 && (
                    <li>Bitte bestätigen: {missingConsents.map((c) => c.label).join(", ")}.</li>
                  )}
                </ul>
              )}
            </div>
          </div>
        </fieldset>
      </div>

      {preview && (
        <aside className="xl:sticky xl:top-24" aria-label="Vorschau">
          <ThemePreview draft={values} logo={uploads.logo?.preview} favicon={uploads.favicon?.preview} />
        </aside>
      )}
    </form>
  );
}

function Field({
  id,
  f,
  value,
  required,
  error,
  boolError,
  onChange,
  onBlur,
}: {
  id: string;
  f: FormField;
  value: FormValue | undefined;
  required: boolean;
  error: string;
  boolError: boolean;
  onChange: (v: FormValue) => void;
  onBlur: () => void;
}) {
  const hint = error || f.help;
  if (f.type === "bool")
    return (
      <label htmlFor={id} className="flex items-start gap-3 sm:col-span-2">
        <input
          id={id}
          type="checkbox"
          className="mt-1"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>
          {f.label}
          {required && " *"}
          {f.help && <span className="block text-sm text-ink-2">{f.help}</span>}
          {boolError && <span className="block text-sm text-signal">Bitte bestätigen.</span>}
        </span>
      </label>
    );
  const v = typeof value === "string" ? value : "";
  const full =
    f.width === "full" || (f.width !== "half" && (f.type === "textarea" || (f.type === "text" && (f.max ?? 100) > 60)));
  const cls = `w-full border bg-paper px-3 ${error ? "border-signal" : "border-rule-2"}`;
  const common = {
    id,
    value: v,
    onBlur,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": hint ? `${id}-hint` : undefined,
  } as const;
  const hex = f.type === "color" ? toHex(value) : undefined;
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {f.label}
        {required && " *"}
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
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        {f.type === "textarea" ? (
          <textarea
            {...common}
            rows={5}
            maxLength={f.max ?? 2000}
            placeholder={f.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={`${cls} py-2`}
          />
        ) : f.type === "select" ? (
          <select {...common} onChange={(e) => onChange(e.target.value)} className={`${cls} h-11`}>
            <option value="">Bitte wählen</option>
            {f.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...common}
            type={f.type === "email" ? "email" : f.type === "url" ? "url" : f.type === "phone" ? "tel" : "text"}
            inputMode={
              f.type === "number"
                ? "decimal"
                : f.type === "url"
                  ? "url"
                  : f.type === "phone"
                    ? "tel"
                    : f.type === "email"
                      ? "email"
                      : undefined
            }
            placeholder={
              f.placeholder ??
              (f.type === "url"
                ? "https://"
                : f.type === "href"
                  ? "https://… oder support@…"
                  : f.type === "color"
                    ? // Platzhalter im Eingabefeld, keine Gestaltung
                      // eslint-disable-next-line no-restricted-syntax
                      "#1d3557"
                    : undefined)
            }
            maxLength={f.type === "text" ? (f.max ?? 100) : 300}
            onChange={(e) => onChange(e.target.value)}
            className={`${cls} h-11`}
          />
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className={`mt-1 text-sm ${error ? "text-signal" : "text-ink-2"}`}>
          {hint}
        </p>
      )}
    </div>
  );
}
