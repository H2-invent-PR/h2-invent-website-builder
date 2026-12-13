import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Synthetische Testdaten: keine echten Personen, Kunden oder Zugangsdaten.
export const DESC =
  "Synthetische Beschreibung für einen Testbeitrag. Sie hat genau die Länge, die das Schema verlangt, damit die Prüfung der Beschreibung greift und besteht.";

export function fm(fields: Record<string, unknown>) {
  const lines = Object.entries(fields).map(
    ([k, v]) => `${k}: ${typeof v === "string" ? JSON.stringify(v) : JSON.stringify(v)}`,
  );
  return `---\n${lines.join("\n")}\n---\n`;
}

export function makeRoot(files: Record<string, string>, images: Record<string, unknown> = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "content-"));
  for (const [rel, body] of Object.entries(files)) {
    const p = path.join(root, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, body);
  }
  fs.writeFileSync(path.join(root, "images.json"), JSON.stringify(images));
  return root;
}

export const post = (extra: Record<string, unknown> = {}, body = "## Abschnitt\n\nText.") =>
  fm({ title: "Testbeitrag", description: DESC, date: "2026-01-02", ...extra }) + body;
