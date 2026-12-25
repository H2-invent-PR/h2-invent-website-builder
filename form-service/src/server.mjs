// HTTP-Server des Formular-Dienstes. Läuft als eigener Container hinter nginx (oauth2-proxy davor).
import fs from "node:fs";
import http from "node:http";
import { createForgejo } from "./forgejo.mjs";
import { createFormHandler, LIMITS, loadConfig } from "./handler.mjs";
import { createMailer } from "./mail.mjs";

const cfg = loadConfig(process.env, (p) => fs.readFileSync(p, "utf8"));
console.log(
  `Formular-Dienst: Definitionen ${cfg.definitionsUrl}, Empfänger ${Object.keys(cfg.recipients).join(", ") || "-"}, ` +
    `Webhooks ${Object.keys(cfg.webhooks).join(", ") || "-"}, SMTP ${cfg.mail.host ? `${cfg.mail.host}:${cfg.mail.port}` : "-"}, ` +
    `Forgejo ${cfg.forgejo.url ? `${cfg.forgejo.url}/${cfg.forgejo.repo}` : "-"}, Gateway-Token ${cfg.gatewayToken.length} Zeichen`,
);
const handle = createFormHandler(cfg, {
  fetch,
  forgejo: cfg.forgejo.url ? createForgejo(cfg.forgejo, fetch) : null,
  mailer: cfg.mail.host ? createMailer(cfg.mail) : null,
  log: (m) => console.error(m),
});

const server = http.createServer((req, res) => {
  const send = (/** @type {number} */ status, /** @type {unknown} */ body) => {
    if (res.headersSent) return;
    res.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    });
    res.end(JSON.stringify(body));
  };
  const path = (req.url ?? "/").split("?")[0] ?? "/";
  const max = path.endsWith("/submit") ? LIMITS.submitBody : LIMITS.sessionBody;
  let size = 0;
  /** @type {Buffer[]} */
  const chunks = [];
  req.on("data", (c) => {
    size += c.length;
    if (size > max) {
      send(413, { error: "Anfrage zu groß" });
      req.destroy();
    } else chunks.push(c);
  });
  req.on("end", async () => {
    if (res.headersSent) return;
    const out = await handle({
      method: req.method ?? "GET",
      path,
      headers: req.headers,
      body: Buffer.concat(chunks).toString("utf8"),
    });
    send(out.status, out.body);
  });
});

server.requestTimeout = 60_000;
server.listen(cfg.port, () => console.log(`Formular-Dienst hört auf Port ${cfg.port}`));
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => server.close(() => process.exit(0)));
