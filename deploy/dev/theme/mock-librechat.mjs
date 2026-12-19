// Nur für lokale Tests: simuliert die LibreChat Agents API (/api/agents/v1/chat/completions).
// Übernimmt Zeilen "feld: wert" aus der letzten Nachricht als Änderung und protokolliert jede Anfrage,
// damit der Test prüfen kann, dass keine Repo-Inhalte beim Agenten ankommen.
import fs from "node:fs";
import http from "node:http";

const KEY = process.env.MOCK_API_KEY ?? "";
const LOG = process.env.MOCK_LOG ?? "/tmp/librechat-requests.jsonl";
const FIELDS = new Set((process.env.MOCK_FIELDS ?? "").split(","));

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.url !== "/api/agents/v1/chat/completions" || req.headers.authorization !== `Bearer ${KEY}`) {
        res.writeHead(401).end();
        return;
      }
      fs.appendFileSync(LOG, `${body}\n`);
      const data = JSON.parse(body);
      const last = data.messages.at(-1)?.content ?? "";
      const patch = {};
      for (const line of last.split("\n")) {
        const m = /^\s*([\w.]+)\s*:\s*(.+)$/.exec(line);
        if (m && FIELDS.has(m[1])) patch[m[1]] = m[2].trim();
      }
      const n = Object.keys(patch).length;
      const text = n
        ? `Danke, ich habe ${n} Angaben notiert.\n[[theme]]\n${JSON.stringify(patch)}`
        : "Wie heißt Ihre Organisation?";
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: text } }] }));
    });
  })
  .listen(3080, () => console.log("Mock-LibreChat auf 3080"));
