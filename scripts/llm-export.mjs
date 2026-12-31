// Markdown-Fassungen aller öffentlichen Seiten für Sprachmodelle und llms-full.txt.
// - Inhalte aus dem Content-Repo: Original-Markdown mit Kopfdaten, Bilder und interne Links als absolute URLs
// - Seiten aus Code (Startseite, Meetling, Übersichten): aus dem fertigen HTML (<main>) umgewandelt
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import TurndownService from "turndown";

const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : d ? String(d) : undefined);

/** Interne Links und Bilder absolut machen, damit das Markdown außerhalb der Website funktioniert. */
export function absolutize(md, { siteUrl, dir, images }) {
  return md
    .replace(
      /(!\[[^\]]*\]\()(\.\/)?([^)\s/:]+\.(?:png|jpe?g|webp|gif|svg))(\s+"[^"]*")?\)/gi,
      (m, pre, _dot, file, title = "") => {
        const info = images[`${dir}/${file}`];
        return info ? `${pre}${siteUrl}${info.src}${title})` : m;
      },
    )
    .replace(/(\]\()\/(?!\/)/g, `$1${siteUrl}/`);
}

/** Kopfdaten einer Seite als Markdown. */
export function header({ title, description, url, published, updated, category, tags, author }) {
  const lines = [`# ${title}`, "", `> ${description}`, "", `- Adresse: ${url}`];
  if (published) lines.push(`- Veröffentlicht: ${published}`);
  if (updated && updated !== published) lines.push(`- Aktualisiert: ${updated}`);
  if (category) lines.push(`- Kategorie: ${category}`);
  if (tags?.length) lines.push(`- Schlagwörter: ${tags.join(", ")}`);
  if (author && !/h2 invent/i.test(author)) lines.push(`- Autor: ${author}`);
  lines.push("- Herausgeber: H2 invent GmbH, Lörrach");
  return lines.join("\n");
}

/** Markdown-Datei aus dem Content-Repo in die ausgelieferte Fassung umwandeln. */
export function contentToMarkdown(raw, { href, dir, images, siteUrl, forms = {} }) {
  const { data, content } = matter(raw);
  const head = header({
    title: data.title,
    description: data.description,
    url: `${siteUrl}${href}`,
    published: ymd(data.date),
    updated: ymd(data.updated),
    category: data.category,
    tags: data.tags,
    author: data.author,
  });
  let body = absolutize(content.trim(), { siteUrl, dir, images });
  // Eingebundene Formulare: nur ein Hinweis, keine Felder
  body = body.replace(/^```form\n([\s\S]*?)\n```$/gm, (_m, inner) => {
    const id = (/^id:\s*(\S+)\s*$/m.exec(inner)?.[1] ?? inner).trim();
    const title = forms[id]?.title ?? "Formular";
    return `Formular „${title}“: online ausfüllen unter ${siteUrl}${href} (Anmeldung erforderlich).`;
  });
  if (data.image && images[`${dir}/${String(data.image).replace(/^\.\//, "")}`]) {
    const img = images[`${dir}/${String(data.image).replace(/^\.\//, "")}`];
    body = `![${data.imageAlt ?? ""}](${siteUrl}${img.src})\n\n${body}`;
  }
  return { data, md: `${head}\n\n${body}\n` };
}

function turndown(siteUrl) {
  const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
  // Dekoration, Bedienelemente ohne Inhalt und Doppelungen weglassen
  td.remove((node) => {
    const el = /** @type {Element} */ (node);
    if (!el.getAttribute) return false;
    return (
      ["svg", "script", "style", "form", "noscript", "template", "aside"].includes(el.nodeName.toLowerCase()) ||
      el.getAttribute("aria-hidden") === "true" ||
      el.hasAttribute("data-llm-skip") ||
      /(^|\s)(more|btn)(\s|$)/.test(el.getAttribute("class") ?? "") ||
      (el.nodeName === "NAV" && el.getAttribute("aria-label") === "Brotkrumen")
    );
  });
  td.addRule("absoluteLinks", {
    filter: (node) => node.nodeName === "A" && !!node.getAttribute("href"),
    replacement: (content, node) => {
      const el = /** @type {Element} */ (node);
      const href = el.getAttribute("href") ?? "";
      const url = href.startsWith("/") ? siteUrl + href : href;
      const anchor = href.startsWith("#") || href.startsWith("/#");
      if (href.startsWith("tel:")) return content.replace(/\s+/g, " ").trim();
      // Karten (Link um Überschrift, Bild, Text): Inhalt als Block, Link darunter, Bilder weglassen
      if (el.querySelector("h2, h3, h4, p, img")) {
        const block = content
          .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
        if (!block) return "";
        return anchor ? `\n\n${block}\n\n` : `\n\n${block}\n\nLink: ${url}\n\n`;
      }
      // Sprungmarken innerhalb der Seite (z. B. Schaltfläche "Beratung anfragen") tragen keinen Inhalt
      if (anchor) return "";
      const text = content.replace(/\s+/g, " ").trim();
      return text ? `[${text}](${url})` : "";
    },
  });
  // Definitionslisten (Eckdaten) als Liste "- **Begriff**: Wert"
  td.addRule("dl", { filter: "dl", replacement: (c) => `\n\n${c.trim()}\n\n` });
  td.addRule("dt", { filter: "dt", replacement: (c) => `- **${c.replace(/\s+/g, " ").trim()}**: ` });
  td.addRule("dd", { filter: "dd", replacement: (c) => `${c.replace(/\s+/g, " ").trim()}\n` });
  // Logo-Laufband als Textliste
  td.addRule("logoTrack", {
    filter: (node) => /(^|\s)track(\s|$)/.test(/** @type {Element} */ (node).getAttribute?.("class") ?? ""),
    replacement: (_c, node) => {
      const names = Array.from(/** @type {Element} */ (node).getElementsByTagName("img"))
        .map((i) => i.getAttribute("alt"))
        .filter(Boolean);
      return names.length ? `\n\nKunden und Mitgliedschaften: ${names.join(", ")}\n\n` : "";
    },
  });
  td.addRule("absoluteImages", {
    filter: "img",
    replacement: (_c, node) => {
      const el = /** @type {Element} */ (node);
      const alt = el.getAttribute("alt") ?? "";
      if (!alt) return "";
      const src = el.getAttribute("src") ?? "";
      return `![${alt}](${src.startsWith("/") ? siteUrl + src : src})`;
    },
  });
  return td;
}

/** Fertige HTML-Seite (aus dem Export) in Markdown umwandeln. */
export function htmlToMarkdown(html, { siteUrl, href }) {
  const title = (html.match(/<title>([^<]*)<\/title>/) ?? [])[1] ?? "";
  const description = (html.match(/<meta name="description" content="([^"]*)"/) ?? [])[1] ?? "";
  const main = (html.match(/<main[^>]*>([\s\S]*)<\/main>/) ?? [])[1] ?? "";
  const decode = (s) =>
    s
      .replace(/&quot;/g, '"')
      .replace(/&#x27;|&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      // zuletzt, sonst würde aus "&amp;lt;" fälschlich "<"
      .replace(/&amp;/g, "&");
  // Hintergrund nur für Sprachmodelle (<template data-llm-context>), auf der Seite unsichtbar
  const context = [...main.matchAll(/<template data-llm-context[^>]*>([\s\S]*?)<\/template>/g)]
    .map((m) => m[1])
    .join("");
  let body = turndown(siteUrl)
    .turndown(main)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (context) body += `\n\n## Hintergrund\n\n${turndown(siteUrl).turndown(context).trim()}`;
  return `${header({ title: decode(title), description: decode(description), url: `${siteUrl}${href}` })}\n\n${body}\n`;
}

async function* walk(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

/** Reihenfolge in llms-full.txt: Startseite, Produkte, Seiten, Blog, Tutorials. Rechtstexte nur in llms.txt. */
const FULL_EXCLUDE = /^\/(agb[^/]*|datenschutz|impressum)\/$/;
function rank(href) {
  if (href === "/") return 0;
  if (href.startsWith("/loesungen/") || href.startsWith("/produkte/")) return 1;
  if (href.startsWith("/dienstleistungen/")) return 2;
  if (href.startsWith("/blog/")) return 4;
  if (href.startsWith("/tutorials/")) return 5;
  return 3;
}

/**
 * Schreibt <out>/<pfad>/index.md für jede öffentliche Seite und <out>/llms-full.txt.
 * @returns {Promise<{ pages: string[] }>}
 */
export async function exportForLlms({ out, content, siteUrl }) {
  const images = JSON.parse(await fs.readFile(path.join(content, "images.json"), "utf8").catch(() => "{}"));
  const forms = JSON.parse(await fs.readFile(path.join(content, "forms.json"), "utf8").catch(() => "{}"));
  const docs = new Map();

  // 1. Inhalte aus dem Content-Repo
  for (const section of ["blog", "tutorials", "temp"]) {
    const base = path.join(content, section);
    let dirs = [];
    try {
      dirs = await fs.readdir(base);
    } catch {
      continue;
    }
    for (const slug of dirs) {
      const file = path.join(base, slug, "index.md");
      let raw;
      try {
        raw = await fs.readFile(file, "utf8");
      } catch {
        continue;
      }
      const { data } = matter(raw);
      const href = section === "temp" ? `${String(data.url).replace(/\/$/, "")}/` : `/${section}/${slug}/`;
      // nur Seiten, die auch gebaut wurden (abgelaufene temp-Seiten fehlen im Export)
      try {
        await fs.access(path.join(out, href, "index.html"));
      } catch {
        continue;
      }
      const { md } = contentToMarkdown(raw, { href, dir: `${section}/${slug}`, images, siteUrl, forms });
      docs.set(href, md);
    }
  }

  // 2. Seiten aus Code
  for await (const f of walk(out)) {
    if (!f.endsWith("index.html")) continue;
    const href = `/${path.relative(out, path.dirname(f)).split(path.sep).join("/")}/`.replace(/^\/\/$/, "/");
    if (docs.has(href) || /^\/(protect|suche|tools|_not-found|404)\//.test(href)) continue;
    docs.set(href, htmlToMarkdown(await fs.readFile(f, "utf8"), { siteUrl, href }));
  }

  for (const [href, md] of docs) {
    const target = path.join(out, href, "index.md");
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, md);
  }

  const ordered = [...docs.keys()]
    .filter((h) => !FULL_EXCLUDE.test(h))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const full = [
    `# H2 invent GmbH – alle Inhalte von ${siteUrl.replace(/^https?:\/\//, "")}`,
    "",
    `> Volltext aller öffentlichen Seiten als Markdown, erzeugt beim Build. Kurzfassung: ${siteUrl}/llms.txt`,
    "",
    ...ordered.flatMap((h) => ["---", "", docs.get(h).trim(), ""]),
  ].join("\n");
  await fs.writeFile(path.join(out, "llms-full.txt"), full);
  return { pages: [...docs.keys()] };
}
