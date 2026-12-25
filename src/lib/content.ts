import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { baseSchema, protectExtra, splitExtra, tempExtra, type BaseMeta } from "./schema";
import { ContentError, renderMarkdown, type ImageInfo, type TocItem } from "./markdown";
import type { FormDefinition } from "./forms";
import { RESERVED_PREFIXES, CODE_ROUTES, MOVED_TO_CODE } from "../site.config";

export type Section = "blog" | "tutorials" | "temp" | "protect";

export type Entry = BaseMeta & {
  section: Section;
  slug: string;
  /** Auslieferungspfad mit Slash am Ende, z. B. /blog/csp-header/ */
  href: string;
  file: string;
  html: string;
  toc: TocItem[];
  /** IDs der eingebundenen Formulare */
  forms: string[];
  readingMinutes: number;
  imageInfo?: ImageInfo;
  nav?: boolean;
  footer?: boolean;
  expires?: string;
  noindex: boolean;
  group?: string;
};

export const contentRoot = () => path.resolve(process.env.CONTENT_ROOT ?? path.join(process.cwd(), ".content"));

function formatIssues(file: string, err: z.ZodError): string {
  return err.issues.map((i) => `${file}: Feld "${i.path.join(".") || "(Frontmatter)"}": ${i.message}`).join("\n");
}

/** Geprüfte Formular-Definitionen aus forms/*.yaml (von prepare-content geschrieben) */
export function readForms(root = contentRoot()): Record<string, FormDefinition> {
  const f = path.join(root, "forms.json");
  return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as Record<string, FormDefinition>) : {};
}

function readImages(root: string): Record<string, ImageInfo> {
  const f = path.join(root, "images.json");
  return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as Record<string, ImageInfo>) : {};
}

function listEntries(root: string, section: Section): { file: string; dir: string; slug: string; group?: string }[] {
  const base = path.join(root, section);
  if (!fs.existsSync(base)) return [];
  const out: { file: string; dir: string; slug: string; group?: string }[] = [];
  if (section === "protect") {
    for (const group of fs.readdirSync(base)) {
      const pages = path.join(base, group, "pages");
      if (!fs.existsSync(pages)) continue;
      for (const slug of fs.readdirSync(pages)) {
        const file = path.join(pages, slug, "index.md");
        if (fs.existsSync(file)) out.push({ file, dir: `protect/${group}/pages/${slug}`, slug, group });
      }
    }
    return out;
  }
  for (const slug of fs.readdirSync(base)) {
    const file = path.join(base, slug, "index.md");
    if (fs.existsSync(file)) out.push({ file, dir: `${section}/${slug}`, slug });
  }
  return out;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Lädt und prüft alle Inhalte. Wirft bei jedem Fehler mit Datei- und Feldangabe. */
export async function loadAll(root = contentRoot(), today = new Date().toISOString().slice(0, 10)): Promise<Entry[]> {
  if (!fs.existsSync(root))
    throw new ContentError(`Content-Ordner fehlt: ${root}. Bitte "npm run prepare-content" ausführen.`);
  const images = readImages(root);
  const forms = readForms(root);
  const entries: Entry[] = [];
  const errors: string[] = [];

  for (const section of ["blog", "tutorials", "temp", "protect"] as Section[]) {
    for (const { file, dir, slug, group } of listEntries(root, section)) {
      const rel = path.relative(root, file);
      if (!SLUG.test(slug)) {
        errors.push(`${rel}: Ordnername "${slug}" ist kein gültiger Slug (a-z, 0-9, -)`);
        continue;
      }
      const { data, content } = matter(fs.readFileSync(file, "utf8"));
      let meta: Record<string, unknown>;
      const { base, extra } = splitExtra(
        data,
        section === "temp" ? ["url", "nav", "footer", "expires"] : section === "protect" ? ["robots"] : [],
      );
      const rb = baseSchema.safeParse(base);
      const extraSchema = section === "temp" ? tempExtra : section === "protect" ? protectExtra : null;
      const rx = extraSchema?.safeParse(extra);
      if (!rb.success || (rx && !rx.success)) {
        errors.push(
          [rb.error, rx?.error]
            .filter(Boolean)
            .map((er) => formatIssues(rel, er!))
            .join("\n"),
        );
        continue;
      }
      meta = { ...rb.data, ...(rx?.data ?? {}) };
      const m = meta as BaseMeta & { url?: string; nav?: boolean; footer?: boolean; expires?: string; robots?: string };
      if (m.expires && m.expires < today) continue; // abgelaufene temp-Seite: nicht ausliefern

      let imageInfo: ImageInfo | undefined;
      if (m.image) {
        imageInfo = images[`${dir}/${m.image.slice(2)}`];
        if (!imageInfo) {
          errors.push(`${rel}: Feld "image": Datei ${m.image} fehlt im Ordner`);
          continue;
        }
      }
      try {
        const md = await renderMarkdown(content, { file: rel, dir, images, forms });
        const href =
          section === "temp"
            ? `${m.url}/`
            : section === "protect"
              ? `/protect/${group}/${slug === "start" ? "" : `${slug}/`}`
              : `/${section}/${slug}/`;
        entries.push({
          ...m,
          section,
          slug,
          href,
          file: rel,
          ...md,
          imageInfo,
          noindex: section === "protect",
          group,
        });
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e));
      }
    }
  }

  // Umgezogene Seiten: alter temp-Eintrag wird übersprungen, bis er im Content-Repo gelöscht ist
  const moved = entries.filter((e) => e.section === "temp" && MOVED_TO_CODE.includes(e.href));
  for (const e of moved) entries.splice(entries.indexOf(e), 1);

  // temp-URLs: eindeutig, keine Kollision mit Code-Routen oder reservierten Präfixen
  const seen = new Map<string, string>();
  for (const e of entries.filter((x) => x.section === "temp")) {
    const url = e.href;
    if (RESERVED_PREFIXES.some((p) => url.startsWith(p)))
      errors.push(`${e.file}: Feld "url": ${url} liegt in einem reservierten Bereich`);
    if (CODE_ROUTES.includes(url)) errors.push(`${e.file}: Feld "url": ${url} ist bereits eine Seite der Website`);
    if (seen.has(url)) errors.push(`${e.file}: Feld "url": ${url} ist schon vergeben (${seen.get(url)})`);
    seen.set(url, e.file);
  }
  // related muss auf vorhandene Beiträge zeigen
  const keys = new Set(entries.map((e) => `${e.section}/${e.slug}`));
  for (const e of entries)
    for (const r of e.related ?? []) if (!keys.has(r)) errors.push(`${e.file}: Feld "related": ${r} existiert nicht`);

  if (errors.length) throw new ContentError(`Content ungültig:\n${errors.join("\n")}`);
  return entries.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

let cache: Promise<Entry[]> | undefined;
export function getAll(): Promise<Entry[]> {
  cache ??= loadAll();
  return cache;
}
export async function getSection(section: Section) {
  return (await getAll()).filter((e) => e.section === section);
}
export async function getEntry(section: Section, slug: string) {
  return (await getAll()).find((e) => e.section === section && e.slug === slug);
}
/** Manifest für Navigation, Footer, Sitemap und Suche */
export async function getManifest() {
  return (await getAll()).map(({ href, title, section, nav, footer, expires, noindex, description, date }) => ({
    href,
    title,
    section,
    nav: !!nav,
    footer: !!footer,
    expires,
    noindex,
    description,
    date,
  }));
}
