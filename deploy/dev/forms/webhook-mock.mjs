// Webhook-Empfänger für lokale Tests: prüft die Signatur und schreibt jede Zustellung nach /logs/webhooks.jsonl.
// Antwortet 200 bei gültiger Signatur, sonst 401. Nur Testwerte.
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";

const secret = process.env.WEBHOOK_SECRET ?? "";
const log = process.env.WEBHOOK_LOG ?? "/logs/webhooks.jsonl";
http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const ts = String(req.headers["x-form-timestamp"] ?? "");
      const sig = String(req.headers["x-form-signature"] ?? "");
      const want = `sha256=${crypto.createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex")}`;
      const ok = sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want));
      let payload = null;
      try {
        payload = JSON.parse(body);
      } catch {
        /* ignorieren */
      }
      fs.appendFileSync(
        log,
        `${JSON.stringify({ at: new Date().toISOString(), path: req.url, signatureOk: ok, headers: { id: req.headers["x-form-id"], reference: req.headers["x-form-reference"] }, payload })}\n`,
      );
      res.writeHead(ok ? 200 : 401, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok }));
    });
  })
  .listen(8090, () => console.log("Webhook-Mock auf Port 8090"));
