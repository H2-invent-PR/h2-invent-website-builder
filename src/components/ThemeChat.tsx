"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChatText } from "./Chat";
import { Arrow } from "./Icons";
import {
  THEME_ASSETS,
  THEME_MAX_IMAGE_BYTES,
  themeLabel,
  type ThemeAssetKey,
  type ThemeField,
} from "@/lib/theme-fields";

// local: Hinweise der Oberfläche (Fehler), gehen nicht an den Assistenten
type Msg = { role: "user" | "assistant"; text: string; local?: boolean };
type Draft = Record<string, string | boolean>;
type Permission = "ok" | "needs-key" | "denied";
type Asset = { name: string; data: string; preview: string };

const SIGN_IN = "/oauth2/start?rd=%2Ftools%2Fkonfigurator%2F";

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

/**
 * Theme-Konfigurator: Gespräch mit dem Assistenten (Theme-Service, LibreChat-Agent), Angaben-Übersicht,
 * Uploads, Einwilligungen und Absenden. Die E-Mail-Adresse kommt aus der Anmeldung (oauth2-proxy).
 */
/** Liste aller Fragen mit Status: beantwortet (Wert) oder offen */
function FieldList({ items, draft, open }: { items: ThemeField[]; draft: Draft; open: string[] }) {
  return (
    <ul className="mt-2 space-y-1.5 text-[15px]">
      {items.map((f) => {
        const v = draft[f.key];
        const isOpen = open.includes(f.key);
        return (
          <li key={f.key} className="flex gap-2">
            <span aria-hidden className={`mt-0.5 w-4 shrink-0 ${isOpen ? "text-ink-2" : "text-signal"}`}>
              {isOpen ? "○" : "✓"}
            </span>
            <span className="min-w-0">
              <span className={isOpen ? "text-ink-2" : "text-sm text-ink-2"}>
                {f.label}
                <span className="sr-only">{isOpen ? " (offen)" : " (beantwortet)"}</span>
              </span>
              {!isOpen && (
                <span className="flex items-center gap-2 break-all">
                  {typeof v === "string" && /^#[0-9a-f]{6}$/.test(v) && (
                    <span aria-hidden className="inline-block size-4 border border-rule-2" style={{ background: v }} />
                  )}
                  {typeof v === "boolean" ? (v ? "ja" : "nein") : v}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function ThemeChat() {
  const [email, setEmail] = useState<string | null>(null);
  const [permission, setPermission] = useState<Permission | null>(null);
  const [fields, setFields] = useState<ThemeField[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState<Draft>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [expect, setExpect] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [assets, setAssets] = useState<Partial<Record<ThemeAssetKey, Asset>>>({});
  const [assetError, setAssetError] = useState("");
  // Zähler je Bild, um das Dateifeld nach „Entfernen“ zurückzusetzen
  const [inputGen, setInputGen] = useState<Partial<Record<ThemeAssetKey, number>>>({});
  const [privacy, setPrivacy] = useState(false);
  const [screenshot, setScreenshot] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const chatBox = useRef<HTMLElement>(null);
  const [chatHeight, setChatHeight] = useState<number | null>(null);

  // Chat so hoch, dass er beim Öffnen der Seite genau bis zum unteren Fensterrand reicht
  useEffect(() => {
    const fit = () => {
      const el = chatBox.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      setChatHeight(Math.max(380, Math.floor(window.innerHeight - top - 16)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [permission]);

  useEffect(() => {
    api<{ email?: string; permission?: Permission; fields?: ThemeField[]; error?: string }>("/api/theme/session")
      .then(({ status, data }) => {
        if (status !== 200 || !data.email || !data.permission) {
          setMsgs([{ role: "assistant", text: data.error ?? "Der Theme-Konfigurator ist gerade nicht erreichbar." }]);
          return;
        }
        setEmail(data.email);
        setPermission(data.permission);
        const f = Array.isArray(data.fields) ? data.fields : [];
        setFields(f);
        setMissing(f.filter((x) => x.required).map((x) => x.key));
        setMsgs([
          {
            role: "assistant",
            text:
              data.permission === "denied"
                ? `Sie sind als **${data.email}** angemeldet. Diese Adresse ist noch nicht für Themes freigeschaltet. Bitte wenden Sie sich an Ihre Ansprechperson bei H2 invent.`
                : `Hallo! Ich nehme mit Ihnen die Angaben für Ihr Meetling-Theme auf. Sie sind als **${data.email}** angemeldet. Wie heißt Ihre Organisation, und unter welcher Adresse läuft Ihr Meetling?`,
          },
        ]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy || permission === "denied") return;
    const next: Msg[] = [...msgs, { role: "user", text: q }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const { status, data } = await api<{
        answer?: string;
        draft?: Draft;
        missing?: string[];
        errors?: Record<string, string>;
        permission?: Permission;
        fields?: ThemeField[];
        expect?: string | null;
        error?: string;
      }>("/api/theme/chat", {
        messages: next.filter((m) => !m.local).map((m) => ({ role: m.role, content: m.text })),
        draft,
        expect,
      });
      if (status !== 200) throw new Error(data.error ?? "Der Assistent antwortet gerade nicht.");
      // Angaben immer übernehmen, auch wenn der Assistent keinen Text liefert
      if (data.draft) setDraft(data.draft);
      setMsgs([...next, { role: "assistant", text: data.answer?.trim() || "Danke, übernommen." }]);
      if (data.missing) setMissing(data.missing);
      setExpect(typeof data.expect === "string" ? data.expect : null);
      setErrors(data.errors ?? {});
      if (data.permission) setPermission(data.permission);
      if (Array.isArray(data.fields)) setFields(data.fields);
    } catch (e) {
      setMsgs([...next, { role: "assistant", text: e instanceof Error ? e.message : "Fehler", local: true }]);
    } finally {
      setBusy(false);
    }
  };

  const pick = async (key: ThemeAssetKey, file: File | undefined) => {
    setAssetError("");
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) return setAssetError("Bitte PNG oder JPEG hochladen.");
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

  const submit = async () => {
    setBusy(true);
    setResult(null);
    try {
      const { status, data } = await api<{ ok?: boolean; reference?: string; error?: string }>("/api/theme/submit", {
        draft,
        consent: { privacy, screenshot },
        assets: Object.fromEntries(Object.entries(assets).map(([k, v]) => [k, v?.data])),
      });
      if (status === 200 && data.ok)
        setResult({
          ok: true,
          text: `Vielen Dank! Ihre Anfrage ${data.reference} ist eingegangen. Sie erhalten eine Bestätigung an ${email}.`,
        });
      else setResult({ ok: false, text: data.error ?? "Das Absenden hat nicht geklappt." });
    } catch {
      setResult({ ok: false, text: "Das Absenden hat nicht geklappt." });
    } finally {
      setBusy(false);
    }
  };

  const ready = permission === "ok" && missing.length === 0 && privacy && !busy && !result?.ok;
  // Warum „Theme absenden“ noch gesperrt ist
  const blockers = [
    permission === "needs-key" ? "Nennen Sie im Chat das Kürzel Ihres Themes." : "",
    missing.length ? `Es fehlen noch Pflichtangaben: ${missing.map((k) => themeLabel(fields, k)).join(", ")}.` : "",
    privacy ? "" : "Bitte bestätigen Sie die Datenschutzhinweise.",
  ].filter(Boolean);
  // Offene Fragen: Pflicht laut Dienst (inkl. Gruppen), optional alles Übrige ohne Wert
  const visible = fields.filter((f) => f.key !== "themeKey" || permission === "needs-key");
  const requiredFields = visible.filter((f) => f.required || missing.includes(f.key));
  const optionalFields = visible.filter((f) => !requiredFields.includes(f));
  const openRequired = requiredFields.filter((f) => draft[f.key] === undefined).map((f) => f.key);
  const openOptional = optionalFields.filter((f) => draft[f.key] === undefined).map((f) => f.key);
  const label = (key: string) => themeLabel(fields, key);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Höhe = Fenster minus Kopfzeile und Seitenkopf: der Chat passt ohne Scrollen ganz ins Fenster, der Verlauf scrollt innen */}
      <section
        aria-label="Gespräch mit dem Assistenten"
        ref={chatBox}
        style={chatHeight ? { height: chatHeight } : undefined}
        className="flex h-[calc(100dvh-17rem)] min-h-[380px] flex-col border border-rule bg-paper lg:sticky lg:top-[5.5rem]"
      >
        <div ref={list} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5" aria-live="polite">
          {msgs.map((m, i) => (
            <div
              key={i}
              className={m.role === "user" ? "ml-10 bg-tint px-4 py-3" : "mr-10 border-l-2 border-signal px-4 py-1"}
            >
              {m.role === "assistant" ? <ChatText text={m.text} /> : <p className="whitespace-pre-line">{m.text}</p>}
            </div>
          ))}
          {busy && <p className="text-sm text-ink-2">Der Assistent schreibt …</p>}
        </div>
        {permission !== null && permission !== "denied" && fields.length > 0 && (
          // Immer sichtbar: was noch offen ist
          <div className="border-t border-rule bg-tint px-4 py-2 text-sm" aria-live="polite">
            {openRequired.length > 0 ? (
              <p>
                <span className="font-semibold">Noch offen ({openRequired.length}):</span>{" "}
                {openRequired.map(label).join(", ")}
              </p>
            ) : (
              <p>
                <span className="font-semibold">Alle Pflichtangaben vollständig.</span>{" "}
                {openOptional.length > 0 ? `Optional offen: ${openOptional.length}. ` : ""}
                Zum Abschließen rechts bestätigen und „Theme absenden“ klicken.
              </p>
            )}
          </div>
        )}
        <form
          className="flex gap-2 border-t border-rule p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <label className="sr-only" htmlFor="theme-input">
            Ihre Antwort
          </label>
          <textarea
            id="theme-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // Enter sendet, Umschalt+Enter macht eine neue Zeile
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(input);
              }
            }}
            rows={2}
            maxLength={2000}
            disabled={busy || (permission !== "ok" && permission !== "needs-key")}
            placeholder="Ihre Antwort …"
            className="flex-1 resize-none border border-rule-2 bg-paper px-3 py-2 outline-none focus:border-ink"
          />
          <button type="submit" className="btn btn-red" disabled={busy || !input.trim()}>
            Senden
          </button>
        </form>
      </section>

      <aside className="space-y-8" aria-label="Ihre Angaben">
        <div>
          <h2 className="text-xl font-bold">Ihre Angaben</h2>
          {email && <p className="mt-1 text-sm text-ink-2">Angemeldet als {email}</p>}
          {permission !== "denied" && fields.length > 0 && (
            <>
              <h3 className="mt-5 text-sm font-semibold">
                Pflichtangaben ({requiredFields.length - openRequired.length}/{requiredFields.length})
              </h3>
              <FieldList items={requiredFields} draft={draft} open={openRequired} />
              {/* Optionale Fragen eingeklappt, damit die Seite kurz bleibt */}
              <details className="mt-5">
                <summary className="cursor-pointer text-sm font-semibold">
                  Optional ({optionalFields.length - openOptional.length}/{optionalFields.length})
                </summary>
                <FieldList items={optionalFields} draft={draft} open={openOptional} />
              </details>
            </>
          )}
          {Object.keys(errors).length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-signal">
              {Object.entries(errors).map(([k, e]) => (
                <li key={k}>
                  {label(k)}: {e}
                </li>
              ))}
            </ul>
          )}
        </div>

        {permission !== "denied" && (
          <>
            <div>
              <h2 className="text-xl font-bold">Logos (optional)</h2>
              <p className="mt-1 text-sm text-ink-2">PNG oder JPEG, höchstens 2 MB.</p>
              <div className="mt-3 space-y-3">
                {THEME_ASSETS.map((a) => (
                  <div key={a.key}>
                    <label className="block text-sm font-semibold" htmlFor={`asset-${a.key}`}>
                      {a.label}
                    </label>
                    <div className="mt-1 flex items-center gap-3">
                      <input
                        key={`${a.key}-${inputGen[a.key] ?? 0}`}
                        id={`asset-${a.key}`}
                        type="file"
                        accept="image/png,image/jpeg"
                        onChange={(e) => void pick(a.key, e.target.files?.[0])}
                        className="text-sm"
                      />
                      {assets[a.key] && (
                        <>
                          {/* Vorschau aus der lokal gelesenen Datei (data:-URL, von der CSP erlaubt) */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={assets[a.key]!.preview}
                            alt={`Vorschau ${a.label}`}
                            className="h-8 w-auto border border-rule"
                          />
                          <button
                            type="button"
                            className="ul text-sm text-ink-2"
                            aria-label={`${a.label} entfernen`}
                            onClick={() => removeAsset(a.key)}
                          >
                            Entfernen
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {assetError && <p className="text-sm text-signal">{assetError}</p>}
              </div>
            </div>

            <div className="space-y-3 text-[15px]">
              <label className="flex gap-3">
                <input
                  type="checkbox"
                  checked={privacy}
                  onChange={(e) => setPrivacy(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  Ich habe die{" "}
                  <Link href="/datenschutz/" className="ul" target="_blank">
                    Datenschutzhinweise
                  </Link>{" "}
                  gelesen. Meine Angaben werden zur Erstellung des Themes gespeichert.
                </span>
              </label>
              <label className="flex gap-3">
                <input
                  type="checkbox"
                  checked={screenshot}
                  onChange={(e) => setScreenshot(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  H2 invent darf einen Screenshot meines Meetlings zu Demonstrationszwecken verwenden (optional).
                </span>
              </label>
            </div>

            <div>
              <button
                type="button"
                className="arr btn btn-red inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!ready}
                aria-describedby={!ready && blockers.length ? "theme-submit-hint" : undefined}
                onClick={() => void submit()}
              >
                Theme absenden <Arrow />
              </button>
              {!ready && !busy && !result?.ok && blockers.length > 0 && (
                <ul id="theme-submit-hint" className="mt-3 space-y-1 text-sm text-ink-2">
                  {blockers.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {result && (
                <p className={`mt-3 text-[15px] ${result.ok ? "" : "text-signal"}`} role="status">
                  {result.text}
                </p>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
