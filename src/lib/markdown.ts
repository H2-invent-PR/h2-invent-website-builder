import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import type { Root, Element, Text } from "hast";
import { visit } from "unist-util-visit";

export type ImageInfo = { src: string; width?: number; height?: number; srcset?: string; og?: string };
/** Platzhalter für eingebundene Formulare im HTML (wird in ContentBody durch die Formular-Komponente ersetzt) */
export const FORM_PLACEHOLDER = /<div data-form="([a-z0-9-]+)"[^>]*>[\s\S]*?<\/div>/g;
export type TocItem = { id: string; text: string };

export class ContentError extends Error {}

function textOf(node: Element): string {
  let out = "";
  visit(node, "text", (t: Text) => {
    out += t.value;
  });
  return out;
}

/**
 * Überschriften im Markdown an die Seite anpassen: Die Seite setzt die H1, die höchste Ebene im Text wird H2,
 * und jede Ebene folgt ohne Sprung auf die vorherige (z. B. ### / ##### → h2 / h3). Hält die
 * Überschriften-Hierarchie für Suchmaschinen, Screenreader und Sprachmodelle sauber.
 */
export function normalizeHeadings() {
  return (tree: Root) => {
    const stack: [orig: number, level: number][] = [];
    visit(tree, "element", (el: Element) => {
      const m = /^h([1-6])$/.exec(el.tagName);
      if (!m) return;
      const orig = Number(m[1]);
      while (stack.length && stack[stack.length - 1]![0] >= orig) stack.pop();
      const level = Math.min(6, (stack[stack.length - 1]?.[1] ?? 1) + 1);
      stack.push([orig, level]);
      el.tagName = `h${level}`;
    });
  };
}

/** Markdown → HTML. Relative Bilder (./bild.jpg) werden auf den Exportpfad umgeschrieben; fehlende Bilder brechen ab. */
export async function renderMarkdown(
  md: string,
  opts: { file: string; dir: string; images: Record<string, ImageInfo>; forms?: Record<string, { title: string }> },
) {
  const toc: TocItem[] = [];
  const forms: string[] = [];
  const html = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(normalizeHeadings)
    .use(rehypeSlug)
    .use(() => (tree: Root) => {
      // Formular einbinden: ```form mit "id: <id>" (oder nur der ID) → Platzhalter
      visit(tree, "element", (el: Element, index, parent) => {
        if (el.tagName !== "pre" || !parent || index === undefined) return;
        const code = el.children[0];
        if (code?.type !== "element" || code.tagName !== "code") return;
        const cls = code.properties?.className;
        if (!Array.isArray(cls) || !cls.includes("language-form")) return;
        const body = textOf(code).trim();
        const id = (/^id:\s*([^\s#]+)\s*$/m.exec(body)?.[1] ?? body).trim();
        const def = opts.forms?.[id];
        if (!def) throw new ContentError(`${opts.file}: Formular "${id}" nicht gefunden (forms/${id}.yaml)`);
        forms.push(id);
        parent.children[index] = {
          type: "element",
          tagName: "div",
          properties: { dataForm: id, className: ["form-embed"] },
          children: [
            {
              type: "element",
              tagName: "p",
              properties: {},
              children: [{ type: "text", value: `Formular: ${def.title}. Bitte JavaScript aktivieren.` }],
            },
          ],
        };
      });
      visit(tree, "element", (el: Element) => {
        if (el.tagName === "h2" && typeof el.properties?.id === "string")
          toc.push({ id: el.properties.id, text: textOf(el) });
        if (el.tagName === "img" && typeof el.properties?.src === "string") {
          const src = el.properties.src;
          if (/^https?:\/\//.test(src))
            throw new ContentError(`${opts.file}: externe Bilder sind nicht erlaubt (${src})`);
          if (src.startsWith("./")) {
            const key = `${opts.dir}/${src.slice(2)}`;
            const info = opts.images[key];
            if (!info) throw new ContentError(`${opts.file}: Bild fehlt (${src})`);
            el.properties.src = info.src;
            if (info.srcset) {
              el.properties.srcSet = info.srcset;
              el.properties.sizes = "(min-width: 800px) 720px, 100vw";
            }
            el.properties.loading = "lazy";
            el.properties.decoding = "async";
            if (info.width) el.properties.width = info.width;
            if (info.height) el.properties.height = info.height;
          }
          el.properties.loading = "lazy";
          el.properties.decoding = "async";
          if (!el.properties.alt) throw new ContentError(`${opts.file}: Bild ohne Alt-Text (${src})`);
        }
        if (el.tagName === "a" && typeof el.properties?.href === "string" && /^https?:\/\//.test(el.properties.href)) {
          el.properties.rel = ["noopener", "noreferrer"];
        }
      });
    })
    .use(rehypeStringify)
    .process(md);
  const words = md
    .replace(/```[\s\S]*?```/g, "")
    .split(/\s+/)
    .filter(Boolean).length;
  return { html: String(html), toc, forms, readingMinutes: Math.max(1, Math.round(words / 200)) };
}
