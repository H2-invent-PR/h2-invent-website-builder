/* eslint-disable no-restricted-syntax -- Farbwerte sind Testdaten für das Theme-Formular */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import matter from "gray-matter";
import { describe, expect, it, vi } from "vitest";
import {
  createFormHandler,
  createZip,
  loadConfig,
  parseFormDefinition,
  validateValues,
  verifySignature,
  checkUpload,
  envKey,
  type FormDefinition,
} from "../../form-service/src/handler.mjs";

// Synthetische Testdaten. Formulare aus content-sample/forms (wie im Content-Repo).
const TOKEN = "gateway-token-gateway-token-gateway-1";
const SECRET = "GEHEIM-REPO-INHALT";
const HOOK_SECRET = "webhook-secret-webhook-secret-webhook-1";
// gray-matter liefert seinen YAML-Parser (js-yaml, sicher) mit, die Typen kennen ihn nicht
const parseYaml = (matter as unknown as { engines: { yaml: { parse: (s: string) => unknown } } }).engines.yaml.parse;
const yaml = (id: string) =>
  parseYaml(fs.readFileSync(path.resolve(import.meta.dirname, `../../content-sample/forms/${id}.yaml`), "utf8"));
const THEME = parseFormDefinition(yaml("theme"), "theme");
const ANFRAGE = parseFormDefinition(yaml("anfrage"), "anfrage");

const ENV = {
  FORM_GATEWAY_TOKEN: TOKEN,
  FORM_DEFINITIONS_URL: "http://website.test/forms",
  SMTP_HOST: "smtp.test",
  MAIL_FROM: "Formulare <formulare@h2-invent.test>",
  FORM_MAIL_THEMES: "themes@h2-invent.test",
  FORM_WEBHOOK_CRM_URL: "https://crm.test/hook",
  FORM_WEBHOOK_CRM_SECRET: HOOK_SECRET,
  FORGEJO_URL: "https://forgejo.test",
  FORGEJO_REPO: "h2/themes",
  FORGEJO_TOKEN: "fj-test",
};

function png(w: number, h: number) {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "latin1");
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}
const pdf = () => Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n");

/** Liest ein ZIP (nur Deflate, wie createZip) */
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
  return files;
}

const THEME_VALUES = {
  organisation: "Musterstadt",
  meetingUrl: "https://meet.musterstadt.example",
  imprint: "https://musterstadt.example/impressum",
  privacy: "https://musterstadt.example/datenschutz",
  "colors.primary": "c8102e",
  "colors.secondary": "#1d3557",
  firewallConfigured: true,
  "contact.name": "Erika Muster",
};

function setup(
  opts: {
    env?: Record<string, string>;
    access?: object;
    hookStatus?: number[];
    mailFails?: boolean;
    defs?: Record<string, unknown>;
  } = {},
) {
  const cfg = loadConfig({ ...ENV, ...opts.env });
  const hooks: { url: string; headers: Record<string, string>; body: string }[] = [];
  const hookStatus = [...(opts.hookStatus ?? [])];
  const defs: Record<string, unknown> = opts.defs ?? { theme: THEME, anfrage: ANFRAGE };
  const defFetches: string[] = [];
  const fetchFn = vi.fn(async (url: string, init: any = {}) => {
    if (url.startsWith("http://website.test/forms/")) {
      defFetches.push(url);
      const id = url.slice("http://website.test/forms/".length).replace(/\.json$/, "");
      return defs[id] ? new Response(JSON.stringify(defs[id])) : new Response("", { status: 404 });
    }
    hooks.push({ url, headers: init.headers, body: init.body });
    return new Response("{}", { status: hookStatus.shift() ?? 200 });
  });
  const files: Record<string, string> = {
    "zugriff.json": JSON.stringify(
      opts.access ?? {
        themes: {
          musterstadt: { emails: ["it@musterstadt.example"], domains: [] },
          [SECRET.toLowerCase()]: { emails: [], domains: ["andere.example"] },
        },
      },
    ),
  };
  const forgejo = {
    getFile: vi.fn(async (p: string) => (files[p] ? { content: Buffer.from(files[p]!), sha: "x" } : null)),
  };
  const mails: any[] = [];
  const mailer = {
    deliver: vi.fn(async (m: any) => {
      if (opts.mailFails) throw new Error("SMTP weg");
      mails.push({ kind: "deliver", ...m });
    }),
    confirm: vi.fn(async (m: any) => {
      mails.push({ kind: "confirm", ...m });
    }),
  };
  const logs: string[] = [];
  const handle = createFormHandler(cfg, {
    fetch: fetchFn,
    forgejo,
    mailer,
    now: () => Date.parse("2026-12-25T10:00:00Z"),
    log: (m: string) => logs.push(m),
    id: () => "ABCD1234",
  });
  const headers = (email = "it@musterstadt.example", extra: Record<string, string> = {}) => ({
    "x-form-gateway": TOKEN,
    "x-auth-request-email": email,
    "content-type": "application/json",
    ...extra,
  });
  const submit = (id: string, body: object, email?: string) =>
    handle({ method: "POST", path: `/api/form/${id}/submit`, headers: headers(email), body: JSON.stringify(body) });
  return { handle, headers, submit, hooks, mails, logs, forgejo, defFetches, fetchFn };
}

describe("Formular-Definitionen", () => {
  it("Beispiele aus content-sample sind gültig", () => {
    expect(THEME.module).toBe("meetling-theme");
    expect(THEME.delivery).toEqual({ mail: "themes", attachment: "zip", confirmation: true });
    expect(ANFRAGE.delivery).toEqual({ webhook: "crm", attachment: "zip", confirmation: false });
    expect(ANFRAGE.sections[0]!.fields.find((f) => f.key === "thema")!.options).toHaveLength(2);
  });

  it("lehnt gefährliche oder fehlerhafte Definitionen ab", () => {
    const base = (extra: object, field: object = {}) => ({
      title: "T",
      delivery: { mail: "team" },
      sections: [{ title: "A", fields: [{ key: "a", label: "A", type: "text", ...field }] }],
      ...extra,
    });
    const bad: [object, RegExp][] = [
      [base({ delivery: { mail: "chef@firma.de" } }), /delivery\.mail/],
      [base({ delivery: { webhook: "https://evil.test" } }), /delivery\.webhook/],
      [base({ delivery: {} }), /mail und\/oder webhook/],
      [base({ login: false }), /login/],
      [base({ module: "shop" }), /module/],
      [base({ id: "anders" }), /passt nicht/],
      [base({}, { type: "html" }), /type/],
      [base({}, { target: "header.text" }), /nur mit module/],
      [base({ module: "meetling-theme" }, { target: "assets" }), /reserviert/],
      [base({ module: "meetling-theme" }, { target: "a.__proto__" }), /reserviert|ungültig/],
      [base({}, { key: "themeKey" }), /reserviert/],
      [base({}, { type: "select" }), /options/],
      [base({}, { max: 100000 }), /max/],
      [base({}, { group: "g" }), /zwei Felder/],
      [base({ uploads: [{ key: "x", label: "X", types: ["exe"] }] }), /types/],
      [base({ uploads: [{ key: "x", label: "X", maxMb: 20 }] }), /maxMb/],
      [base({ consents: [{ key: "privacy", label: "X" }] }), /fest eingebaut/],
      [base({ sections: [] }), /sections/],
    ];
    for (const [def, re] of bad) expect(() => parseFormDefinition(def, "test")).toThrow(re);
    expect(() => parseFormDefinition(base({}), "Böse ID")).toThrow(/Dateiname/);
  });

  it("übernimmt nur bekannte Eigenschaften", () => {
    const def = parseFormDefinition(
      {
        title: "T",
        geheim: SECRET,
        delivery: { mail: "team", to: "x@y.de" },
        sections: [{ title: "A", fields: [{ key: "a", label: "A\u0000B", type: "text", intern: SECRET }] }],
      },
      "test",
    );
    expect(JSON.stringify(def)).not.toContain(SECRET);
    expect(JSON.stringify(def)).not.toContain("x@y.de");
    expect(def.sections[0]!.fields[0]).toEqual({ key: "a", label: "A B", type: "text" });
  });

  it("prüft und normalisiert Werte, Gruppen und Pflichtfelder", () => {
    const r = validateValues(THEME, { ...THEME_VALUES, "footerLink.text": "Hilfe", unbekannt: "x" });
    expect(r.values["colors.primary"]).toBe("#c8102e");
    expect(r.values.meetingUrl).toBe("https://meet.musterstadt.example/");
    expect(r.values).not.toHaveProperty("unbekannt");
    expect(r.missing).toEqual(["footerLink.url"]);
    const a = validateValues(ANFRAGE, { firma: "X", thema: "hacken", teilnehmende: "500", wunsch: "a\r\nb" });
    expect(a.errors).toEqual({ thema: "ungültige Auswahl", teilnehmende: "höchstens 200" });
    expect(a.values.wunsch).toBe("a\nb");
  });
});

describe("Konfiguration", () => {
  it("Empfänger und Webhooks nur aus der Umgebung, streng geprüft", () => {
    const cfg = loadConfig(ENV);
    expect(cfg.recipients).toEqual({ THEMES: "themes@h2-invent.test" });
    expect(cfg.webhooks.CRM.url).toBe("https://crm.test/hook");
    expect(envKey("theme-team")).toBe("THEME_TEAM");
    expect(() => loadConfig({})).toThrow(/FORM_GATEWAY_TOKEN/);
    expect(() => loadConfig({ ...ENV, FORM_GATEWAY_TOKEN: "kurz" })).toThrow(/32 Zeichen/);
    expect(() => loadConfig({ ...ENV, FORM_MAIL_X: "kein-mail" })).toThrow(/FORM_MAIL_X/);
    expect(() => loadConfig({ ...ENV, FORM_WEBHOOK_CRM_URL: "http://crm.test" })).toThrow(/nur https/);
    expect(
      loadConfig({ ...ENV, FORM_WEBHOOK_CRM_URL: "http://crm.test", FORM_WEBHOOK_ALLOW_HTTP: "true" }),
    ).toBeTruthy();
    expect(() => loadConfig({ ...ENV, FORM_WEBHOOK_CRM_URL: "https://u:p@crm.test" })).toThrow(/Zugangsdaten/);
    expect(() => loadConfig({ ...ENV, FORM_WEBHOOK_CRM_SECRET: "kurz" })).toThrow(/SECRET/);
    expect(() => loadConfig({ ...ENV, SMTP_HOST: "" })).toThrow(/SMTP_HOST/);
  });
});

describe("Formular-Dienst", () => {
  it("nur über nginx (Gateway-Token) und mit bestätigter E-Mail; unbekannte Formulare 404", async () => {
    const s = setup();
    const get = (path: string, h: Record<string, string>) => s.handle({ method: "GET", path, headers: h, body: "" });
    expect((await get("/api/form/theme/session", { "x-auth-request-email": "a@b.de" })).status).toBe(401);
    expect(s.defFetches).toHaveLength(0);
    expect((await get("/api/form/theme/session", { "x-form-gateway": TOKEN })).status).toBe(401);
    expect((await get("/api/form/gibtsnicht/session", s.headers())).status).toBe(404);
    expect((await get("/api/form/../x/session", s.headers())).status).toBe(404);
    const ok = await get("/api/form/anfrage/session", s.headers("jemand@firma.example"));
    expect(ok.body).toEqual({ email: "jemand@firma.example", permission: "ok" });
    const post = (h: Record<string, string>) =>
      s.handle({ method: "POST", path: "/api/form/anfrage/submit", headers: h, body: "{}" });
    expect((await post(s.headers(undefined, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await post({ ...s.headers(), "content-type": "text/plain" })).status).toBe(415);
  });

  it("Modul meetling-theme: Freischaltung über zugriff.json, ohne Repo-Inhalte preiszugeben", async () => {
    const s = setup({
      access: {
        themes: { a: { emails: ["multi@x.example"], domains: [] }, b: { emails: ["multi@x.example"], domains: [] } },
      },
    });
    const sess = (email: string) =>
      s.handle({ method: "GET", path: "/api/form/theme/session", headers: s.headers(email), body: "" });
    expect((await sess("fremd@y.example")).body.permission).toBe("denied");
    const multi = await sess("multi@x.example");
    expect(multi.body).toEqual({ email: "multi@x.example", permission: "needs-key" });
    const r = await s.submit(
      "theme",
      { values: THEME_VALUES, consents: { privacy: true }, themeKey: "zzz" },
      "multi@x.example",
    );
    // Falsches Kürzel: erneut nach dem Kürzel fragen, ohne die erlaubten zu nennen
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.body)).not.toMatch(/"a"|"b"/);
    const ok = await s.submit(
      "theme",
      { values: THEME_VALUES, consents: { privacy: true }, themeKey: "b" },
      "multi@x.example",
    );
    expect(ok.status).toBe(200);
  });

  it("Theme per E-Mail: ZIP mit theme.json, data.json und Logo; Bestätigung an die Person", async () => {
    const s = setup();
    const r = await s.submit("theme", {
      values: THEME_VALUES,
      consents: { privacy: true, screenshot: true },
      uploads: { logo: png(400, 100).toString("base64") },
    });
    expect(r).toEqual({ status: 200, body: { ok: true, reference: "F-ABCD1234" } });
    const d = s.mails.find((m) => m.kind === "deliver");
    expect(d.to).toBe("themes@h2-invent.test");
    expect(d.requester).toBe("it@musterstadt.example");
    expect(d.attachment.filename).toBe("theme-musterstadt-F-ABCD1234.zip");
    expect(d.subjectExtra).toBe("Musterstadt");
    const zip = readZip(d.attachment.content);
    expect(Object.keys(zip).sort()).toEqual([
      "musterstadt/data.json",
      "musterstadt/logo.png",
      "musterstadt/theme.json",
    ]);
    const theme = JSON.parse(zip["musterstadt/theme.json"]!.toString());
    expect(theme).toMatchObject({
      organisation: "Musterstadt",
      colors: { primary: "#c8102e" },
      footer: { imprint: "https://musterstadt.example/impressum" },
      assets: { logo: "logo.png" },
    });
    expect(theme).not.toHaveProperty("contact");
    const data = JSON.parse(zip["musterstadt/data.json"]!.toString());
    expect(data).toMatchObject({
      form: "theme",
      reference: "F-ABCD1234",
      submittedBy: "it@musterstadt.example",
      theme: "musterstadt",
    });
    expect(data.consents).toEqual({ privacy: true, screenshot: true });
    expect(d.summary).toContain("Erika Muster");
    expect(d.summary).toContain("Einwilligungen");
    const c = s.mails.find((m) => m.kind === "confirm");
    expect(c.to).toBe("it@musterstadt.example");
    expect(c.attachment).toBeUndefined();
    // zugriff.json oder andere Repo-Inhalte gehen weder in Mails noch in die Antwort
    expect(JSON.stringify(s.mails) + JSON.stringify(r)).not.toContain(SECRET.toLowerCase());
    expect(s.hooks).toHaveLength(0);
  });

  it("Webhook: signiert, mit Dateien als Base64, ohne E-Mail; Empfänger kann die Signatur prüfen", async () => {
    const s = setup();
    const r = await s.submit(
      "anfrage",
      {
        values: { firma: "Beispiel AG", thema: "admin", teilnehmende: "12", wunsch: "Bitte\nvormittags" },
        consents: { privacy: true },
        uploads: { agenda: pdf().toString("base64") },
      },
      "kontakt@beispiel.example",
    );
    expect(r.status).toBe(200);
    expect(s.mails).toHaveLength(0);
    expect(s.hooks).toHaveLength(1);
    const h = s.hooks[0]!;
    expect(h.url).toBe("https://crm.test/hook");
    expect(h.headers["x-form-id"]).toBe("anfrage");
    expect(h.headers["x-form-reference"]).toBe("F-ABCD1234");
    expect(verifySignature(HOOK_SECRET, h.headers["x-form-timestamp"]!, h.body, h.headers["x-form-signature"]!)).toBe(
      true,
    );
    expect(
      verifySignature("falsch".repeat(8), h.headers["x-form-timestamp"]!, h.body, h.headers["x-form-signature"]!),
    ).toBe(false);
    const p = JSON.parse(h.body);
    expect(p).toMatchObject({
      form: "anfrage",
      submittedBy: "kontakt@beispiel.example",
      values: { firma: "Beispiel AG", thema: "admin", teilnehmende: 12, wunsch: "Bitte\nvormittags" },
    });
    expect(Buffer.from(p.uploads[0].data, "base64").equals(pdf())).toBe(true);
    expect(p.uploads[0]).toMatchObject({ key: "agenda", filename: "agenda.pdf", contentType: "application/pdf" });
  });

  it("Webhook-Fehler: ein Wiederholungsversuch bei 5xx, keiner bei 4xx; dann 502 ohne Bestätigung", async () => {
    const body = { values: { firma: "X", thema: "admin" }, consents: { privacy: true } };
    const a = setup({ hookStatus: [503, 200] });
    expect((await a.submit("anfrage", body)).status).toBe(200);
    expect(a.hooks).toHaveLength(2);
    const b = setup({ hookStatus: [400] });
    expect((await b.submit("anfrage", body)).status).toBe(502);
    expect(b.hooks).toHaveLength(1);
    expect(b.logs.join("\n")).toMatch(/Webhook: HTTP 400/);
  });

  it("Zustellung nicht eingerichtet (Schlüssel fehlt in der Umgebung): 503, nichts wird verschickt", async () => {
    const s = setup({ env: { FORM_WEBHOOK_CRM_URL: "", FORM_WEBHOOK_CRM_SECRET: "" } });
    const r = await s.submit("anfrage", { values: { firma: "X", thema: "admin" }, consents: { privacy: true } });
    expect(r.status).toBe(503);
    expect(s.logs.join("\n")).toMatch(/FORM_WEBHOOK_CRM_URL fehlt/);
  });

  it("verlangt Einwilligung, Pflichtangaben, gültige Werte und erlaubte Dateitypen", async () => {
    const s = setup();
    expect((await s.submit("anfrage", { values: { firma: "X", thema: "admin" } })).status).toBe(400);
    const miss = await s.submit("anfrage", { values: { firma: "X" }, consents: { privacy: true } });
    expect(miss.body.missing).toEqual(["thema"]);
    const bad = await s.submit("anfrage", { values: { firma: "X", thema: "x" }, consents: { privacy: true } });
    expect(bad.body.errors).toEqual({ thema: "ungültige Auswahl" });
    const wrongType = await s.submit("anfrage", {
      values: { firma: "X", thema: "admin" },
      consents: { privacy: true },
      uploads: { agenda: png(100, 100).toString("base64") },
    });
    expect(wrongType.body.error).toMatch(/erlaubt sind PDF/);
    expect(s.hooks).toHaveLength(0);
  });

  it("gleiche Anfrage innerhalb von 10 Minuten nur einmal; Definitionen werden zwischengespeichert", async () => {
    const s = setup();
    const body = { values: { firma: "X", thema: "admin" }, consents: { privacy: true } };
    await s.submit("anfrage", body);
    const again = await s.submit("anfrage", body);
    expect(again.body.duplicate).toBe(true);
    expect(s.hooks).toHaveLength(1);
    expect(s.defFetches).toHaveLength(1);
  });

  it("ungültige Definition auf der Website wird erneut geprüft und abgelehnt", async () => {
    const s = setup({ defs: { anfrage: { ...ANFRAGE, delivery: { webhook: "https://evil.test" } } } });
    const r = await s.submit("anfrage", { values: { firma: "X", thema: "admin" }, consents: { privacy: true } });
    expect(r.status).toBe(500);
    expect(s.hooks).toHaveLength(0);
  });
});

describe("Hilfsfunktionen", () => {
  it("createZip erzeugt gültige Archive und lehnt gefährliche Namen ab", () => {
    const files = readZip(
      createZip([
        { name: "a/data.json", content: Buffer.from('{"x":1}') },
        { name: "a/leer.txt", content: Buffer.alloc(0) },
      ]),
    );
    expect(files["a/data.json"]!.toString()).toBe('{"x":1}');
    for (const bad of ["../x", "/x", "a/../b", "a b"])
      expect(() => createZip([{ name: bad, content: Buffer.from("x") }])).toThrow(/Dateiname/);
  });
  it("checkUpload prüft Typ über die ersten Bytes und die Größe", () => {
    const spec = { label: "Logo", types: ["png" as const], maxMb: 0.001 };
    expect(checkUpload(spec, png(100, 100).toString("base64")).ok).toBe(true);
    expect(checkUpload(spec, pdf().toString("base64"))).toMatchObject({ ok: false });
    expect(checkUpload(spec, Buffer.alloc(2000).toString("base64"))).toMatchObject({ ok: false });
    expect(checkUpload(spec, "<script>")).toMatchObject({ ok: false });
  });
});

export type { FormDefinition };
