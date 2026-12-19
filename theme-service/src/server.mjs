// HTTP-Server des Theme-Services. Läuft als eigener Container hinter nginx (oauth2-proxy davor).
import fs from "node:fs";
import http from "node:http";
import { createForgejo } from "./forgejo.mjs";
import { createThemeHandler, LIMITS, loadConfig } from "./handler.mjs";
import { createMailer } from "./mail.mjs";

const cfg = loadConfig(process.env, (p) => fs.readFileSync(p, "utf8"));
console.log(
  `Theme-Service: KI ${cfg.agent.url}${cfg.agent.path} (Modell ${cfg.agent.model}), Forgejo ${cfg.forgejo.url}/${cfg.forgejo.repo} ` +
    `(Basis ${cfg.forgejo.baseBranch}), SMTP ${cfg.mail.host}:${cfg.mail.port}, Gateway-Token ${cfg.gatewayToken.length} Zeichen`,
);
const handle = createThemeHandler(cfg, {
  fetch,
  forgejo: createForgejo(cfg.forgejo, fetch),
  mailer: createMailer(cfg.mail),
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
  const max = path === "/api/theme/submit" ? LIMITS.submitBody : LIMITS.chatBody;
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

server.requestTimeout = cfg.agent.timeoutMs + 30_000;
server.listen(cfg.port, () => console.log(`Theme-Service hört auf Port ${cfg.port}`));
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => server.close(() => process.exit(0)));
