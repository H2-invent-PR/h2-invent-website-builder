// Formular-Dienst: nimmt Formulare aus dem Content-Repo entgegen (Definition forms/<id>.yaml, beim Build als
// /forms/<id>.json exportiert), prüft alle Angaben und stellt sie per E-Mail und/oder Webhook zu.
// Grundsätze:
// - Die E-Mail-Adresse kommt nur von oauth2-proxy über nginx (Header X-Auth-Request-Email), nie vom Client.
// - Nur nginx darf den Dienst fragen (Header X-Form-Gateway mit FORM_GATEWAY_TOKEN).
// - Empfänger und Webhook-URLs stehen nur in der Umgebung; die Definition nennt nur Schlüssel.
// - Modul meetling-theme: Freischaltung über zugriff.json im Theme-Repo (Forgejo, nur lesen), theme.json im ZIP.
import crypto from "node:crypto";
import { allowedThemes, createAccessCache, resolveTheme } from "./access.mjs";
import {
  EMAIL,
  FORM_ID,
  TARGET_KEY,
  buildTheme,
  parseFormDefinition,
  summarize,
  validateValues,
} from "./definition.mjs";
import { checkUpload } from "./uploads.mjs";
import { sendWebhook } from "./webhook.mjs";
import { createZip } from "./zip.mjs";

export { parseFormDefinition, validateValue, validateValues, summarize, buildTheme } from "./definition.mjs";
export { createZip } from "./zip.mjs";
export { sendWebhook, verifySignature } from "./webhook.mjs";
export { allowedThemes, parseAccess, resolveTheme } from "./access.mjs";
export { checkUpload, sniffImage } from "./uploads.mjs";

/** Grenzen für Anfragen */
export const LIMITS = Object.freeze({ sessionBody: 4 * 1024, submitBody: 12 * 1024 * 1024 });

/** @param {string} key z. B. "theme-team" → "THEME_TEAM" */
export const envKey = (key) => key.toUpperCase().replace(/-/g, "_");

/**
 * Konfiguration aus der Umgebung. Secrets dürfen auch als Datei kommen (`<NAME>_FILE`).
 * @param {Record<string, string | undefined>} env
 * @param {(p: string) => string} [readFile]
 */
export function loadConfig(env, readFile) {
  /** @param {string} name */
  const secret = (name) => {
    const file = env[`${name}_FILE`];
    if (file && readFile) return readFile(file).trim();
    return (env[name] ?? "").trim();
  };
  const clean = (/** @type {string | undefined} */ v) => (v ?? "").trim();
  const cfg = {
    port: Number(env.PORT ?? 8082),
    siteOrigin: new URL(clean(env.SITE_URL) || "https://h2-invent.com").origin,
    gatewayToken: secret("FORM_GATEWAY_TOKEN"),
    definitionsUrl: clean(env.FORM_DEFINITIONS_URL).replace(/\/?$/, "/"),
    definitionsTtlMs: Number(env.FORM_DEFINITIONS_TTL_MS ?? 60000),
    forgejo: {
      url: clean(env.FORGEJO_URL).replace(/\/$/, ""),
      repo: clean(env.FORGEJO_REPO),
      token: secret("FORGEJO_TOKEN"),
      baseBranch: clean(env.FORGEJO_BASE_BRANCH) || "main",
      timeoutMs: Number(env.FORGEJO_TIMEOUT_MS ?? 15000),
    },
    accessFile: clean(env.THEME_ACCESS_FILE) || "zugriff.json",
    accessTtlMs: Number(env.THEME_ACCESS_TTL_MS ?? 60000),
    mail: {
      host: clean(env.SMTP_HOST),
      port: Number(env.SMTP_PORT ?? 587),
      secure: env.SMTP_SECURE === "true",
      // Ohne TLS nur für lokale Tests (Mailpit); im Betrieb immer TLS
      requireTls: env.SMTP_REQUIRE_TLS !== "false",
      user: clean(env.SMTP_USER),
      password: secret("SMTP_PASSWORD"),
      from: clean(env.MAIL_FROM),
      replyTo: clean(env.MAIL_REPLY_TO),
    },
    /** Empfänger-Adressen je Schlüssel (FORM_MAIL_<SCHLÜSSEL>) @type {Record<string, string>} */
    recipients: {},
    /** Webhooks je Schlüssel (FORM_WEBHOOK_<SCHLÜSSEL>_URL / _SECRET) @type {Record<string, { url: string, secret: string, timeoutMs: number }>} */
    webhooks: {},
    webhookAllowHttp: env.FORM_WEBHOOK_ALLOW_HTTP === "true",
    submitPerDay: Number(env.SUBMIT_PER_DAY ?? 10),
  };
  for (const [name, raw] of Object.entries(env)) {
    if (!clean(raw)) continue;
    const m = /^FORM_MAIL_([A-Z0-9_]+)$/.exec(name);
    if (m) {
      const addrs = clean(raw)
        .split(/\s*,\s*/)
        .filter(Boolean);
      if (!addrs.length || addrs.some((a) => !EMAIL.test(a))) throw new Error(`${name}: E-Mail-Adresse(n) erwartet`);
      cfg.recipients[m[1]] = addrs.join(", ");
    }
    const w = /^FORM_WEBHOOK_([A-Z0-9_]+)_URL$/.exec(name);
    if (w) {
      const key = w[1];
      let url;
      try {
        url = new URL(clean(raw));
      } catch {
        throw new Error(`${name}: URL erwartet`);
      }
      if (url.protocol !== "https:" && !(cfg.webhookAllowHttp && url.protocol === "http:"))
        throw new Error(`${name}: nur https (http nur mit FORM_WEBHOOK_ALLOW_HTTP=true für Tests)`);
      if (url.username || url.password) throw new Error(`${name}: keine Zugangsdaten in der URL, Secret verwenden`);
      const sec = secret(`FORM_WEBHOOK_${key}_SECRET`);
      if (sec.length < 32) throw new Error(`FORM_WEBHOOK_${key}_SECRET: mindestens 32 Zeichen`);
      cfg.webhooks[key] = {
        url: url.toString(),
        secret: sec,
        timeoutMs: Number(env[`FORM_WEBHOOK_${key}_TIMEOUT_MS`] ?? 10000),
      };
    }
  }
  const missing = [
    ["FORM_GATEWAY_TOKEN", cfg.gatewayToken],
    ["FORM_DEFINITIONS_URL", env.FORM_DEFINITIONS_URL],
  ]
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) throw new Error(`Fehlende Umgebungsvariablen: ${missing.join(", ")}`);
  if (cfg.gatewayToken.length < 32) throw new Error("FORM_GATEWAY_TOKEN muss mindestens 32 Zeichen haben");
  if (!/^https?:\/\//.test(cfg.definitionsUrl)) throw new Error("FORM_DEFINITIONS_URL muss eine http(s)-Adresse sein");
  if ((Object.keys(cfg.recipients).length || cfg.mail.host) && (!cfg.mail.host || !cfg.mail.from))
    throw new Error("Für E-Mails SMTP_HOST und MAIL_FROM setzen");
  if (cfg.forgejo.url && !/^[\w.-]+\/[\w.-]+$/.test(cfg.forgejo.repo))
    throw new Error("FORGEJO_REPO muss owner/repo sein");
  return cfg;
}

/**
 * Rate-Limit im Speicher (gleitendes Fenster).
 * @param {() => number} now
 */
function createLimiter(now) {
  /** @type {Map<string, number[]>} */
  const hits = new Map();
  return {
    /** @param {string} key @param {number} max @param {number} windowMs */
    allow(key, max, windowMs) {
      const t = now();
      const list = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
      if (list.length >= max) {
        hits.set(key, list);
        return false;
      }
      list.push(t);
      hits.set(key, list);
      if (hits.size > 20_000) hits.clear();
      return true;
    },
  };
}

/**
 * Definitionen von der Website laden (/forms/<id>.json) und erneut prüfen; Zwischenspeicher je ID.
 * @param {string} baseUrl
 * @param {number} ttlMs
 * @param {typeof fetch} fetchFn
 * @param {() => number} now
 */
function createDefinitions(baseUrl, ttlMs, fetchFn, now) {
  /** @type {Map<string, { at: number, def: import("./definition.mjs").FormDefinition | null }>} */
  const cache = new Map();
  return async function get(/** @type {string} */ id) {
    const hit = cache.get(id);
    if (hit && now() - hit.at < ttlMs) return hit.def;
    const res = await fetchFn(`${baseUrl}${id}.json`, { signal: AbortSignal.timeout(10_000), redirect: "error" });
    /** @type {import("./definition.mjs").FormDefinition | null} */
    let def = null;
    if (res.status === 404) def = null;
    else if (!res.ok) throw new Error(`Formular-Definition ${id}: HTTP ${res.status}`);
    else def = parseFormDefinition(await res.json(), id, `/forms/${id}.json`);
    cache.set(id, { at: now(), def });
    return def;
  };
}

/**
 * @typedef {{ method: string, path: string, headers: Record<string, string | string[] | undefined>, body: string }} Req
 * @typedef {{ status: number, body: unknown }} Res
 */

/**
 * @param {ReturnType<typeof loadConfig>} cfg
 * @param {{ fetch: typeof fetch, forgejo: ReturnType<typeof import("./forgejo.mjs").createForgejo> | null, mailer: ReturnType<typeof import("./mail.mjs").createMailer> | null, now?: () => number, log?: (m: string) => void, id?: () => string }} deps
 */
export function createFormHandler(cfg, deps) {
  const now = deps.now ?? Date.now;
  const log = deps.log ?? (() => {});
  const newId = deps.id ?? (() => crypto.randomBytes(4).toString("hex").toUpperCase());
  const limiter = createLimiter(now);
  const definitions = createDefinitions(cfg.definitionsUrl, cfg.definitionsTtlMs, deps.fetch, now);
  const access = deps.forgejo ? createAccessCache(deps.forgejo, cfg.accessFile, cfg.accessTtlMs, now) : null;
  /** @type {Map<string, { at: number, reference: string }>} */
  const recentSubmits = new Map();

  /** @param {Req} req */
  function identity(req) {
    const h = (/** @type {string} */ n) => {
      const v = req.headers[n];
      return Array.isArray(v) ? v[0] : v;
    };
    const got = Buffer.from(h("x-form-gateway") ?? "");
    const want = Buffer.from(cfg.gatewayToken);
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
    const email = (h("x-auth-request-email") ?? "").trim().toLowerCase();
    return EMAIL.test(email) && email.length <= 200 ? email : null;
  }

  /**
   * Berechtigung: ohne Modul jede angemeldete Person; meetling-theme nach zugriff.json.
   * @param {import("./definition.mjs").FormDefinition} def @param {string} email @param {string | undefined} requested
   * @returns {Promise<{ permission: "ok" | "needs-key" | "denied", slug?: string }>}
   */
  async function permissionFor(def, email, requested) {
    if (def.module !== "meetling-theme") return { permission: "ok" };
    if (!access) throw new Error("Modul meetling-theme braucht FORGEJO_URL, FORGEJO_REPO und FORGEJO_TOKEN");
    return resolveTheme(allowedThemes(await access(), email), requested);
  }

  /** @param {import("./definition.mjs").FormDefinition} def @returns {string | null} Grund, falls nicht zustellbar */
  function deliveryProblem(def) {
    if (def.delivery.mail && !cfg.recipients[envKey(def.delivery.mail)])
      return `FORM_MAIL_${envKey(def.delivery.mail)} fehlt`;
    if (def.delivery.webhook && !cfg.webhooks[envKey(def.delivery.webhook)])
      return `FORM_WEBHOOK_${envKey(def.delivery.webhook)}_URL fehlt`;
    if ((def.delivery.mail || def.delivery.confirmation) && !deps.mailer) return "SMTP nicht eingerichtet";
    return null;
  }

  /** @param {Req} req @param {import("./definition.mjs").FormDefinition} def @returns {Promise<Res>} */
  async function session(req, def) {
    const email = identity(req);
    if (!email) return { status: 401, body: { error: "Nicht angemeldet" } };
    const p = await permissionFor(def, email, undefined);
    // Bewusst ohne Kürzel oder andere Inhalte aus dem Repo
    return { status: 200, body: { email, permission: p.permission } };
  }

  /** @param {Req} req @param {import("./definition.mjs").FormDefinition} def @returns {Promise<Res>} */
  async function submit(req, def) {
    const email = identity(req);
    if (!email) return { status: 401, body: { error: "Nicht angemeldet" } };
    /** @type {any} */
    let body;
    try {
      body = JSON.parse(req.body);
    } catch {
      return { status: 400, body: { error: "Ungültiges JSON" } };
    }
    const problem = deliveryProblem(def);
    if (problem) {
      log(`Formular ${def.id}: ${problem}`);
      return { status: 503, body: { error: "Dieses Formular ist gerade nicht verfügbar." } };
    }
    const consentsIn = body?.consents && typeof body.consents === "object" ? body.consents : {};
    if (consentsIn.privacy !== true)
      return { status: 400, body: { error: "Bitte bestätigen Sie die Datenschutzhinweise." } };
    /** @type {Record<string, boolean>} */
    const consents = {};
    for (const c of def.consents) {
      if (consentsIn[c.key] === true) consents[c.key] = true;
      else if (c.required) return { status: 400, body: { error: `Bitte bestätigen: ${c.label}` } };
    }
    const { values, errors, missing } = validateValues(def, body?.values);
    if (Object.keys(errors).length) return { status: 400, body: { error: "Einige Angaben sind ungültig.", errors } };
    if (missing.length) return { status: 400, body: { error: "Es fehlen Pflichtangaben.", missing } };

    const themeKey = typeof body?.themeKey === "string" ? body.themeKey.trim().toLowerCase().slice(0, 63) : undefined;
    const p = await permissionFor(def, email, themeKey || undefined);
    if (p.permission === "needs-key") return { status: 400, body: { error: "Bitte das Kürzel Ihres Themes angeben." } };
    if (p.permission !== "ok")
      return { status: 403, body: { error: "Dieses Konto ist für das Formular nicht freigeschaltet." } };

    /** @type {{ key: string, filename: string, contentType: string, buf: Buffer }[]} */
    const files = [];
    for (const u of def.uploads) {
      const data = body?.uploads?.[u.key];
      if (data === undefined || data === null || data === "") {
        if (u.required) return { status: 400, body: { error: `Bitte hochladen: ${u.label}` } };
        continue;
      }
      const r = checkUpload(u, data);
      if (!r.ok) return { status: 400, body: { error: r.error } };
      files.push({ key: u.key, filename: `${u.key}.${r.ext}`, contentType: r.contentType, buf: r.buf });
    }

    const fingerprint = crypto
      .createHash("sha256")
      .update(
        JSON.stringify({
          values,
          consents,
          files: files.map((f) => crypto.createHash("sha256").update(f.buf).digest("hex")),
        }),
      )
      .digest("hex");
    const dupKey = `${email}:${def.id}:${fingerprint}`;
    const dup = recentSubmits.get(dupKey);
    if (dup && now() - dup.at < 10 * 60_000)
      return { status: 200, body: { ok: true, reference: dup.reference, duplicate: true } };
    if (!limiter.allow(`s:${email}:${def.id}`, cfg.submitPerDay, 86_400_000))
      return { status: 429, body: { error: "Zu viele Anfragen heute" } };

    const reference = `F-${newId()}`;
    const stamp = new Date(now()).toISOString();
    const summary = summarize(def, values, consents);
    const folder = def.module === "meetling-theme" && p.slug ? p.slug : `${def.id}-${reference}`;
    const data = {
      form: def.id,
      title: def.title,
      reference,
      submittedAt: stamp,
      submittedBy: email,
      ...(p.slug ? { theme: p.slug } : {}),
      values,
      consents: { privacy: true, ...consents },
      uploads: files.map((f) => ({ key: f.key, filename: f.filename, contentType: f.contentType, size: f.buf.length })),
    };
    /** @type {{ name: string, content: Buffer }[]} */
    const zipFiles = [{ name: `${folder}/data.json`, content: Buffer.from(`${JSON.stringify(data, null, 2)}\n`) }];
    if (def.module === "meetling-theme") {
      const assets = Object.fromEntries(files.map((f) => [f.key, f.filename]));
      const theme = buildTheme(def, values, assets, stamp);
      zipFiles.unshift({ name: `${folder}/theme.json`, content: Buffer.from(`${JSON.stringify(theme, null, 2)}\n`) });
    }
    for (const f of files) zipFiles.push({ name: `${folder}/${f.filename}`, content: f.buf });

    // Betreff: erstes ausgefülltes Pflicht-Textfeld (z. B. Organisation), sonst erstes Textfeld
    const texts = def.sections.flatMap((s) => s.fields).filter((f) => f.type === "text" && values[f.key] !== undefined);
    const firstText = texts.find((f) => f.required) ?? texts[0];
    /** @type {string[]} */
    const done = [];
    try {
      if (def.delivery.mail) {
        const zip = def.delivery.attachment === "zip" ? createZip(zipFiles, new Date(now())) : null;
        await /** @type {NonNullable<typeof deps.mailer>} */ (deps.mailer).deliver({
          to: cfg.recipients[envKey(def.delivery.mail)],
          requester: email,
          reference,
          title: def.title,
          subjectExtra: firstText ? String(values[firstText.key]) : undefined,
          summary,
          ...(zip
            ? { attachment: { filename: `${def.id}-${p.slug ? `${p.slug}-` : ""}${reference}.zip`, content: zip } }
            : {}),
        });
        done.push("mail");
      }
      if (def.delivery.webhook) {
        const target = cfg.webhooks[envKey(def.delivery.webhook)];
        await sendWebhook(
          /** @type {NonNullable<typeof target>} */ (target),
          {
            ...data,
            ...(def.module === "meetling-theme" ? { themeJson: JSON.parse(String(zipFiles[0]?.content ?? "{}")) } : {}),
            uploads: files.map((f) => ({
              key: f.key,
              filename: f.filename,
              contentType: f.contentType,
              size: f.buf.length,
              data: f.buf.toString("base64"),
            })),
          },
          deps.fetch,
          now,
        );
        done.push("webhook");
      }
    } catch (e) {
      log(
        `Formular ${def.id} ${reference}: Zustellung fehlgeschlagen (${e instanceof Error ? e.message : e})` +
          (done.length ? `, bereits zugestellt: ${done.join(", ")}` : ""),
      );
      return {
        status: 502,
        body: { error: "Die Anfrage konnte gerade nicht versendet werden. Bitte später erneut versuchen." },
      };
    }
    recentSubmits.set(dupKey, { at: now(), reference });
    if (recentSubmits.size > 5000) recentSubmits.clear();
    if (def.delivery.confirmation && deps.mailer)
      await deps.mailer
        .confirm({ to: email, reference, title: def.title, summary })
        .catch((/** @type {unknown} */ e) => log(`Bestätigung an ${email}: ${e instanceof Error ? e.message : e}`));
    log(`Formular ${def.id}: ${reference} von ${email} zugestellt (${done.join(", ")})`);
    return { status: 200, body: { ok: true, reference } };
  }

  /**
   * @param {Req} req
   * @returns {Promise<Res>}
   */
  return async function handle(req) {
    if (req.path === "/healthz") return { status: 200, body: { ok: true } };
    const origin = req.headers.origin;
    if (req.method === "POST" && typeof origin === "string" && origin !== cfg.siteOrigin)
      return { status: 403, body: { error: "Fremde Herkunft" } };
    if (req.method === "POST" && !String(req.headers["content-type"] ?? "").startsWith("application/json"))
      return { status: 415, body: { error: "JSON erwartet" } };
    const m = /^\/api\/form\/([^/]+)\/(session|submit)$/.exec(req.path);
    if (!m || !FORM_ID.test(/** @type {string} */ (m[1]))) return { status: 404, body: { error: "Nicht gefunden" } };
    const [, id, action] = /** @type {[string, string, string]} */ (m);
    // Erst Identität, dann Definition: ohne Gateway-Token keine Anfragen an die Website
    if (!identity(req)) return { status: 401, body: { error: "Nicht angemeldet" } };
    try {
      const def = await definitions(id);
      if (!def) return { status: 404, body: { error: "Formular nicht gefunden" } };
      if (action === "session" && req.method === "GET") return await session(req, def);
      if (action === "submit" && req.method === "POST") return await submit(req, def);
    } catch (e) {
      log(`Fehler: ${e instanceof Error ? e.message : e}`);
      return { status: 500, body: { error: "Interner Fehler" } };
    }
    return { status: 404, body: { error: "Nicht gefunden" } };
  };
}

export { TARGET_KEY };
