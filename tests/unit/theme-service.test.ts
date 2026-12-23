/* eslint-disable no-restricted-syntax -- Farben sind hier Testdaten (Eingaben für ein Kunden-Theme), keine Gestaltung */
import { describe, expect, it, vi } from "vitest";
import {
  allowedThemes,
  applyPatch,
  buildTheme,
  checkImage,
  cleanDraft,
  controlContext,
  createThemeHandler,
  loadConfig,
  missingFields,
  parseAccess,
  parseAgentReply,
  resolveTheme,
  sniffImage,
  validateField,
  createZip,
  createQuestionsCache,
  createSchema,
  parseQuestions,
  FIELDS,
} from "../../theme-service/src/handler.mjs";
import defaultQuestions from "../../theme-service/questions.default.json";
import zlib from "node:zlib";

// Synthetische Testdaten. Die Markierung GEHEIM… steht nur im (simulierten) Repo und darf nie herausgehen.
const TOKEN = "t".repeat(40);
const ENV = {
  LIBRECHAT_URL: "https://librechat.test",
  LIBRECHAT_API_KEY: "sk-test",
  LIBRECHAT_AGENT_ID: "agent_test",
  FORGEJO_URL: "https://forgejo.test",
  FORGEJO_REPO: "h2/themes",
  FORGEJO_TOKEN: "fj-test",
  SMTP_HOST: "smtp.test",
  MAIL_FROM: "Theme-Konfigurator <themes@h2-invent.test>",
  MAIL_TEAM: "team@h2-invent.test",
  THEME_GATEWAY_TOKEN: TOKEN,
  // Bestehende Tests decken Chat und Pull-Request-Zustellung ab; Formular + E-Mail weiter unten
  THEME_CHAT_ENABLED: "true",
  THEME_DELIVERY: "pr",
};
const SECRET = "GEHEIM-REPO-INHALT";

function png(w: number, h: number) {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "latin1");
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}
function jpeg(w: number, h: number) {
  return Buffer.from([
    0xff,
    0xd8,
    0xff,
    0xe0,
    0x00,
    0x04,
    0,
    0,
    0xff,
    0xc0,
    0x00,
    0x0b,
    8,
    h >> 8,
    h & 255,
    w >> 8,
    w & 255,
    3,
    0,
    0,
    0,
  ]);
}

const COMPLETE = {
  organisation: "Musterstadt",
  meetingUrl: "https://meet.musterstadt.example",
  imprint: "https://musterstadt.example/impressum",
  privacy: "https://musterstadt.example/datenschutz",
  "colors.primary": "#c8102e",
  "colors.secondary": "#1d3557",
  firewallConfigured: true,
};

function setup(
  opts: {
    access?: object;
    agentText?: string;
    mailFails?: boolean;
    env?: Record<string, string>;
    files?: Record<string, string>;
    agentStatus?: number;
    teamMailFails?: boolean;
  } = {},
) {
  const access = opts.access ?? {
    themes: {
      [`kunde-${SECRET.toLowerCase()}`]: { emails: ["anna@kunde.example"], domains: [] },
      musterstadt: { emails: [], domains: ["musterstadt.example"] },
      zweite: { emails: ["multi@kunde.example"], domains: [] },
      dritte: { emails: ["multi@kunde.example"], domains: [] },
    },
  };
  const files: Record<string, string> = {
    "zugriff.json": JSON.stringify(access),
    "themes/musterstadt/theme.json": JSON.stringify({
      organisation: "Alt",
      internerHinweis: SECRET,
      assets: { logo: "logo.png" },
    }),
    ...opts.files,
  };
  const forgejo = {
    getFile: vi.fn(async (p: string) => (files[p] ? { content: Buffer.from(files[p]), sha: "abc" } : null)),
    commitToNewBranch: vi.fn(async (_opts: unknown) => {}),
    createPull: vi.fn(async () => ({ number: 7, url: `https://forgejo.test/h2/themes/pulls/7?${SECRET}` })),
  };
  const mails: any[] = [];
  const mailer = {
    team: vi.fn(async (m: any) => {
      if (opts.teamMailFails) throw new Error("SMTP weg");
      mails.push({ kind: "team", ...m });
    }),
    requester: vi.fn(async (m: any) => {
      if (opts.mailFails) throw new Error("SMTP weg");
      mails.push({ kind: "requester", ...m });
    }),
  };
  const agentBodies: string[] = [];
  const logs: string[] = [];
  const agentUrls: string[] = [];
  const fetchFn = vi.fn(async (url: string, init: any) => {
    agentUrls.push(String(url));
    agentBodies.push(String(init.body));
    if (opts.agentStatus)
      return new Response(JSON.stringify({ message: "Invalid model: ag_test" }), { status: opts.agentStatus });
    return new Response(JSON.stringify({ choices: [{ message: { content: opts.agentText ?? "Danke!" } }] }), {
      status: 200,
    });
  }) as unknown as typeof fetch;
  const handle = createThemeHandler(loadConfig({ ...ENV, ...opts.env }), {
    fetch: fetchFn,
    forgejo,
    mailer,
    id: () => "ABCD1234",
    log: (m: string) => logs.push(m),
  });
  const headers = (email?: string, token = TOKEN) => ({
    "content-type": "application/json",
    ...(email ? { "x-auth-request-email": email } : {}),
    "x-theme-gateway": token,
  });
  return { handle, forgejo, mailer, mails, agentBodies, agentUrls, headers, logs };
}

describe("Felder prüfen", () => {
  it("normalisiert Farben, Adressen und Ja/Nein", () => {
    expect(validateField("colors.primary", "C81")).toEqual({ ok: true, value: "#cc8811" });
    expect(validateField("colors.primary", "rot").ok).toBe(false);
    expect(validateField("meetingUrl", "http://unsicher.example").ok).toBe(false);
    expect(validateField("meetingUrl", "https://user:pw@x.example").ok).toBe(false);
    expect(validateField("support.href", "IT@Kunde.example")).toEqual({ ok: true, value: "mailto:it@kunde.example" });
    expect(validateField("firewallConfigured", "ja")).toEqual({ ok: true, value: true });
    expect(validateField("header.text", "x".repeat(61)).ok).toBe(false);
    expect(validateField("organisation", "Muster\u0000stadt\n")).toEqual({ ok: true, value: "Muster stadt" });
  });
  it("die KI darf Einwilligungen nicht setzen, unbekannte Felder werden ignoriert", () => {
    const r = applyPatch({}, { screenshotConsent: true, unbekannt: "x", organisation: "A" });
    expect(r.draft).toEqual({ organisation: "A" });
    expect(applyPatch({}, { screenshotConsent: true }, { fromUi: true }).draft).toEqual({ screenshotConsent: true });
  });
  it("Entwurf vom Client wird neu geprüft, Pflichtfelder und Footer-Paar", () => {
    expect(cleanDraft({ "colors.primary": "kaputt", organisation: "A" })).toEqual({ organisation: "A" });
    expect(missingFields({ ...COMPLETE, "footerLink.text": "Blog" })).toEqual(["footerLink.url"]);
    expect(missingFields({}, { needsThemeKey: true })[0]).toBe("themeKey");
    expect(missingFields(COMPLETE)).toEqual([]);
  });
  it("theme.json: neue Angaben überschreiben, Vorhandenes bleibt, keine Kontaktdaten", () => {
    const t = buildTheme(
      { organisation: "Alt", eigenes: 1, colors: { badges: { internal: "#000000" } } },
      { ...COMPLETE, "contact.phone": "+49 1" },
      { logo: "logo.png" },
      "2026-12-19T00:00:00.000Z",
    );
    expect(t).toMatchObject({
      organisation: "Musterstadt",
      eigenes: 1,
      colors: { primary: "#c8102e", badges: { internal: "#000000" } },
    });
    expect(JSON.stringify(t)).not.toContain("+49");
    expect(JSON.stringify(t)).not.toContain("firewall");
    expect(t).not.toHaveProperty("header");
    expect(t).not.toHaveProperty("phone");
  });
});

describe("Agent-Protokoll", () => {
  it("trennt Antwort und Änderungen", () => {
    expect(parseAgentReply('Super!\n[[theme]]\n```json\n{"organisation":"A"}\n```')).toEqual({
      answer: "Super!",
      patch: { organisation: "A" },
    });
    expect(parseAgentReply("Nur Text")).toEqual({ answer: "Nur Text", patch: null });
    expect(parseAgentReply("Text\n[[theme]]\nkein json")).toEqual({ answer: "Text", patch: null });
  });
  it("Steuerkontext enthält Status, aber keine Repo-Daten", () => {
    const c = controlContext({
      email: "a@b.example",
      permission: "needs-key",
      draft: { organisation: "A" },
      missing: ["themeKey"],
      errors: {},
    });
    expect(c).toContain("a@b.example");
    expect(c).toContain("Kürzel");
    expect(c).toContain("[[theme]]");
  });
});

describe("Berechtigungen", () => {
  const access = parseAccess({ themes: { a: { emails: ["X@Y.example"] }, b: { domains: ["firma.example"] } } });
  it("per E-Mail oder Domain", () => {
    expect(allowedThemes(access, "x@y.example")).toEqual(["a"]);
    expect(allowedThemes(access, "jemand@firma.example")).toEqual(["b"]);
    expect(allowedThemes(access, "jemand@sub.firma.example")).toEqual([]);
  });
  it("ein Theme direkt, mehrere nur mit gültigem Kürzel", () => {
    expect(resolveTheme([], undefined)).toEqual({ permission: "denied" });
    expect(resolveTheme(["a"], undefined)).toEqual({ permission: "ok", slug: "a" });
    expect(resolveTheme(["a", "b"], "c")).toEqual({ permission: "needs-key" });
    expect(resolveTheme(["a", "b"], "b")).toEqual({ permission: "ok", slug: "b" });
  });
  it("lehnt kaputte Zugriffsdateien ab", () => {
    expect(() => parseAccess({})).toThrow();
    expect(() => parseAccess({ themes: { "../x": {} } })).toThrow();
  });
});

describe("Bilder", () => {
  it("erkennt PNG und JPEG, prüft Größe", () => {
    expect(sniffImage(png(200, 100))).toEqual({ type: "png", width: 200, height: 100 });
    expect(sniffImage(jpeg(64, 48))).toEqual({ type: "jpeg", width: 64, height: 48 });
    expect(checkImage("logo", png(200, 100).toString("base64"))).toMatchObject({ ok: true, ext: "png" });
    expect(checkImage("logo", png(10, 10).toString("base64")).ok).toBe(false);
    expect(checkImage("logo", Buffer.from("<svg/>").toString("base64")).ok).toBe(false);
    expect(checkImage("logo", Buffer.alloc(2 * 1024 * 1024 + 1).toString("base64")).ok).toBe(false);
  });
});

describe("Konfiguration", () => {
  it("verlangt alle Pflichtwerte und ein langes Gateway-Token", () => {
    expect(() => loadConfig({})).toThrow(/FORGEJO_URL/);
    // LibreChat nur Pflicht, wenn der Chat eingeschaltet ist
    expect(() => loadConfig({ ...ENV, LIBRECHAT_URL: "" })).toThrow(/LIBRECHAT_URL/);
    expect(() => loadConfig({ ...ENV, LIBRECHAT_URL: "", THEME_CHAT_ENABLED: "" })).not.toThrow();
    expect(() => loadConfig({ ...ENV, THEME_DELIVERY: "fax" })).toThrow(/THEME_DELIVERY/);
    expect(() => loadConfig({ ...ENV, THEME_GATEWAY_TOKEN: "kurz" })).toThrow(/32 Zeichen/);
    expect(() => loadConfig({ ...ENV, THEME_DIR: "themes" })).toThrow(/slug/);
  });

  it("KI-Schnittstelle: LibreChat als Standard, LLM_API_PATH und LLM_MODEL für andere Anbieter", () => {
    const std = loadConfig(ENV).agent;
    expect(std.path).toBe("/api/agents/v1/chat/completions");
    expect(std.model).toBe("agent_test");
    expect(loadConfig({ ...ENV, LLM_API_PATH: "" }).agent.path).toBe("/api/agents/v1/chat/completions");
    const mistral = loadConfig({
      ...ENV,
      LIBRECHAT_AGENT_ID: "",
      LLM_API_PATH: "/v1/chat/completions",
      LLM_MODEL: "mistral-small-latest",
    }).agent;
    expect(mistral.path).toBe("/v1/chat/completions");
    expect(mistral.model).toBe("mistral-small-latest");
    expect(() => loadConfig({ ...ENV, LIBRECHAT_AGENT_ID: "" })).toThrow(/LLM_MODEL/);
    for (const bad of ["v1/chat", "//evil.test/v1", "/v1/../x", "/v1?x=1", "https://evil.test/v1"])
      expect(() => loadConfig({ ...ENV, LLM_API_PATH: bad })).toThrow(/LLM_API_PATH/);
  });
});

describe("Theme-Service", () => {
  it("ohne E-Mail aus oauth2-proxy oder ohne Gateway-Token kein Zugriff", async () => {
    const { handle, headers } = setup();
    expect((await handle({ method: "GET", path: "/api/theme/session", headers: headers(), body: "" })).status).toBe(
      401,
    );
    const spoof = await handle({
      method: "GET",
      path: "/api/theme/session",
      headers: headers("anna@kunde.example", "x".repeat(40)),
      body: "",
    });
    expect(spoof.status).toBe(401);
  });

  it("Sitzung liefert nur den Status, kein Kürzel aus dem Repo", async () => {
    const { handle, headers } = setup();
    const r = await handle({
      method: "GET",
      path: "/api/theme/session",
      headers: headers("anna@kunde.example"),
      body: "",
    });
    expect(r.status).toBe(200);
    expect(r.body.email).toBe("anna@kunde.example");
    expect(r.body.permission).toBe("ok");
    // Felder ohne Fragen, Hinweise oder Ziele in der theme.json
    expect(r.body.fields.find((f: any) => f.key === "organisation")).toEqual({
      key: "organisation",
      label: "Name der Organisation",
      type: "text",
      required: true,
      max: 100,
      section: "Meetling",
    });
    expect(JSON.stringify(r.body)).not.toMatch(/target|question|notes|screenshotConsent/);
    const denied = await handle({
      method: "GET",
      path: "/api/theme/session",
      headers: headers("fremd@andere.example"),
      body: "",
    });
    expect(denied.body.permission).toBe("denied");
  });

  it("Chat übernimmt Angaben; weder Agent noch Browser sehen Repo-Inhalte", async () => {
    const { handle, headers, agentBodies, agentUrls } = setup({
      agentText: 'Danke.\n[[theme]]\n{"organisation":"Musterstadt","colors.primary":"rot"}',
    });
    const r = await handle({
      method: "POST",
      path: "/api/theme/chat",
      headers: headers("anna@kunde.example"),
      body: JSON.stringify({
        messages: [
          { role: "assistant", content: "Hallo" },
          { role: "user", content: "Wir sind Musterstadt, Farbe rot" },
        ],
        draft: {},
      }),
    });
    expect(r.status).toBe(200);
    expect(r.body.draft).toEqual({ organisation: "Musterstadt" });
    expect(r.body.errors["colors.primary"]).toMatch(/Hex/);
    expect(r.body.permission).toBe("ok");
    const sent = JSON.parse(agentBodies[0]!);
    expect(sent.model).toBe("agent_test");
    expect(agentUrls[0]).toBe("https://librechat.test/api/agents/v1/chat/completions");
    expect(sent.messages[0].role).toBe("system");
    expect(sent.messages.at(-1).role).toBe("user");
    expect(sent.messages.at(-1).content).toMatch(/^Wir sind Musterstadt, Farbe rot\n\n\(Hinweis des Systems/);
    for (const text of [agentBodies.join(""), JSON.stringify(r.body)]) expect(text.toUpperCase()).not.toContain(SECRET);
  });

  it("ohne Berechtigung werden keine Angaben übernommen", async () => {
    const { handle, headers, agentBodies } = setup({ agentText: 'Leider nicht.\n[[theme]]\n{"organisation":"X"}' });
    const r = await handle({
      method: "POST",
      path: "/api/theme/chat",
      headers: headers("fremd@andere.example"),
      body: JSON.stringify({ messages: [{ role: "user", content: "Hallo" }] }),
    });
    expect(r.body).toMatchObject({ draft: {}, permission: "denied", complete: false });
    expect(agentBodies[0]).toContain("KEIN Theme");
  });

  it("mehrere Themes: falsches Kürzel wird verworfen, ohne die erlaubten zu nennen", async () => {
    const { handle, headers } = setup({ agentText: '[[theme]]\n{"themeKey":"musterstadt"}' });
    const r = await handle({
      method: "POST",
      path: "/api/theme/chat",
      headers: headers("multi@kunde.example"),
      body: JSON.stringify({ messages: [{ role: "user", content: "musterstadt" }] }),
    });
    expect(r.body.permission).toBe("needs-key");
    expect(r.body.draft.themeKey).toBeUndefined();
    expect(JSON.stringify(r.body)).not.toMatch(/zweite|dritte/);
  });

  it("Absenden: neuer Branch, PR, Mails; Antwort und Mail an die Person ohne Repo-Daten", async () => {
    const { handle, headers, forgejo, mails } = setup();
    const r = await handle({
      method: "POST",
      path: "/api/theme/submit",
      headers: headers("it@musterstadt.example"),
      body: JSON.stringify({
        draft: COMPLETE,
        consent: { privacy: true, screenshot: true },
        assets: { logo: png(300, 100).toString("base64") },
      }),
    });
    expect(r).toEqual({ status: 200, body: { ok: true, reference: "TH-ABCD1234" } });
    const commit = forgejo.commitToNewBranch.mock.calls[0]![0] as any;
    expect(commit.branch).toMatch(/^theme\/musterstadt-\d{8}-\d{6}-abcd1234$/);
    expect(commit.files.map((f: any) => f.path)).toEqual([
      "themes/musterstadt/theme.json",
      "themes/musterstadt/logo.png",
    ]);
    const theme = JSON.parse(commit.files[0].content.toString());
    expect(theme).toMatchObject({ organisation: "Musterstadt", internerHinweis: SECRET, assets: { logo: "logo.png" } });
    expect(forgejo.createPull).toHaveBeenCalledOnce();
    const requester = mails.find((m) => m.kind === "requester");
    const team = mails.find((m) => m.kind === "team");
    expect(requester.to).toBe("it@musterstadt.example");
    expect(JSON.stringify(requester).toUpperCase()).not.toContain(SECRET);
    expect(team.pullUrl).toContain("/pulls/7");
    expect(JSON.stringify(r.body).toUpperCase()).not.toContain(SECRET);
  });

  it("Absenden verlangt Einwilligung, Berechtigung und Pflichtangaben; doppelt wird nicht doppelt angelegt", async () => {
    const { handle, headers, forgejo } = setup();
    const send = (email: string, body: object) =>
      handle({ method: "POST", path: "/api/theme/submit", headers: headers(email), body: JSON.stringify(body) });
    expect((await send("it@musterstadt.example", { draft: COMPLETE, consent: {} })).status).toBe(400);
    expect((await send("fremd@andere.example", { draft: COMPLETE, consent: { privacy: true } })).status).toBe(403);
    const miss = await send("it@musterstadt.example", { draft: { organisation: "X" }, consent: { privacy: true } });
    expect(miss.status).toBe(400);
    expect(miss.body.missing).toContain("meetingUrl");
    const bad = await send("it@musterstadt.example", {
      draft: COMPLETE,
      consent: { privacy: true },
      assets: { logo: "PHN2Zy8+" },
    });
    expect(bad.status).toBe(400);
    const a = await send("it@musterstadt.example", { draft: COMPLETE, consent: { privacy: true } });
    const b = await send("it@musterstadt.example", { draft: COMPLETE, consent: { privacy: true } });
    expect(b.body).toEqual({ ok: true, reference: a.body.reference, duplicate: true });
    expect(forgejo.createPull).toHaveBeenCalledOnce();
  });

  it("Mailfehler bricht das Absenden nicht ab", async () => {
    const { handle, headers } = setup({ mailFails: true });
    const r = await handle({
      method: "POST",
      path: "/api/theme/submit",
      headers: headers("it@musterstadt.example"),
      body: JSON.stringify({ draft: COMPLETE, consent: { privacy: true } }),
    });
    expect(r.body.ok).toBe(true);
  });

  it("fremde Herkunft und falscher Inhaltstyp werden abgelehnt", async () => {
    const { handle, headers } = setup();
    const h = { ...headers("anna@kunde.example"), origin: "https://boese.example" };
    expect((await handle({ method: "POST", path: "/api/theme/chat", headers: h, body: "{}" })).status).toBe(403);
    const t = { ...headers("anna@kunde.example"), "content-type": "text/plain" };
    expect((await handle({ method: "POST", path: "/api/theme/chat", headers: t, body: "{}" })).status).toBe(415);
  });
});

// Synthetischer Fragenkatalog für Tests
const CUSTOM = {
  version: 1,
  notes: ["Sprich die Person mit Sie an."],
  fields: [
    { key: "organisation", label: "Organisation", type: "text", required: true, target: "organisation" },
    { key: "meetingUrl", label: "Meeting-Adresse", type: "url", required: true, target: "meetingUrl" },
    { key: "imprint", label: "Impressum", type: "url", required: true, target: "footer.imprint" },
    { key: "privacy", label: "Datenschutz", type: "url", required: true, target: "footer.privacy" },
    { key: "colors.primary", label: "Primärfarbe", type: "color", required: true, target: "colors.primary" },
    { key: "colors.secondary", label: "Sekundärfarbe", type: "color", required: true, target: "colors.secondary" },
    { key: "firewallConfigured", label: "Firewall eingerichtet", type: "bool", required: true },
    {
      key: "welcome.text",
      label: "Begrüßungstext",
      type: "text",
      max: 80,
      target: "welcome.text",
      question: "Welcher Begrüßungstext soll im Warteraum stehen?",
    },
    { key: "help.text", label: "Hilfe-Text", type: "text", target: "help.text", group: "help" },
    { key: "help.url", label: "Hilfe-Link", type: "url", target: "help.url", group: "help" },
  ],
};

describe("Fragenkatalog (questions.json)", () => {
  it("Standardkatalog ist gültig und entspricht den eingebauten Feldern", () => {
    const q = parseQuestions(defaultQuestions);
    expect(FIELDS.filter((f) => !f.fixed).map((f) => f.key)).toEqual(q.fields.map((f) => f.key));
    expect(FIELDS.map((f) => f.key)).toContain("themeKey");
    expect(FIELDS.at(-1)?.key).toBe("screenshotConsent");
  });

  it("lehnt gefährliche oder widersprüchliche Kataloge ab", () => {
    const base = (f: object) => ({ version: 1, fields: [{ key: "a", label: "A", type: "text", ...f }] });
    for (const bad of [
      null,
      { version: 2, fields: [] },
      { version: 1, fields: [] },
      base({ key: "themeKey" }),
      base({ key: "screenshotConsent" }),
      base({ key: "a b" }),
      base({ type: "html" }),
      base({ type: "url", max: 10 }),
      base({ max: 100000 }),
      base({ target: "assets" }),
      base({ target: "updatedAt.x" }),
      base({ target: "x.__proto__" }),
      base({ target: "../x" }),
      base({ group: "g" }),
      base({ label: "" }),
      base({ question: "x".repeat(301) }),
      base({ required: "ja" }),
      {
        version: 1,
        fields: [
          { key: "a", label: "A", type: "text", target: "x" },
          { key: "b", label: "B", type: "text", target: "x.y" },
        ],
      },
      { version: 1, fields: Array.from({ length: 61 }, (_, i) => ({ key: `f${i}`, label: "F", type: "text" })) },
      { version: 1, notes: ["x".repeat(301)], fields: [{ key: "a", label: "A", type: "text" }] },
    ])
      expect(() => parseQuestions(bad)).toThrow(/questions\.json/);
  });

  it("übernimmt nur bekannte Eigenschaften", () => {
    const q = parseQuestions({
      version: 1,
      geheim: SECRET,
      fields: [{ key: "a", label: "A\u0000B", type: "text", intern: SECRET }],
    });
    expect(JSON.stringify(q)).not.toContain(SECRET);
    expect(q.fields[0]).toEqual({ key: "a", label: "A B", type: "text" });
  });

  it("eigene Felder, Ziele und Gruppen bestimmen Prüfung und theme.json", () => {
    const s = createSchema(parseQuestions(CUSTOM));
    const { draft, errors } = s.applyPatch({}, { "welcome.text": "x".repeat(81), "help.text": "Hilfe" });
    expect(errors["welcome.text"]).toMatch(/80/);
    expect(s.missingFields(draft)).toContain("help.url");
    const d = s.cleanDraft({
      ...COMPLETE,
      "welcome.text": "Willkommen",
      "header.text": "nicht im Katalog",
    });
    expect(d["header.text"]).toBeUndefined();
    const theme = s.buildTheme(null, d, {}, "2026-12-19T00:00:00.000Z");
    expect(theme.welcome).toEqual({ text: "Willkommen" });
    expect(theme.footer).toEqual({ imprint: COMPLETE.imprint, privacy: COMPLETE.privacy });
    expect(theme).not.toHaveProperty("firewallConfigured");
    expect(theme).not.toHaveProperty("header");
    const ctx = controlContext({ email: "a@b.example", permission: "ok", draft: {}, missing: [], errors: {} }, s);
    expect(ctx).toContain("Welcher Begrüßungstext soll im Warteraum stehen?");
    expect(ctx).toContain("Sprich die Person mit Sie an.");
    expect(ctx).toContain("help.text, help.url nur gemeinsam");
  });

  it("Zwischenspeicher: Standard ohne Datei, letzter gültiger Katalog bei Fehlern, Log ohne Inhalt", async () => {
    let file: string | null = null;
    let t = 0;
    const logs: string[] = [];
    const forgejo = { getFile: vi.fn(async () => (file === null ? null : { content: Buffer.from(file) })) };
    const q = createQuestionsCache(
      forgejo,
      "questions.json",
      1000,
      () => t,
      (m) => logs.push(m),
    );
    expect((await q()).fields.map((f) => f.key)).toContain("header.text");
    file = JSON.stringify(CUSTOM);
    t += 1001;
    expect((await q()).fields.map((f) => f.key)).toContain("welcome.text");
    file = `{ "version": 1, "fields": [ ${SECRET}`;
    t += 1001;
    expect((await q()).fields.map((f) => f.key)).toContain("welcome.text");
    file = JSON.stringify({ version: 1, fields: [{ key: "themeKey", label: SECRET, type: "text" }] });
    t += 1001;
    expect((await q()).fields.map((f) => f.key)).toContain("welcome.text");
    expect(logs).toHaveLength(2);
    expect(logs.join("").toUpperCase()).not.toContain(SECRET);
    await q();
    expect(forgejo.getFile).toHaveBeenCalledTimes(4);
  });

  it("Dienst nutzt den Katalog aus dem Repo; nicht berechtigte Konten bekommen keine Felder", async () => {
    const { handle, headers, agentBodies, forgejo } = setup({ files: { "questions.json": JSON.stringify(CUSTOM) } });
    const s = await handle({
      method: "GET",
      path: "/api/theme/session",
      headers: headers("anna@kunde.example"),
      body: "",
    });
    expect(s.body.fields.map((f: any) => f.key)).toContain("welcome.text");
    expect(JSON.stringify(s.body)).not.toContain("Warteraum");
    const denied = await handle({
      method: "GET",
      path: "/api/theme/session",
      headers: headers("fremd@andere.example"),
      body: "",
    });
    expect(denied.body.fields).toBeUndefined();
    await handle({
      method: "POST",
      path: "/api/theme/chat",
      headers: headers("anna@kunde.example"),
      body: JSON.stringify({ messages: [{ role: "user", content: "Hallo" }] }),
    });
    expect(JSON.parse(agentBodies[0]!).messages[0].content).toContain("Warteraum");
    const r = await handle({
      method: "POST",
      path: "/api/theme/submit",
      headers: headers("it@musterstadt.example"),
      body: JSON.stringify({ draft: { ...COMPLETE, "welcome.text": "Hallo" }, consent: { privacy: true } }),
    });
    expect(r.body.ok).toBe(true);
    const commit = forgejo.commitToNewBranch.mock.calls[0]![0] as any;
    expect(JSON.parse(commit.files[0].content.toString()).welcome).toEqual({ text: "Hallo" });
  });
});

describe("Theme-Service mit anderer KI-Schnittstelle", () => {
  it("ruft bei LLM_API_PATH und LLM_MODEL den angegebenen Endpunkt mit dem Modell auf", async () => {
    const { handle, headers, agentUrls, agentBodies } = setup({
      env: {
        LIBRECHAT_URL: "https://api.mistral.test/",
        LLM_API_PATH: "/v1/chat/completions",
        LLM_MODEL: "mistral-small-latest",
      },
    });
    const r = await handle({
      method: "POST",
      path: "/api/theme/chat",
      headers: headers("anna@kunde.example"),
      body: JSON.stringify({ messages: [{ role: "user", content: "Hallo" }] }),
    });
    expect(r.status).toBe(200);
    expect(agentUrls[0]).toBe("https://api.mistral.test/v1/chat/completions");
    expect(JSON.parse(agentBodies[0]!).model).toBe("mistral-small-latest");
  });
});

describe("Gesprächsführung", () => {
  const chat = (setupResult: ReturnType<typeof setup>, body: object, email = "anna@kunde.example") =>
    setupResult.handle({
      method: "POST",
      path: "/api/theme/chat",
      headers: setupResult.headers(email),
      body: JSON.stringify(body),
    });

  it("nur Daten vom Assistenten: Antwort ist trotzdem nie leer und Angaben werden übernommen", async () => {
    const s = setup({ agentText: '[[theme]]\n{"firewallConfigured": true}' });
    const r = await chat(s, { messages: [{ role: "user", content: "Die Firewall ist eingerichtet" }] });
    expect(r.body.draft.firewallConfigured).toBe(true);
    expect(r.body.answer).toMatch(/übernommen: Firewall/);
  });

  it("erfragtes Pflichtfeld wird auch ohne Daten vom Assistenten übernommen, Ablehnungen nicht", async () => {
    const s = setup({ agentText: "Danke!" });
    const a = await chat(s, {
      messages: [{ role: "user", content: "Die Firewall ist eingerichtet." }],
      expect: "firewallConfigured",
    });
    expect(a.body.draft.firewallConfigured).toBe(true);
    const b = await chat(s, {
      messages: [{ role: "user", content: "Die URL ist https://meet.kunde.example" }],
      expect: "meetingUrl",
    });
    expect(b.body.draft.meetingUrl).toBe("https://meet.kunde.example/");
    const c = await chat(s, { messages: [{ role: "user", content: "nein das passt so" }], expect: "organisation" });
    expect(c.body.draft.organisation).toBeUndefined();
    const d = await chat(s, { messages: [{ role: "user", content: "Was meinen Sie?" }], expect: "organisation" });
    expect(d.body.draft.organisation).toBeUndefined();
    // Nur fehlende Felder: vorhandener Wert wird nicht überschrieben
    const e = await chat(s, {
      messages: [{ role: "user", content: "Neuer Name" }],
      draft: { organisation: "Alt GmbH" },
      expect: "organisation",
    });
    expect(e.body.draft.organisation).toBe("Alt GmbH");
    expect(e.body.expect).toBe("meetingUrl");
  });

  it("vollständig: am Ende offene optionale Angaben und Hinweis zum Absenden", async () => {
    const s = setup({ agentText: "Danke!" });
    const r = await chat(s, { messages: [{ role: "user", content: "fertig" }], draft: COMPLETE });
    expect(r.body.complete).toBe(true);
    expect(r.body.expect).toBeNull();
    expect(r.body.answer).toMatch(/Optional können Sie noch angeben: .*Header-Text/);
    expect(r.body.answer).toMatch(/„Theme absenden“/);
  });

  it("Fehler der KI-Schnittstelle: 503 mit eigener Meldung, Grund im Log", async () => {
    const s = setup({ agentStatus: 400 });
    const r = await chat(s, { messages: [{ role: "user", content: "Hallo" }] });
    expect(r.status).toBe(503);
    expect(r.body.error).toMatch(/Assistent/);
    expect(s.logs.join("\n")).toMatch(/400: Invalid model/);
  });
});

/** Liest ein ZIP (nur Deflate, wie createZip) für Tests */
function readZip(buf: Buffer) {
  const files: Record<string, Buffer> = {};
  let i = 0;
  while (buf.readUInt32LE(i) === 0x04034b50) {
    const size = buf.readUInt32LE(i + 18);
    const crc = buf.readUInt32LE(i + 14);
    const nameLen = buf.readUInt16LE(i + 26);
    const name = buf.subarray(i + 30, i + 30 + nameLen).toString();
    const data = zlib.inflateRawSync(buf.subarray(i + 30 + nameLen, i + 30 + nameLen + size));
    expect(zlib.crc32(data)).toBe(crc);
    files[name] = data;
    i += 30 + nameLen + size;
  }
  expect(buf.readUInt32LE(buf.length - 22)).toBe(0x06054b50);
  expect(buf.readUInt16LE(buf.length - 12)).toBe(Object.keys(files).length);
  return files;
}

describe("Formular mit Zustellung per E-Mail (Standard)", () => {
  const MAIL_ENV = { THEME_DELIVERY: "", THEME_CHAT_ENABLED: "" };
  const submit = (s: ReturnType<typeof setup>, body: object, email = "it@musterstadt.example") =>
    s.handle({ method: "POST", path: "/api/theme/submit", headers: s.headers(email), body: JSON.stringify(body) });

  it("Standard: E-Mail-Zustellung, Chat aus", async () => {
    const cfg = loadConfig({ ...ENV, ...MAIL_ENV });
    expect(cfg.delivery).toBe("mail");
    expect(cfg.chatEnabled).toBe(false);
    const s = setup({ env: MAIL_ENV });
    const r = await s.handle({
      method: "POST",
      path: "/api/theme/chat",
      headers: s.headers("anna@kunde.example"),
      body: "{}",
    });
    expect(r.status).toBe(404);
  });

  it("Absenden: ZIP mit theme.json und Bildern an das Team, Bestätigung an die Person, nichts ins Repo", async () => {
    const s = setup({ env: MAIL_ENV });
    const r = await submit(s, {
      draft: { ...COMPLETE, "contact.name": "Erika Muster" },
      consent: { privacy: true, screenshot: true },
      assets: { logo: png(400, 100).toString("base64") },
    });
    expect(r.status).toBe(200);
    expect(r.body.reference).toMatch(/^TH-/);
    expect(s.forgejo.commitToNewBranch).not.toHaveBeenCalled();
    expect(s.forgejo.createPull).not.toHaveBeenCalled();
    const team = s.mails.find((m) => m.kind === "team");
    expect(team.pullUrl).toBeUndefined();
    expect(team.attachment.filename).toBe(`theme-musterstadt-${r.body.reference}.zip`);
    const zip = readZip(team.attachment.content);
    expect(Object.keys(zip).sort()).toEqual(["musterstadt/logo.png", "musterstadt/theme.json"]);
    const theme = JSON.parse(zip["musterstadt/theme.json"]!.toString());
    expect(theme.organisation).toBe("Musterstadt");
    expect(theme.assets).toEqual({ logo: "logo.png" });
    // Kontaktdaten und Einwilligungen nicht im Theme, aber in der Zusammenfassung
    expect(theme).not.toHaveProperty("contact");
    expect(team.summary).toContain("Erika Muster");
    expect(zip["musterstadt/logo.png"]!.equals(png(400, 100))).toBe(true);
    // Vorhandenes Theme aus dem Repo wird nicht gelesen oder mitgeschickt
    expect(JSON.stringify(theme)).not.toContain(SECRET);
    const requester = s.mails.find((m) => m.kind === "requester");
    expect(requester.to).toBe("it@musterstadt.example");
    expect(requester.attachment).toBeUndefined();
  });

  it("Team-Mail scheitert: Fehler an die Person, keine Bestätigung", async () => {
    const s = setup({ env: MAIL_ENV, teamMailFails: true });
    const r = await submit(s, { draft: COMPLETE, consent: { privacy: true } });
    expect(r.status).toBe(502);
    expect(s.mails.some((m) => m.kind === "requester")).toBe(false);
    expect(s.logs.join("\n")).toMatch(/Mail an Team/);
  });

  it("Session liefert Felder mit Typ und Abschnitt für das Formular", async () => {
    const s = setup({ env: MAIL_ENV });
    const r = await s.handle({
      method: "GET",
      path: "/api/theme/session",
      headers: s.headers("it@musterstadt.example"),
      body: "",
    });
    const color = r.body.fields.find((f: any) => f.key === "colors.primary");
    expect(color).toMatchObject({ type: "color", required: true, section: "Farben" });
    expect(JSON.stringify(r.body)).not.toMatch(/target|question/);
  });
});

describe("createZip", () => {
  it("erzeugt gültige Archive und lehnt gefährliche Namen ab", () => {
    const zip = createZip([
      { name: "a/theme.json", content: Buffer.from('{"x":1}') },
      { name: "a/leer.txt", content: Buffer.alloc(0) },
    ]);
    const files = readZip(zip);
    expect(files["a/theme.json"]!.toString()).toBe('{"x":1}');
    expect(files["a/leer.txt"]!.length).toBe(0);
    for (const bad of ["../x", "/x", "a/../b", "a\\b", "a b"])
      expect(() => createZip([{ name: bad, content: Buffer.from("x") }])).toThrow(/Dateiname/);
  });
});
