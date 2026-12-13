// HTTP-Server des Chat-Proxys. Ohne Abhängigkeiten, nur Node-Bordmittel.
import fs from "node:fs";
import http from "node:http";
import { createChatHandler, LIMITS, loadConfig } from "./handler.mjs";

const cfg = loadConfig(process.env, (p) => fs.readFileSync(p, "utf8"));
// Zur Fehlersuche: Länge und Anfang des Schlüssels, nie der Schlüssel selbst
console.log(
  `Mistral: ${cfg.agentId ? `Agent ${cfg.agentId}` : `Modell ${cfg.model}, Libraries ${cfg.libraryIds.join(", ")}`}; ` +
    `Schlüssel ${cfg.apiKey.length} Zeichen${process.env.MISTRAL_API_KEY_FILE ? " aus Datei" : ""}; erlaubte Herkunft ${cfg.siteOrigin}`,
);
const handle = createChatHandler(cfg, { fetch, log: (m) => console.error(m) });

const server = http.createServer((req, res) => {
  const send = (/** @type {number} */ status, /** @type {unknown} */ body) => {
    res.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    });
    res.end(JSON.stringify(body));
  };

  if (req.url === "/healthz") return send(200, { ok: true });
  if (req.url !== "/api/chat") return send(404, { error: "Nicht gefunden" });

  let size = 0;
  /** @type {Buffer[]} */
  const chunks = [];
  req.on("data", (c) => {
    size += c.length;
    if (size > LIMITS.maxBody) {
      send(413, { error: "Anfrage zu groß" });
      req.destroy();
    } else chunks.push(c);
  });
  req.on("end", async () => {
    if (res.headersSent) return;
    // nginx setzt X-Real-IP; direkt ohne Proxy zählt die Socket-Adresse
    const client = String(req.headers["x-real-ip"] ?? req.socket.remoteAddress ?? "unbekannt");
    const out = await handle({
      method: req.method ?? "GET",
      client,
      origin: typeof req.headers.origin === "string" ? req.headers.origin : undefined,
      contentType: req.headers["content-type"],
      body: Buffer.concat(chunks).toString("utf8"),
    });
    send(out.status, out.body);
  });
});

server.requestTimeout = cfg.timeoutMs + 5000;
server.listen(cfg.port, () => console.log(`Chat-Proxy hört auf Port ${cfg.port}`));
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => server.close(() => process.exit(0)));
