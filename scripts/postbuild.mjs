// Nach "next build":
// 1. Je HTML-Seite eine strenge CSP als <meta> einsetzen: script-src nur 'self' + SHA-256 der Inline-Skripte dieser Seite.
// 2. Markdown-Fassungen der Inhalte für LLMs nach out/<pfad>/index.md kopieren.
// 3. Build abbrechen, wenn eine Seite Skripte, Styles, Fonts oder Bilder von fremden Hosts lädt.
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { exportForLlms } from "./llm-export.mjs";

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

/** Interne Links und Ressourcen, deren Ziel im Export fehlt. /protect und /oauth2 liegen hinter dem Proxy. */
export async function findBrokenLinks(out, siteUrl = "https://h2-invent.com") {
  const errors = [];
  const exists = async (p) => {
    const clean = decodeURIComponent(p.split("#")[0].split("?")[0]);
    const f = path.join(out, clean);
    if (!f.startsWith(out)) return false;
    for (const c of [f, path.join(f, "index.html"), `${f}.html`]) {
      try {
        if ((await fs.stat(c)).isFile()) return true;
      } catch {
        /* weiter */
      }
    }
    return false;
  };
  const SKIP = /^\/(oauth2\/|api\/)/;
  for await (const f of walk(out)) {
    if (!f.endsWith(".html") || f.endsWith("404.html")) continue;
    const html = await fs.readFile(f, "utf8");
    for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      let u = m[1].replace(/&amp;/g, "&");
      if (u.startsWith(`${siteUrl}/`)) u = u.slice(siteUrl.length);
      if (!u.startsWith("/") || u.startsWith("//") || SKIP.test(u)) continue;
      if (!(await exists(u))) errors.push(`${path.relative(out, f)}: Link auf ${u} führt ins Leere`);
    }
  }
  return [...new Set(errors)];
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
  // Markdown-Fassungen und llms-full.txt (ohne geschützten Bereich)
  const siteUrl = (process.env.SITE_URL ?? "https://h2-invent.com").replace(/\/$/, "");
  const { pages: mdPages } = await exportForLlms({ out: OUT, content: CONTENT, siteUrl });
  // Tote interne Links (z. B. auf umbenannte Blogbeiträge) brechen den Build ab.
  // Mit content-sample (Fork, CONTENT_REPO nicht gesetzt) fehlen die Content-Seiten, auf die
  // Menü und Footer verlinken: dann nur warnen.
  const broken = await findBrokenLinks(OUT, siteUrl);
  const source = await fs.readFile(path.join(CONTENT, "source.txt"), "utf8").catch(() => "");
  if (source.trim() === "content-sample") {
    if (broken.length)
      console.warn(
        `Warnung (content-sample): ${broken.length} Links ohne Ziel, z. B.\n${broken.slice(0, 5).join("\n")}`,
      );
  } else errors.push(...broken);
  if (errors.length) {
    console.error(`Build abgebrochen:\n${errors.join("\n")}`);
    process.exit(1);
  }
  console.log(
    `Nachbearbeitung fertig: ${pages} Seiten mit CSP, ${mdPages.length} Markdown-Fassungen, keine externen Ressourcen${source.trim() === "content-sample" ? "" : ", keine toten Links"}.`,
  );
}
