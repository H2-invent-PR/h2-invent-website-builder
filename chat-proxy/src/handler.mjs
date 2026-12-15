// Chat-Proxy für den KI-Assistenten: nimmt Fragen der Website an und fragt Mistral über die
// Conversations-API. Zwei Betriebsarten:
//  - mit MISTRAL_AGENT_ID: ein vorhandener Agent (Agents-API v1)
//  - ohne Agent: Modell, Anweisungen und Library werden bei jeder Anfrage mitgeschickt
//    (für Organisationen, die keine Agenten mehr anlegen können)
// Der API-Schlüssel bleibt auf dem Server, der Browser spricht nur mit /api/chat.

export const LIMITS = Object.freeze({ maxMessages: 8, maxChars: 1000, maxBody: 16 * 1024 });

export const DEFAULT_MODEL = "mistral-medium-latest";
export const DEFAULT_INSTRUCTIONS = [
  "Du bist der Assistent auf der Website von H2 invent (h2-invent.com).",
  "Antworte auf Deutsch, knapp und sachlich, in der Sie-Form.",
  "Suche vor jeder Antwort mit document_library und antworte nur auf Basis der gefundenen Inhalte.",
  "Wenn die Inhalte die Frage nicht beantworten, sag das und verweise auf das Telefon 07621 9515700.",
  "Gib keine Preise, Zusagen oder Rechtsauskünfte, die nicht in den Inhalten stehen.",
].join(" ");

/** Marker, mit dem das Modell die Folgefragen vom Antworttext trennt. */
export const FOLLOW_UP_MARKER = "[[folgefragen]]";

/**
 * Wird immer an die Anweisungen angehängt (auch bei MISTRAL_INSTRUCTIONS), damit der Chat
 * nach jeder Antwort Folgefragen als Buttons anbieten kann.
 */
export const FOLLOW_UP_RULE = [
  `Beende jede Antwort mit einer eigenen Zeile ${FOLLOW_UP_MARKER} und darunter zwei bis drei kurze Folgefragen,`,
  "die der Nutzer als Nächstes stellen könnte, je eine Zeile beginnend mit „- “.",
  "Die Folgefragen sind aus Sicht des Nutzers formuliert, höchstens 80 Zeichen lang",
  "und lassen sich mit den Inhalten aus document_library beantworten.",
].join(" ");

export const FOLLOW_UP_LIMITS = Object.freeze({ max: 3, maxChars: 120 });

/**
 * Trennt die Folgefragen vom Antworttext. Erkannt werden der Marker [[folgefragen]] und
 * zur Sicherheit auch eine Zeile „Folgefragen:“ (fett oder als Überschrift).
 * Folgefragen werden als reiner Text zurückgegeben (Markdown entfernt, gekürzt, ohne Duplikate).
 * @param {string} text
 * @returns {{ answer: string, followUps: string[] }}
 */
export function splitFollowUps(text) {
  const lines = text.split(/\r?\n/);
  const isMarker = (/** @type {string} */ l) =>
    /^\s*(?:\[\[\s*folgefragen\s*\]\]|[#*_\s]*(?:mögliche\s+)?folgefragen\s*:?[*_\s]*)\s*$/i.test(l);
  let at = -1;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (isMarker(lines[i] ?? "")) {
      at = i;
      break;
    }
  }
  if (at < 0) return { answer: text.trim(), followUps: [] };
  /** @type {string[]} */
  const followUps = [];
  for (const line of lines.slice(at + 1)) {
    const m = /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/.exec(line);
    if (!m) continue;
    const q = (m[1] ?? "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*_`#>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, FOLLOW_UP_LIMITS.maxChars);
    if (q && !followUps.includes(q)) followUps.push(q);
    if (followUps.length >= FOLLOW_UP_LIMITS.max) break;
  }
  return { answer: lines.slice(0, at).join("\n").trim(), followUps };
}

/**
 * Bereinigt einen Wert aus env_file oder Secret-Datei: Leerzeichen, Zeilenumbrüche (auch \r aus
 * Windows-Dateien) und umschließende Anführungszeichen entfernen.
 * @param {string | undefined} v
 */
export function cleanSecret(v) {
  if (!v) return "";
  let s = v.trim();
  if (s.length >= 2 && (s[0] === '"' || s[0] === "'") && s.at(-1) === s[0]) s = s.slice(1, -1).trim();
  return s;
}

/**
 * Liest den API-Schlüssel aus MISTRAL_API_KEY oder aus der Datei in MISTRAL_API_KEY_FILE (Docker-/Swarm-Secret).
 * @param {Record<string, string | undefined>} env
 * @param {(path: string) => string} readFile
 */
export function readApiKey(env, readFile) {
  if (env.MISTRAL_API_KEY_FILE) return cleanSecret(readFile(env.MISTRAL_API_KEY_FILE));
  return cleanSecret(env.MISTRAL_API_KEY);
}

/**
 * Liest die Konfiguration aus Umgebungsvariablen. Fehlt Pflichtangaben, wird ein Fehler geworfen.
 * @param {Record<string, string | undefined>} env
 * @param {(path: string) => string} [readFile] liest MISTRAL_API_KEY_FILE
 */
export function loadConfig(env, readFile = () => "") {
  const apiKey = readApiKey(env, readFile);
  const libraryIds = (env.MISTRAL_LIBRARY_IDS ?? "")
    .split(",")
    .map((x) => cleanSecret(x))
    .filter(Boolean);
  const missing = apiKey ? [] : ["MISTRAL_API_KEY oder MISTRAL_API_KEY_FILE"];
  if (!env.MISTRAL_AGENT_ID && libraryIds.length === 0) missing.push("MISTRAL_AGENT_ID oder MISTRAL_LIBRARY_IDS");
  if (missing.length) throw new Error(`Fehlende Umgebungsvariablen: ${missing.join(", ")}`);
  const siteUrl = new URL(env.SITE_URL ?? "https://h2-invent.com");
  return {
    apiKey,
    agentId: cleanSecret(env.MISTRAL_AGENT_ID),
    model: env.MISTRAL_MODEL || DEFAULT_MODEL,
    instructions: env.MISTRAL_INSTRUCTIONS || DEFAULT_INSTRUCTIONS,
    libraryIds,
    temperature: Number(env.MISTRAL_TEMPERATURE ?? 0.3),
    apiUrl: (env.MISTRAL_API_URL ?? "https://api.mistral.ai/v1").replace(/\/$/, ""),
    port: Number(env.PORT ?? 8081),
    perMinute: Number(env.RATE_LIMIT_PER_MINUTE ?? 10),
    perDay: Number(env.RATE_LIMIT_PER_DAY ?? 100),
    timeoutMs: Number(env.MISTRAL_TIMEOUT_MS ?? 30000),
    siteOrigin: siteUrl.origin,
    siteIndexUrl: env.SITE_INDEX_URL ?? "",
  };
}

/**
 * Body für POST /v1/conversations. Mit Agent nur agent_id, sonst Modell, Anweisungen und Library.
 * @param {{ agentId: string, model: string, instructions: string, libraryIds: string[], temperature: number }} cfg
 * @param {{role: string, content: string}[]} messages
 */
export function conversationBody(cfg, messages) {
  const base = {
    inputs: messages.map((m) => ({ role: m.role, content: m.content })),
    stream: false,
    store: false,
  };
  if (cfg.agentId) return { agent_id: cfg.agentId, ...base };
  return {
    model: cfg.model,
    instructions: `${cfg.instructions}\n\n${FOLLOW_UP_RULE}`,
    tools: [{ type: "document_library", library_ids: cfg.libraryIds }],
    completion_args: { temperature: cfg.temperature },
    ...base,
  };
}

/**
 * Prüft den Request-Body und gibt die bereinigten Nachrichten zurück.
 * @param {unknown} body
 * @returns {{ ok: true, messages: {role: "user" | "assistant", content: string}[] } | { ok: false, error: string }}
 */
export function validate(body) {
  const msgs = /** @type {any} */ (body)?.messages;
  if (!Array.isArray(msgs) || msgs.length === 0) return { ok: false, error: "messages fehlt" };
  const recent = msgs.slice(-LIMITS.maxMessages);
  const out = [];
  for (const m of recent) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string")
      return { ok: false, error: "Ungültige Nachricht" };
    const content = m.content.trim().slice(0, LIMITS.maxChars);
    if (content) out.push({ role: m.role, content });
  }
  // Die Begrüßung der Website ist eine Assistenten-Nachricht ohne Frage davor: führende Antworten weglassen
  while (out[0]?.role === "assistant") out.shift();
  if (out.at(-1)?.role !== "user") return { ok: false, error: "Letzte Nachricht muss eine Frage sein" };
  return { ok: true, messages: out };
}

/**
 * Einfaches Rate-Limit im Speicher je Client (Minute und Tag).
 * @param {{ perMinute: number, perDay: number }} opts
 * @param {() => number} [now]
 */
export function createRateLimiter({ perMinute, perDay }, now = Date.now) {
  /** @type {Map<string, number[]>} */
  const hits = new Map();
  return {
    /** @param {string} key */
    allow(key) {
      const t = now();
      const list = (hits.get(key) ?? []).filter((x) => t - x < 86_400_000);
      const lastMinute = list.filter((x) => t - x < 60_000).length;
      if (lastMinute >= perMinute || list.length >= perDay) {
        hits.set(key, list);
        return false;
      }
      list.push(t);
      hits.set(key, list);
      if (hits.size > 10_000) for (const [k, v] of hits) if (!v.some((x) => t - x < 86_400_000)) hits.delete(k);
      return true;
    },
  };
}

/**
 * Zieht Antworttext und Quellen aus einer Antwort der Conversations-API.
 * @param {any} data
 */
export function parseResponse(data) {
  const entries = Array.isArray(data?.outputs) ? data.outputs : [];
  const msg = [...entries].reverse().find((e) => e?.type === "message.output");
  if (!msg) return { text: "", refs: [] };
  if (typeof msg.content === "string") return { text: msg.content.trim(), refs: [] };
  let text = "";
  /** @type {{ title: string, url: string }[]} */
  const refs = [];
  for (const c of Array.isArray(msg.content) ? msg.content : []) {
    if (c?.type === "text" && typeof c.text === "string") text += c.text;
    else if (c?.type === "tool_reference") refs.push({ title: String(c.title ?? ""), url: String(c.url ?? "") });
  }
  return { text: text.trim(), refs };
}

/**
 * Ordnet Quellen Seiten der Website zu. Nur Links auf die eigene Website werden ausgegeben.
 * @param {{ title: string, url: string }[]} refs
 * @param {string} siteOrigin
 * @param {{ href: string, title: string }[]} index
 */
export function mapSources(refs, siteOrigin, index) {
  const byTitle = new Map(index.map((e) => [norm(e.title), e]));
  /** @type {Map<string, { title: string, href: string }>} */
  const out = new Map();
  for (const r of refs) {
    let href = "";
    let title = r.title;
    try {
      const u = r.url ? new URL(r.url) : null;
      if (u && u.origin === siteOrigin) href = u.pathname;
    } catch {
      /* ungültige URL ignorieren */
    }
    const hit = href ? index.find((e) => e.href === href) : byTitle.get(norm(r.title));
    if (hit) {
      href = hit.href;
      title = hit.title;
    }
    if (href.startsWith("/") && !href.startsWith("/protect/") && !out.has(href))
      out.set(href, { title: title || href, href });
  }
  return [...out.values()].slice(0, 5);
}

/** @param {string} s */
function norm(s) {
  return s
    .toLowerCase()
    .replace(/\.(md|markdown|txt|pdf|html?)$/, "")
    .replace(/[^a-z0-9äöüß]+/g, " ")
    .trim();
}

/**
 * Fragt den Mistral-Agenten. Es wird nichts bei Mistral gespeichert (store: false).
 * @param {ReturnType<typeof loadConfig>} cfg
 * @param {{role: string, content: string}[]} messages
 * @param {typeof fetch} fetchImpl
 */
export async function askAgent(cfg, messages, fetchImpl) {
  const res = await fetchImpl(`${cfg.apiUrl}/conversations`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify(conversationBody(cfg, messages)),
    signal: AbortSignal.timeout(cfg.timeoutMs),
  });
  if (!res.ok) {
    // Nur Fehlercode und -meldung von Mistral protokollieren (hilft bei der Einrichtung), nie Eingaben
    const err = await res.json().catch(() => ({}));
    const code = typeof err?.code === "number" || typeof err?.code === "string" ? ` (Code ${err.code})` : "";
    const msg = describeError(err?.message ?? err?.detail);
    throw new Error(`Mistral antwortet mit ${res.status}${code}${msg}`);
  }
  return parseResponse(await res.json());
}

/**
 * Fehlermeldung von Mistral für das Log. Validierungsfehler (422) kommen als Objekt mit Feldnamen;
 * Felder "input" (enthalten die gesendeten Werte, also evtl. Fragen) werden entfernt.
 * @param {unknown} m
 */
export function describeError(m) {
  if (typeof m === "string") return `: ${m.slice(0, 300)}`;
  if (!m || typeof m !== "object") return "";
  const text = JSON.stringify(m, (k, v) => (k === "input" || k === "ctx" ? undefined : v));
  return `: ${text.slice(0, 500)}`;
}

/**
 * Baut die Verarbeitung für POST /api/chat. Unabhängig von node:http, damit sie testbar ist.
 * @param {ReturnType<typeof loadConfig>} cfg
 * @param {{ fetch: typeof fetch, log?: (msg: string) => void, now?: () => number }} deps
 */
export function createChatHandler(cfg, deps) {
  const limiter = createRateLimiter(cfg, deps.now);
  const log = deps.log ?? (() => {});
  /** @type {{ at: number, items: { href: string, title: string }[] }} */
  let index = { at: 0, items: [] };

  async function siteIndex() {
    if (!cfg.siteIndexUrl) return [];
    const t = (deps.now ?? Date.now)();
    if (t - index.at < 600_000) return index.items;
    try {
      const res = await deps.fetch(cfg.siteIndexUrl, { signal: AbortSignal.timeout(5000) });
      const data = res.ok ? await res.json() : [];
      const items = Array.isArray(data)
        ? data.filter((e) => typeof e?.href === "string" && typeof e?.title === "string")
        : [];
      index = { at: t, items: items.map((e) => ({ href: e.href, title: e.title })) };
    } catch {
      index = { at: t, items: index.items };
    }
    return index.items;
  }

  /**
   * @param {{ method: string, client: string, origin?: string, contentType?: string, body: string }} req
   * @returns {Promise<{ status: number, body: Record<string, unknown> }>}
   */
  return async function handle(req) {
    if (req.method !== "POST") return { status: 405, body: { error: "Nur POST" } };
    if (req.origin && req.origin !== cfg.siteOrigin) return { status: 403, body: { error: "Fremde Herkunft" } };
    if (!req.contentType?.startsWith("application/json")) return { status: 415, body: { error: "JSON erwartet" } };
    if (req.body.length > LIMITS.maxBody) return { status: 413, body: { error: "Anfrage zu groß" } };
    let parsed;
    try {
      parsed = JSON.parse(req.body);
    } catch {
      return { status: 400, body: { error: "Ungültiges JSON" } };
    }
    const v = validate(parsed);
    if (!v.ok) return { status: 400, body: { error: v.error } };
    if (!limiter.allow(req.client)) return { status: 429, body: { error: "Zu viele Anfragen" } };
    try {
      const { text, refs } = await askAgent(cfg, v.messages, deps.fetch);
      const { answer, followUps } = splitFollowUps(text);
      if (!answer) return { status: 502, body: { error: "Leere Antwort" } };
      const sources = mapSources(refs, cfg.siteOrigin, await siteIndex());
      return { status: 200, body: { answer, sources, followUps } };
    } catch (e) {
      // Fragen werden nicht protokolliert, nur der Fehler
      log(`Mistral-Fehler: ${e instanceof Error ? e.message : String(e)}`);
      return { status: 502, body: { error: "Assistent nicht erreichbar" } };
    }
  };
}
