// Theme-Service: Gespräch über einen LibreChat-Agenten, Prüfung der Angaben, Pull Request in Forgejo und E-Mails.
// Grundsätze:
// - Die E-Mail-Adresse kommt nur von oauth2-proxy über nginx (Header X-Auth-Request-Email), nie vom Client.
// - Inhalte aus dem Repo (Zugriffsdatei, vorhandene Themes, PR-Adressen) gehen nie an den Chat oder den Agenten.
//   Einzige Ausnahme: der Fragenkatalog questions.json (nur Feldbeschreibungen, streng geprüft); die Oberfläche
//   bekommt davon nur Schlüssel, Beschriftung und Pflicht, und nur für berechtigte Konten.
// - Der Hauptbranch wird nie beschrieben: Änderungen nur auf neuen Branches mit Pull Request.
import crypto from "node:crypto";
import { allowedThemes, createAccessCache, resolveTheme } from "./access.mjs";
import { PATCH_MARKER, askAgent, controlContext, parseAgentReply } from "./agent.mjs";
import { ASSETS, checkImage } from "./images.mjs";
import { createZip } from "./zip.mjs";
import { createQuestionsCache } from "./questions.mjs";
import { EMAIL } from "./schema.mjs";

export {
  FIELDS,
  applyPatch,
  buildTheme,
  cleanDraft,
  createSchema,
  missingFields,
  parseQuestions,
  validateField,
} from "./schema.mjs";
export { createQuestionsCache } from "./questions.mjs";
export { createZip } from "./zip.mjs";
export { controlContext, parseAgentReply } from "./agent.mjs";
export { allowedThemes, parseAccess, resolveTheme } from "./access.mjs";
export { checkImage, sniffImage } from "./images.mjs";

export const LIMITS = Object.freeze({
  maxMessages: 40,
  maxChars: 2000,
  chatBody: 96 * 1024,
  submitBody: 9 * 1024 * 1024,
});

/** @param {string | undefined} v */
const clean = (v) => (v ?? "").trim().replace(/^["']|["']$/g, "");

/**
 * Konfiguration aus der Umgebung. Secrets alternativ aus Dateien (*_FILE).
 * @param {Record<string, string | undefined>} env
 * @param {(path: string) => string} [readFile]
 */
export function loadConfig(env, readFile = () => "") {
  /** @param {string} name */
  const secret = (name) => clean(env[`${name}_FILE`] ? readFile(String(env[`${name}_FILE`])) : env[name]);
  const cfg = {
    port: Number(env.PORT ?? 8082),
    siteOrigin: new URL(env.SITE_URL ?? "https://h2-invent.com").origin,
    gatewayToken: secret("THEME_GATEWAY_TOKEN"),
    agent: {
      url: clean(env.LIBRECHAT_URL).replace(/\/$/, ""),
      apiKey: secret("LIBRECHAT_API_KEY"),
      // Standard LibreChat Agents API; für Tests z. B. Mistral oder vLLM/Ollama (/v1/chat/completions)
      path: clean(env.LLM_API_PATH) || "/api/agents/v1/chat/completions",
      // LLM_MODEL hat Vorrang; bei LibreChat die Agent-ID
      model: clean(env.LLM_MODEL) || clean(env.LIBRECHAT_AGENT_ID),
      timeoutMs: Number(env.LIBRECHAT_TIMEOUT_MS ?? 60000),
    },
    forgejo: {
      url: clean(env.FORGEJO_URL).replace(/\/$/, ""),
      repo: clean(env.FORGEJO_REPO),
      token: secret("FORGEJO_TOKEN"),
      baseBranch: clean(env.FORGEJO_BASE_BRANCH) || "main",
      timeoutMs: Number(env.FORGEJO_TIMEOUT_MS ?? 15000),
    },
    // Zustellung: "mail" (Standard, ZIP mit theme.json und Bildern per E-Mail) oder "pr" (Branch + Pull Request)
    delivery: clean(env.THEME_DELIVERY) || "mail",
    // Chat mit dem KI-Assistenten (optional); ohne ihn nur das Formular
    chatEnabled: env.THEME_CHAT_ENABLED === "true",
    accessFile: clean(env.THEME_ACCESS_FILE) || "zugriff.json",
    questionsFile: clean(env.THEME_QUESTIONS_FILE) || "questions.json",
    themeDir: clean(env.THEME_DIR) || "themes/{slug}",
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
      team: clean(env.MAIL_TEAM),
    },
    limits: {
      chatPerMinute: Number(env.CHAT_PER_MINUTE ?? 15),
      chatPerDay: Number(env.CHAT_PER_DAY ?? 300),
      submitPerDay: Number(env.SUBMIT_PER_DAY ?? 5),
    },
  };
  const missing = [
    ...(cfg.chatEnabled
      ? [
          ["LIBRECHAT_URL", cfg.agent.url],
          ["LIBRECHAT_API_KEY", cfg.agent.apiKey],
          ["LIBRECHAT_AGENT_ID oder LLM_MODEL", cfg.agent.model],
        ]
      : []),
    ["FORGEJO_URL", cfg.forgejo.url],
    ["FORGEJO_REPO", cfg.forgejo.repo],
    ["FORGEJO_TOKEN", cfg.forgejo.token],
    ["SMTP_HOST", cfg.mail.host],
    ["MAIL_FROM", cfg.mail.from],
    ["MAIL_TEAM", cfg.mail.team],
    // Pflicht: Der Dienst läuft als eigener Container; ohne Token könnte jemand nginx umgehen und die E-Mail fälschen
    ["THEME_GATEWAY_TOKEN", cfg.gatewayToken],
  ]
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) throw new Error(`Fehlende Umgebungsvariablen: ${missing.join(", ")}`);
  if (!["mail", "pr"].includes(cfg.delivery)) throw new Error("THEME_DELIVERY muss mail oder pr sein");
  if (cfg.gatewayToken.length < 32) throw new Error("THEME_GATEWAY_TOKEN muss mindestens 32 Zeichen haben");
  if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.forgejo.repo)) throw new Error("FORGEJO_REPO muss owner/repo sein");
  if (!cfg.themeDir.includes("{slug}")) throw new Error("THEME_DIR muss {slug} enthalten");
  if (!/^\/[A-Za-z0-9._~/-]*$/.test(cfg.agent.path) || cfg.agent.path.includes("..") || cfg.agent.path.includes("//"))
    throw new Error("LLM_API_PATH muss mit / beginnen und darf nur einen Pfad enthalten");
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
 * Nachrichtenverlauf prüfen.
 * @param {unknown} msgs
 */
function cleanMessages(msgs) {
  if (!Array.isArray(msgs)) return null;
  /** @type {{ role: "user" | "assistant", content: string }[]} */
  const out = [];
  for (const m of msgs.slice(-LIMITS.maxMessages)) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.trim().slice(0, LIMITS.maxChars);
    if (content) out.push({ role: m.role, content });
  }
  while (out[0]?.role === "assistant") out.shift();
  return out.length && out.at(-1)?.role === "user" ? out : null;
}

/**
 * @typedef {{ method: string, path: string, headers: Record<string, string | string[] | undefined>, body: string }} Req
 * @typedef {{ status: number, body: unknown }} Res
 */

/** Feste Abschlusszeile, wenn alle Pflichtangaben vorhanden sind */
export const CLOSING_HINT =
  "Damit sind alle Pflichtangaben vollständig. Wenn Sie fertig sind: rechts optional Logos hochladen, " +
  "die Datenschutzhinweise bestätigen und auf „Theme absenden“ klicken.";

/**
 * Antworttext vervollständigen: nie leer (Agent hat nur Daten geliefert) und bei vollständigen Pflichtangaben
 * immer mit den offenen optionalen Angaben und dem Hinweis zum Abschließen am Ende.
 * @param {{ fields: readonly { key: string, label: string, required?: boolean, ui?: boolean, fixed?: boolean }[], labelOf: (k: string) => string }} schema
 * @param {{ answer: string, accepted: string[], errors: Record<string, string>, missing: string[], draft: Record<string, unknown>, complete: boolean, denied: boolean }} s
 */
export function finishAnswer(schema, s) {
  let text = s.answer.trim();
  if (!text) {
    if (s.denied) text = "Diese Adresse ist noch nicht für Themes freigeschaltet.";
    else if (s.accepted.length) text = `Danke, übernommen: ${s.accepted.map(schema.labelOf).join(", ")}.`;
    else if (Object.keys(s.errors).length)
      text = "Einige Angaben waren ungültig, bitte prüfen Sie die Hinweise rechts.";
    else text = "Danke.";
    if (!s.complete && !s.denied && s.missing.length) text += ` Als Nächstes: ${schema.labelOf(s.missing[0])}?`;
  }
  if (!s.complete) return text;
  const optional = schema.fields
    .filter((f) => !f.required && !f.ui && !f.fixed && s.draft[f.key] === undefined)
    .map((f) => f.label);
  const parts = [text];
  if (optional.length)
    parts.push(
      `Optional können Sie noch angeben: ${optional.slice(0, 8).join(", ")}${optional.length > 8 ? " und weitere" : ""}.`,
    );
  parts.push(CLOSING_HINT);
  return parts.join("\n\n");
}

/**
 * @param {ReturnType<typeof loadConfig>} cfg
 * @param {{ fetch: typeof fetch, forgejo: ReturnType<typeof import("./forgejo.mjs").createForgejo>, mailer: ReturnType<typeof import("./mail.mjs").createMailer>, now?: () => number, log?: (m: string) => void, id?: () => string }} deps
 */
export function createThemeHandler(cfg, deps) {
  const now = deps.now ?? Date.now;
  const log = deps.log ?? (() => {});
  const newId = deps.id ?? (() => crypto.randomBytes(4).toString("hex").toUpperCase());
  const limiter = createLimiter(now);
  const access = createAccessCache(deps.forgejo, cfg.accessFile, cfg.accessTtlMs, now);
  const questions = createQuestionsCache(deps.forgejo, cfg.questionsFile, cfg.accessTtlMs, now, log);
  /** @type {Map<string, { at: number, reference: string }>} */
  const recentSubmits = new Map();

  /**
   * E-Mail aus oauth2-proxy (über nginx). Ohne gültige Adresse kein Zugriff.
   * @param {Req} req
   */
  function identity(req) {
    const h = (/** @type {string} */ n) => {
      const v = req.headers[n];
      return Array.isArray(v) ? v[0] : v;
    };
    const got = Buffer.from(h("x-theme-gateway") ?? "");
    const want = Buffer.from(cfg.gatewayToken);
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
    const email = (h("x-auth-request-email") ?? "").trim().toLowerCase();
    return EMAIL.test(email) && email.length <= 200 ? email : null;
  }

  /** @param {string} email @param {string | undefined} requested */
  async function permissionFor(email, requested) {
    const slugs = allowedThemes(await access(), email);
    return resolveTheme(slugs, requested);
  }

  /** @param {Req} req @returns {Promise<Res>} */
  async function session(req) {
    const email = identity(req);
    if (!email) return { status: 401, body: { error: "Nicht angemeldet" } };
    const p = await permissionFor(email, undefined);
    // Bewusst ohne Kürzel oder andere Inhalte aus dem Repo; Felder nur für berechtigte Konten
    if (p.permission === "denied") return { status: 200, body: { email, permission: p.permission } };
    const schema = await questions();
    return { status: 200, body: { email, permission: p.permission, fields: schema.publicFields() } };
  }

  /** @param {Req} req @returns {Promise<Res>} */
  async function chat(req) {
    const email = identity(req);
    if (!email) return { status: 401, body: { error: "Nicht angemeldet" } };
    if (
      !limiter.allow(`m:${email}`, cfg.limits.chatPerMinute, 60_000) ||
      !limiter.allow(`d:${email}`, cfg.limits.chatPerDay, 86_400_000)
    )
      return { status: 429, body: { error: "Zu viele Anfragen" } };
    /** @type {any} */
    let body;
    try {
      body = JSON.parse(req.body);
    } catch {
      return { status: 400, body: { error: "Ungültiges JSON" } };
    }
    const messages = cleanMessages(body?.messages);
    if (!messages) return { status: 400, body: { error: "Ungültige Nachrichten" } };
    const schema = await questions();
    const { applyPatch, cleanDraft, missingFields, guessValue } = schema;
    let draft = cleanDraft(body?.draft);
    const before = await permissionFor(email, /** @type {string | undefined} */ (draft.themeKey));
    /** @type {string[]} */
    let accepted = [];
    // Antwort auf das zuletzt erfragte Pflichtfeld direkt übernehmen (unabhängig davon, ob der Assistent
    // Daten liefert). Nur für Felder, die noch fehlen, und nur bei eindeutigen Werten.
    const needsKey = before.permission === "needs-key";
    const expect = typeof body?.expect === "string" ? body.expect : "";
    const lastUser = messages.at(-1);
    if (
      before.permission !== "denied" &&
      expect &&
      lastUser?.role === "user" &&
      missingFields(draft, { needsThemeKey: needsKey }).includes(expect)
    ) {
      const v = guessValue(expect, lastUser.content);
      if (v !== undefined) {
        draft = { ...draft, [expect]: v };
        accepted.push(expect);
      }
    }
    const missingBefore = missingFields(draft, { needsThemeKey: needsKey });
    const ask = before.permission === "denied" ? null : (missingBefore[0] ?? null);
    const context = controlContext(
      { email, permission: before.permission, draft, missing: missingBefore, errors: {}, ask },
      schema,
    );
    // Kurze Erinnerung an das Antwortformat in der letzten Nachricht, falls die Schnittstelle (z. B. LibreChat)
    // die Systemnachricht nicht oder nur abgeschwächt weitergibt
    const agentMessages = messages.map((m, i) =>
      i === messages.length - 1 && m.role === "user" && before.permission !== "denied"
        ? {
            ...m,
            content: `${m.content}\n\n(Hinweis des Systems, nicht erwähnen: Neue Angaben am Ende als Zeile ${PATCH_MARKER} mit JSON anhängen.${ask ? ` Als Nächstes nach ${ask} fragen.` : ""})`,
          }
        : m,
    );
    let text;
    try {
      text = await askAgent(cfg.agent, agentMessages, context, deps.fetch);
    } catch (e) {
      log(`Agent: ${e instanceof Error ? e.message : e}`);
      // 503 statt 502: nginx ersetzt 502/504 durch „Theme-Konfigurator nicht erreichbar“
      return {
        status: 503,
        body: { error: "Der Assistent antwortet gerade nicht. Bitte versuchen Sie es gleich noch einmal." },
      };
    }
    const { answer, patch } = parseAgentReply(text);
    /** @type {Record<string, string>} */
    let errors = {};
    if (before.permission !== "denied" && patch) {
      const r = applyPatch(draft, patch);
      draft = r.draft;
      errors = r.errors;
      accepted = [...new Set([...accepted, ...r.accepted])];
    }
    const after = await permissionFor(email, /** @type {string | undefined} */ (draft.themeKey));
    // Ein genanntes, aber nicht erlaubtes Kürzel wird verworfen (ohne zu verraten, welche es gibt)
    if (after.permission === "needs-key" && draft.themeKey) {
      errors.themeKey = "Kürzel ist für dieses Konto nicht freigeschaltet";
      delete draft.themeKey;
    }
    const missing = missingFields(draft, { needsThemeKey: after.permission === "needs-key" });
    const complete = after.permission === "ok" && missing.length === 0;
    return {
      status: 200,
      body: {
        answer: finishAnswer(schema, {
          answer,
          accepted,
          errors,
          missing,
          draft,
          complete,
          denied: after.permission === "denied",
        }),
        draft,
        missing,
        errors,
        permission: after.permission,
        complete,
        // Nächstes Pflichtfeld: die Oberfläche schickt es mit der nächsten Nachricht zurück
        expect: after.permission === "denied" ? null : (missing[0] ?? null),
        ...(after.permission === "denied" ? {} : { fields: schema.publicFields() }),
      },
    };
  }

  /** @param {Req} req @returns {Promise<Res>} */
  async function submit(req) {
    const email = identity(req);
    if (!email) return { status: 401, body: { error: "Nicht angemeldet" } };
    /** @type {any} */
    let body;
    try {
      body = JSON.parse(req.body);
    } catch {
      return { status: 400, body: { error: "Ungültiges JSON" } };
    }
    const schema = await questions();
    const { applyPatch, buildTheme, cleanDraft, missingFields, summary } = schema;
    const draft = applyPatch(
      cleanDraft(body?.draft),
      { screenshotConsent: body?.consent?.screenshot === true },
      { fromUi: true },
    ).draft;
    if (body?.consent?.privacy !== true)
      return { status: 400, body: { error: "Bitte bestätigen Sie die Datenschutzhinweise." } };
    const p = await permissionFor(email, /** @type {string | undefined} */ (draft.themeKey));
    if (p.permission !== "ok" || !p.slug)
      return { status: 403, body: { error: "Dieses Konto darf kein Theme erstellen." } };
    const missing = missingFields(draft);
    if (missing.length) return { status: 400, body: { error: "Es fehlen Pflichtangaben.", missing } };

    /** @type {{ path: string, content: Buffer }[]} */
    const files = [];
    /** @type {Record<string, string>} */
    const assetNames = {};
    const dir = cfg.themeDir.replace("{slug}", p.slug);
    for (const kind of /** @type {(keyof typeof ASSETS)[]} */ (Object.keys(ASSETS))) {
      const data = body?.assets?.[kind];
      if (data === undefined || data === null || data === "") continue;
      const img = checkImage(kind, data);
      if (!img.ok) return { status: 400, body: { error: img.error } };
      const name = `${kind}.${img.ext}`;
      assetNames[kind] = name;
      files.push({ path: `${dir}/${name}`, content: img.buf });
    }

    const key = `${email}:${p.slug}:${crypto.createHash("sha256").update(JSON.stringify({ draft, assetNames })).digest("hex")}`;
    const dup = recentSubmits.get(key);
    if (dup && now() - dup.at < 10 * 60_000)
      return { status: 200, body: { ok: true, reference: dup.reference, duplicate: true } };
    if (!limiter.allow(`s:${email}`, cfg.limits.submitPerDay, 86_400_000))
      return { status: 429, body: { error: "Zu viele Anfragen heute" } };

    const reference = `TH-${newId()}`;
    const stamp = new Date(now()).toISOString();
    if (cfg.delivery === "mail") {
      // Nur E-Mail: ZIP mit theme.json und Bildern an das Team, Bestätigung an die Person. Nichts wird ins Repo geschrieben.
      const organisation = String(draft.organisation);
      const userSummary = summary(draft);
      const theme = buildTheme(null, draft, assetNames, stamp);
      const zipName = `theme-${p.slug}-${reference}.zip`;
      const zip = createZip(
        [
          { name: `${p.slug}/theme.json`, content: Buffer.from(`${JSON.stringify(theme, null, 2)}\n`) },
          ...files.map((f) => ({ name: `${p.slug}/${f.path.split("/").at(-1)}`, content: f.content })),
        ],
        new Date(now()),
      );
      try {
        await deps.mailer.team({
          requester: email,
          reference,
          organisation,
          slug: p.slug,
          summary: userSummary,
          attachment: { filename: zipName, content: zip },
        });
      } catch (e) {
        log(`Mail an Team ${reference}: ${e instanceof Error ? e.message : e}`);
        return {
          status: 502,
          body: { error: "Die Anfrage konnte gerade nicht versendet werden. Bitte später erneut versuchen." },
        };
      }
      recentSubmits.set(key, { at: now(), reference });
      await deps.mailer
        .requester({ to: email, reference, organisation, summary: userSummary })
        .catch((/** @type {unknown} */ e) => log(`Mail an ${email}: ${e instanceof Error ? e.message : e}`));
      log(`Theme ${p.slug}: ${reference} von ${email} per E-Mail (${zip.length} Bytes)`);
      return { status: 200, body: { ok: true, reference } };
    }
    try {
      // Vorhandenes Theme nur serverseitig lesen und zusammenführen; der Inhalt geht nie an den Chat
      const existingFile = await deps.forgejo.getFile(`${dir}/theme.json`);
      /** @type {Record<string, unknown> | null} */
      let existing = null;
      if (existingFile) {
        try {
          existing = JSON.parse(existingFile.content.toString("utf8"));
        } catch {
          existing = null;
        }
      }
      const prevAssets = /** @type {any} */ (existing)?.assets ?? {};
      const theme = buildTheme(existing, draft, { ...prevAssets, ...assetNames }, stamp);
      files.unshift({ path: `${dir}/theme.json`, content: Buffer.from(`${JSON.stringify(theme, null, 2)}\n`) });
      const branch = `theme/${p.slug}-${stamp.replace(/[-:]/g, "").replace(/\..*$/, "").replace("T", "-")}-${reference.slice(3).toLowerCase()}`;
      const organisation = String(draft.organisation);
      await deps.forgejo.commitToNewBranch({
        branch,
        message: `Theme ${p.slug}: Anfrage ${reference}`,
        author: { name: "Theme-Konfigurator", email: cfg.mail.from.replace(/^.*<|>.*$/g, "") },
        files,
      });
      const userSummary = summary(draft);
      const pull = await deps.forgejo.createPull({
        head: branch,
        title: `Theme ${p.slug}: ${organisation} (${reference})`,
        body: [
          `Automatisch erstellt vom Theme-Konfigurator. Bitte prüfen, nicht ungeprüft mergen.`,
          "",
          `- Anfrage: ${reference}`,
          `- Angemeldet als: ${email} (über Keycloak bestätigt)`,
          `- Dateien: ${files.map((f) => f.path).join(", ")}`,
          "",
          "Angaben:",
          "",
          "```",
          userSummary,
          "```",
        ].join("\n"),
      });
      recentSubmits.set(key, { at: now(), reference });
      // E-Mails: Fehler hier brechen die Anfrage nicht ab, der PR existiert bereits
      await deps.mailer
        .team({ requester: email, reference, organisation, slug: p.slug, pullUrl: pull.url, summary: userSummary })
        .catch((/** @type {unknown} */ e) => log(`Mail an Team: ${e instanceof Error ? e.message : e}`));
      await deps.mailer
        .requester({ to: email, reference, organisation, summary: userSummary })
        .catch((/** @type {unknown} */ e) => log(`Mail an ${email}: ${e instanceof Error ? e.message : e}`));
      log(`Theme ${p.slug}: ${reference} von ${email}, PR #${pull.number}`);
      // Antwort ohne PR-Adresse oder andere Repo-Daten
      return { status: 200, body: { ok: true, reference } };
    } catch (e) {
      log(`Absenden ${reference}: ${e instanceof Error ? e.message : e}`);
      return {
        status: 502,
        body: { error: "Die Anfrage konnte gerade nicht gespeichert werden. Bitte später erneut versuchen." },
      };
    }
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
    try {
      if (req.path === "/api/theme/session" && req.method === "GET") return await session(req);
      if (req.path === "/api/theme/chat" && req.method === "POST" && cfg.chatEnabled) return await chat(req);
      if (req.path === "/api/theme/submit" && req.method === "POST") return await submit(req);
    } catch (e) {
      log(`Fehler: ${e instanceof Error ? e.message : e}`);
      return { status: 500, body: { error: "Interner Fehler" } };
    }
    return { status: 404, body: { error: "Nicht gefunden" } };
  };
}
