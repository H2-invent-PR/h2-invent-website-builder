// Nach "next build":
// 1. Je HTML-Seite eine strenge CSP als <meta> einsetzen: script-src nur 'self' + SHA-256 der Inline-Skripte dieser Seite.
// 2. Markdown-Fassungen der Inhalte für LLMs nach out/<pfad>/index.md kopieren.
// 3. Build abbrechen, wenn eine Seite Skripte, Styles, Fonts oder Bilder von fremden Hosts lädt.
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const OUT = path.resolve("out");
const CONTENT = path.resolve(".content");

async function* walk(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

const sha = (s) => `'sha256-${crypto.createHash("sha256").update(s, "utf8").digest("base64")}'`;
const EXTERNAL =
  /<(?:script|link|img|source|iframe|video|audio)\b[^>]*\b(?:src|href|srcset)=["'](?:https?:)?\/\/(?!(?:www\.)?h2-invent\.com)/i;
const CSS_EXTERNAL = /url\(\s*["']?(?:https?:)?\/\//i;

export async function hardenHtml(html) {
  const hashes = new Set();
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/type=["']application\/ld\+json["']/i.test(m[1])) continue; // Daten, kein ausführbares Skript
    hashes.add(sha(m[2]));
  }
  const csp = [
    "default-src 'self'",
    `script-src 'self' ${[...hashes].join(" ")}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  const meta = `<meta http-equiv="Content-Security-Policy" content="${csp}">`;
  return html.replace(/<head>/i, `<head>${meta}`);
}

export function findExternal(html, file) {
  const errs = [];
  const m = html.match(EXTERNAL);
  if (m) errs.push(`${file}: externe Ressource: ${m[0].slice(0, 160)}`);
  if (CSS_EXTERNAL.test(html)) errs.push(`${file}: externe URL in CSS`);
  if (/fonts\.(googleapis|gstatic)\.com/.test(html)) errs.push(`${file}: Google Fonts eingebunden`);
  return errs;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errors = [];
  let pages = 0;
  for await (const f of walk(OUT)) {
    if (f.endsWith(".html")) {
      let html = await fs.readFile(f, "utf8");
      errors.push(...findExternal(html, path.relative(OUT, f)));
      html = await hardenHtml(html);
      await fs.writeFile(f, html);
      pages++;
    }
    if (f.endsWith(".css")) {
      const css = await fs.readFile(f, "utf8");
      if (CSS_EXTERNAL.test(css)) errors.push(`${path.relative(OUT, f)}: externe URL in CSS`);
    }
  }
  // Markdown-Fassungen (ohne geschützten Bereich)
  for (const section of ["blog", "tutorials"]) {
    try {
      for (const slug of await fs.readdir(path.join(CONTENT, section))) {
        const src = path.join(CONTENT, section, slug, "index.md");
        const dst = path.join(OUT, section, slug, "index.md");
        await fs.mkdir(path.dirname(dst), { recursive: true });
        await fs.copyFile(src, dst);
      }
    } catch {
      /* Abschnitt leer */
    }
  }
  if (errors.length) {
    console.error(`Externe Ressourcen gefunden:\n${errors.join("\n")}`);
    process.exit(1);
  }
  console.log(`Nachbearbeitung fertig: ${pages} Seiten mit CSP, keine externen Ressourcen.`);
}
