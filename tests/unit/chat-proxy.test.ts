import { describe, expect, it, vi } from "vitest";
import {
  cleanSecret,
  describeError,
  conversationBody,
  createChatHandler,
  DEFAULT_INSTRUCTIONS,
  FOLLOW_UP_RULE,
  splitFollowUps,
  createRateLimiter,
  loadConfig,
  mapSources,
  parseResponse,
  validate,
} from "../../chat-proxy/src/handler.mjs";

const ENV = {
  MISTRAL_API_KEY: "test-key-synthetisch",
  MISTRAL_AGENT_ID: "ag_test",
  SITE_URL: "https://example.org",
  SITE_INDEX_URL: "http://web:8080/search.json",
  RATE_LIMIT_PER_MINUTE: "2",
  RATE_LIMIT_PER_DAY: "3",
};
const INDEX = [
  { href: "/blog/beispiel/", title: "Beispiel-Beitrag" },
  { href: "/loesungen/produkt/", title: "Produkt" },
];
const answer = (content: unknown) => ({
  outputs: [
    { type: "tool.execution", name: "document_library" },
    { type: "message.output", role: "assistant", content },
  ],
});
const json = (data: unknown, ok = true, status = 200) =>
  Promise.resolve({ ok, status, json: () => Promise.resolve(data) } as Response);
const req = (body: unknown, over: Record<string, unknown> = {}) => ({
  method: "POST",
  client: "10.0.0.1",
  origin: "https://example.org",
  contentType: "application/json",
  body: typeof body === "string" ? body : JSON.stringify(body),
  ...over,
});
const ask = { messages: [{ role: "user", content: "Was ist das Produkt?" }] };

function setup(reply: unknown = answer([{ type: "text", text: "Antwort." }]), env = ENV) {
  const fetch = vi.fn((url: string, _init?: RequestInit) =>
    url.endsWith("/search.json") ? json(INDEX) : typeof reply === "function" ? reply() : json(reply),
  );
  const log = vi.fn();
  const handle = createChatHandler(loadConfig(env), { fetch: fetch as unknown as typeof globalThis.fetch, log });
  return { fetch, log, handle };
}

describe("loadConfig", () => {
  it("verlangt Schlüssel und Agent oder Library", () => {
    expect(() => loadConfig({})).toThrow(
      /MISTRAL_API_KEY oder MISTRAL_API_KEY_FILE, MISTRAL_AGENT_ID oder MISTRAL_LIBRARY_IDS/,
    );
    expect(() => loadConfig({ MISTRAL_API_KEY: "k" })).toThrow(/MISTRAL_AGENT_ID oder MISTRAL_LIBRARY_IDS/);
    expect(loadConfig({ MISTRAL_API_KEY: "k", MISTRAL_LIBRARY_IDS: " lib_a, ,lib_b " }).libraryIds).toEqual([
      "lib_a",
      "lib_b",
    ]);
  });
  it("setzt Standardwerte", () => {
    const c = loadConfig({ MISTRAL_API_KEY: "k", MISTRAL_AGENT_ID: "a" });
    expect(c).toMatchObject({ port: 8081, perMinute: 10, perDay: 100, siteOrigin: "https://h2-invent.com" });
    expect(c.apiUrl).toBe("https://api.mistral.ai/v1");
  });
});

describe("validate", () => {
  it("kürzt Nachrichten, entfernt die Begrüßung und behält höchstens acht", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `m${i}` }));
    const r = validate({
      messages: [{ role: "assistant", content: "Hallo" }, ...many, { role: "user", content: "x".repeat(2000) }],
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.messages.length).toBeLessThanOrEqual(8);
      expect(r.messages[0]!.role).toBe("user");
      expect(r.messages.at(-1)!.content).toHaveLength(1000);
    }
  });
  it("lehnt ungültige Eingaben ab", () => {
    expect(validate(null).ok).toBe(false);
    expect(validate({ messages: [{ role: "system", content: "x" }] }).ok).toBe(false);
    expect(validate({ messages: [{ role: "user", content: 1 }] }).ok).toBe(false);
    expect(
      validate({
        messages: [
          { role: "user", content: "a" },
          { role: "assistant", content: "b" },
        ],
      }).ok,
    ).toBe(false);
  });
});

describe("createRateLimiter", () => {
  it("begrenzt je Minute und Tag", () => {
    let t = 0;
    const l = createRateLimiter({ perMinute: 2, perDay: 3 }, () => t);
    expect([l.allow("a"), l.allow("a"), l.allow("a")]).toEqual([true, true, false]);
    expect(l.allow("b")).toBe(true);
    t = 61_000;
    expect(l.allow("a")).toBe(true);
    t = 122_000;
    expect(l.allow("a")).toBe(false);
    t = 86_400_000 + 1;
    expect(l.allow("a")).toBe(true);
  });
});

describe("parseResponse und mapSources", () => {
  it("liest Text und Quellen", () => {
    const r = parseResponse(
      answer([
        { type: "text", text: "Teil 1 " },
        { type: "tool_reference", title: "beispiel-beitrag.md", url: null },
        { type: "text", text: "Teil 2" },
        { type: "tool_reference", title: "x", url: "https://example.org/loesungen/produkt/" },
        { type: "tool_reference", title: "intern", url: "https://intern.example/wiki" },
        { type: "tool_reference", title: "geheim", url: "https://example.org/protect/partner/" },
      ]),
    );
    expect(r.text).toBe("Teil 1 Teil 2");
    expect(mapSources(r.refs, "https://example.org", INDEX)).toEqual([
      { href: "/blog/beispiel/", title: "Beispiel-Beitrag" },
      { href: "/loesungen/produkt/", title: "Produkt" },
    ]);
  });
  it("kommt mit Text als String und fehlender Antwort zurecht", () => {
    expect(parseResponse({ outputs: [{ type: "message.output", content: " Hallo " }] }).text).toBe("Hallo");
    expect(parseResponse({}).text).toBe("");
    expect(mapSources([{ title: "x", url: "::" }], "https://example.org", [])).toEqual([]);
  });
});

describe("createChatHandler", () => {
  it("fragt den Agenten ohne Speicherung und liefert Antwort mit Quellen", async () => {
    const { handle, fetch } = setup(
      answer([
        { type: "text", text: "Antwort." },
        { type: "tool_reference", title: "Produkt" },
      ]),
    );
    const r = await handle(req(ask));
    expect(r).toEqual({
      status: 200,
      body: { answer: "Antwort.", sources: [{ href: "/loesungen/produkt/", title: "Produkt" }], followUps: [] },
    });
    const [url, init] = fetch.mock.calls.find((c) => String(c[0]).endsWith("/conversations"))!;
    expect(url).toBe("https://api.mistral.ai/v1/conversations");
    const sent = JSON.parse(init!.body as string);
    expect(sent).toMatchObject({ agent_id: "ag_test", store: false, stream: false });
    expect(JSON.stringify(r)).not.toContain("test-key-synthetisch");
  });
  it("prüft Methode, Herkunft, Typ, Größe und JSON", async () => {
    const { handle } = setup();
    expect((await handle(req(ask, { method: "GET" }))).status).toBe(405);
    expect((await handle(req(ask, { origin: "https://boese.example" }))).status).toBe(403);
    expect((await handle(req(ask, { contentType: "text/plain" }))).status).toBe(415);
    expect((await handle(req("x".repeat(20_000)))).status).toBe(413);
    expect((await handle(req("{kaputt"))).status).toBe(400);
    expect((await handle(req({ messages: [] }))).status).toBe(400);
  });
  it("begrenzt Anfragen je Client", async () => {
    const { handle } = setup();
    await handle(req(ask));
    await handle(req(ask));
    expect((await handle(req(ask))).status).toBe(429);
    expect((await handle(req(ask, { client: "10.0.0.2" }))).status).toBe(200);
  });
  it("meldet Fehler von Mistral ohne Details und ohne die Frage zu protokollieren", async () => {
    const { handle, log } = setup(() => json({}, false, 500));
    const r = await handle(req(ask));
    expect(r).toEqual({ status: 502, body: { error: "Assistent nicht erreichbar" } });
    expect(log.mock.calls[0]![0]).not.toContain("Produkt");
    const leer = setup(answer([]));
    expect((await leer.handle(req(ask))).status).toBe(502);
  });
  it("arbeitet ohne Suchindex und bei nicht erreichbarem Index", async () => {
    const ohne = setup(
      answer([
        { type: "text", text: "A" },
        { type: "tool_reference", title: "Produkt" },
      ]),
      {
        ...ENV,
        SITE_INDEX_URL: "",
      },
    );
    expect((await ohne.handle(req(ask))).body).toEqual({ answer: "A", sources: [], followUps: [] });
    const fetch = vi.fn((url: string) =>
      url.endsWith("/search.json") ? Promise.reject(new Error("weg")) : json(answer([{ type: "text", text: "B" }])),
    );
    const h = createChatHandler(loadConfig(ENV), { fetch: fetch as unknown as typeof globalThis.fetch });
    expect((await h(req(ask))).body).toEqual({ answer: "B", sources: [], followUps: [] });
  });
});

describe("Betrieb ohne Agent", () => {
  const ENV_LIB = { ...ENV, MISTRAL_AGENT_ID: undefined, MISTRAL_LIBRARY_IDS: "lib_1,lib_2" };
  it("schickt Modell, Anweisungen und Library statt agent_id", () => {
    const body = conversationBody(loadConfig(ENV_LIB), [{ role: "user", content: "Frage" }]);
    expect(body).toMatchObject({
      model: "mistral-medium-latest",
      instructions: `${DEFAULT_INSTRUCTIONS}\n\n${FOLLOW_UP_RULE}`,
      tools: [{ type: "document_library", library_ids: ["lib_1", "lib_2"] }],
      completion_args: { temperature: 0.3 },
      store: false,
      stream: false,
    });
    expect(body).not.toHaveProperty("agent_id");
  });
  it("übernimmt Modell, Anweisungen und Temperatur aus der Umgebung", () => {
    const c = loadConfig({
      ...ENV_LIB,
      MISTRAL_MODEL: "mistral-small-latest",
      MISTRAL_INSTRUCTIONS: "Kurz.",
      MISTRAL_TEMPERATURE: "0",
    });
    expect(conversationBody(c, [])).toMatchObject({
      model: "mistral-small-latest",
      instructions: `Kurz.\n\n${FOLLOW_UP_RULE}`,
      completion_args: { temperature: 0 },
    });
  });
  it("mit Agent nur agent_id", () => {
    const body = conversationBody(loadConfig(ENV), []);
    expect(body).toMatchObject({ agent_id: "ag_test", store: false });
    expect(body).not.toHaveProperty("tools");
  });
  it("protokolliert Code und Meldung von Mistral, aber nicht die Frage", async () => {
    const fetch = vi.fn((url: string) =>
      url.endsWith("/search.json")
        ? json([])
        : json({ object: "Error", message: "Library not found", code: 3001, echo: "Was ist das Produkt?" }, false, 404),
    );
    const log = vi.fn();
    const h = createChatHandler(loadConfig(ENV_LIB), { fetch: fetch as unknown as typeof globalThis.fetch, log });
    expect((await h(req(ask))).status).toBe(502);
    expect(log.mock.calls[0]![0]).toBe("Mistral-Fehler: Mistral antwortet mit 404 (Code 3001): Library not found");
  });
});

describe("API-Schlüssel", () => {
  it("entfernt Leerzeichen, Zeilenumbrüche und Anführungszeichen", () => {
    expect(cleanSecret(' "abc123"\r\n')).toBe("abc123");
    expect(cleanSecret("'abc123'")).toBe("abc123");
    expect(cleanSecret("abc123\r")).toBe("abc123");
    expect(cleanSecret('ab"c')).toBe('ab"c');
    expect(cleanSecret(undefined)).toBe("");
    expect(loadConfig({ ...ENV, MISTRAL_API_KEY: '"synthetisch"\r' }).apiKey).toBe("synthetisch");
  });
  it("liest den Schlüssel aus MISTRAL_API_KEY_FILE (Docker-Secret)", () => {
    const read = vi.fn(() => "aus-datei\n");
    const c = loadConfig({ ...ENV, MISTRAL_API_KEY: undefined, MISTRAL_API_KEY_FILE: "/run/secrets/mistral" }, read);
    expect(c.apiKey).toBe("aus-datei");
    expect(read).toHaveBeenCalledWith("/run/secrets/mistral");
    expect(() => loadConfig({ ...ENV, MISTRAL_API_KEY: "  " })).toThrow(/MISTRAL_API_KEY oder MISTRAL_API_KEY_FILE/);
  });
});

describe("describeError", () => {
  it("zeigt Validierungsfehler ohne die gesendeten Werte", () => {
    const m = {
      detail: [
        { type: "string_type", loc: ["body", "tools", 0, "library_ids", 0], msg: "invalid", input: "Geheime Frage" },
      ],
    };
    const out = describeError(m);
    expect(out).toContain("library_ids");
    expect(out).not.toContain("Geheime Frage");
    expect(describeError("kurz")).toBe(": kurz");
    expect(describeError(undefined)).toBe("");
  });
});

describe("Folgefragen", () => {
  it("trennt Folgefragen nach dem Marker ab", () => {
    expect(splitFollowUps("Antwort **fett**.\n\n[[folgefragen]]\n- Wie teste ich das?\n- **Was** kostet es?")).toEqual({
      answer: "Antwort **fett**.",
      followUps: ["Wie teste ich das?", "Was kostet es?"],
    });
  });
  it("erkennt auch eine Zeile „Folgefragen:“ mit nummerierter Liste", () => {
    expect(splitFollowUps("Text\n\n**Mögliche Folgefragen:**\n1. Eins?\n2) Zwei?")).toEqual({
      answer: "Text",
      followUps: ["Eins?", "Zwei?"],
    });
  });
  it("entfernt Links und Markdown, kürzt, ohne Duplikate, höchstens drei", () => {
    const lang = "x".repeat(200);
    const r = splitFollowUps(`A\n[[folgefragen]]\n- [Seite](/x) öffnen?\n- \`Code\`?\n- \`Code\`?\n- ${lang}\n- vier`);
    expect(r.followUps).toEqual(["Seite öffnen?", "Code?", "x".repeat(120)]);
  });
  it("ohne Marker bleibt die Antwort unverändert", () => {
    expect(splitFollowUps(" Nur Text\n- Liste ")).toEqual({ answer: "Nur Text\n- Liste", followUps: [] });
  });
  it("liefert die Folgefragen im Body der Antwort", async () => {
    const { handle } = setup(answer([{ type: "text", text: "Antwort.\n[[folgefragen]]\n- Weiter?" }]));
    const r = await handle(req(ask));
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ answer: "Antwort.", followUps: ["Weiter?"] });
  });
  it("nur Folgefragen ohne Antwort gilt als leere Antwort", async () => {
    const { handle } = setup(answer([{ type: "text", text: "[[folgefragen]]\n- Weiter?" }]));
    expect((await handle(req(ask))).status).toBe(502);
  });
});
