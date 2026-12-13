import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import type { Root, Element, Text } from "hast";
import { visit } from "unist-util-visit";

export type ImageInfo = { src: string; width?: number; height?: number; srcset?: string; og?: string };
export type TocItem = { id: string; text: string };

export class ContentError extends Error {}

function textOf(node: Element): string {
  let out = "";
  visit(node, "text", (t: Text) => {
    out += t.value;
  });
  return out;
}

/** Markdown → HTML. Relative Bilder (./bild.jpg) werden auf den Exportpfad umgeschrieben; fehlende Bilder brechen ab. */
export async function renderMarkdown(
  md: string,
  opts: { file: string; dir: string; images: Record<string, ImageInfo> },
) {
  const toc: TocItem[] = [];
  const html = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(() => (tree: Root) => {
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
  return { html: String(html), toc, readingMinutes: Math.max(1, Math.round(words / 200)) };
}
