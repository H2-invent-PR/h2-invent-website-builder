// Kleiner, sicherer Markdown-Parser für Antworten des KI-Assistenten.
// Erzeugt nur eine Datenstruktur (kein HTML), die Chat.tsx mit React-Elementen ausgibt.
// Unterstützt: Absätze, Zeilenumbrüche, Überschriften, Listen, Codeblöcke, **fett**, __fett__,
// *kursiv*, _kursiv_, `Code`, [Links](…), ~~durchgestrichen~~. HTML in der Antwort bleibt reiner Text.

export type Inline =
  | { t: "text"; v: string }
  | { t: "br" }
  | { t: "b" | "i" | "s"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "a"; href: string; c: Inline[] };

export type Block =
  { t: "p"; c: Inline[] } | { t: "h"; c: Inline[] } | { t: "ul" | "ol"; items: Inline[][] } | { t: "pre"; v: string };

/** Erlaubte Linkziele: eigene Seiten, https, http, mailto, tel. Alles andere wird Text. */
export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^\/(?!\/)/.test(h) || /^#/.test(h)) return h;
  if (/^(https?:|mailto:|tel:)/i.test(h)) return h;
  return null;
}

const INLINE: { re: RegExp; make: (m: RegExpExecArray) => Inline | Inline[] }[] = [
  { re: /^`([^`]+)`/, make: (m: RegExpExecArray): Inline => ({ t: "code", v: m[1]! }) },
  {
    re: /^\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/,
    make: (m: RegExpExecArray): Inline | Inline[] => {
      const href = safeHref(m[2]!);
      const c = parseInline(m[1]!);
      // Unsichere Ziele (z. B. javascript:) werden zu reinem Text
      return href ? { t: "a", href, c } : c;
    },
  },
  {
    re: /^\*\*(?=\S)([\s\S]*?\S)\*\*(?!\*)/,
    make: (m: RegExpExecArray): Inline => ({ t: "b", c: parseInline(m[1]!) }),
  },
  {
    re: /^__(?=\S)([\s\S]*?\S)__(?![A-Za-z0-9ÄÖÜäöüß])/,
    make: (m: RegExpExecArray): Inline => ({ t: "b", c: parseInline(m[1]!) }),
  },
  { re: /^~~(?=\S)([\s\S]*?\S)~~/, make: (m: RegExpExecArray): Inline => ({ t: "s", c: parseInline(m[1]!) }) },
  { re: /^\*(?=[^\s*])([^*]*?[^\s*])\*/, make: (m: RegExpExecArray): Inline => ({ t: "i", c: parseInline(m[1]!) }) },
  {
    re: /^_(?=[^\s_])([^_]*?[^\s_])_(?![A-Za-z0-9ÄÖÜäöüß])/,
    make: (m: RegExpExecArray): Inline => ({ t: "i", c: parseInline(m[1]!) }),
  },
];

/** Inline-Formatierung einer Zeile bzw. eines Absatzes. */
export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push({ t: "text", v: text });
    text = "";
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i]!;
    if (ch === "\n") {
      flush();
      out.push({ t: "br" });
      i++;
      continue;
    }
    // Unterstrich mitten im Wort (snake_case) ist keine Formatierung
    const prev = i > 0 ? src[i - 1]! : " ";
    if ("`[*_~".includes(ch) && !(ch === "_" && /[A-Za-z0-9ÄÖÜäöüß]/.test(prev))) {
      const rest = src.slice(i);
      const hit = INLINE.map((r) => ({ r, m: r.re.exec(rest) })).find((x) => x.m);
      if (hit?.m) {
        flush();
        const made = hit.r.make(hit.m);
        if (Array.isArray(made)) out.push(...made);
        else out.push(made);
        i += hit.m[0].length;
        continue;
      }
    }
    if (ch === "\\" && i + 1 < src.length && /[\\`*_[\]()#~>-]/.test(src[i + 1]!)) {
      text += src[i + 1];
      i += 2;
      continue;
    }
    text += ch;
    i++;
  }
  flush();
  return out;
}

const LIST_UL = /^\s*[-*+•]\s+(.*)$/;
const LIST_OL = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const FENCE = /^\s*(```|~~~)/;

/** Zerlegt eine Antwort in Blöcke. */
export function parseChatMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) blocks.push({ t: "p", c: parseInline(para.join("\n")) });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (FENCE.test(line)) {
      flushPara();
      const code: string[] = [];
      for (i++; i < lines.length && !FENCE.test(lines[i]!); i++) code.push(lines[i]!);
      blocks.push({ t: "pre", v: code.join("\n") });
      continue;
    }
    if (!line.trim() || RULE.test(line)) {
      flushPara();
      continue;
    }
    const h = HEADING.exec(line);
    if (h) {
      flushPara();
      blocks.push({ t: "h", c: parseInline(h[1]!) });
      continue;
    }
    const kind = LIST_UL.test(line) ? "ul" : LIST_OL.test(line) ? "ol" : null;
    if (kind) {
      flushPara();
      const re = kind === "ul" ? LIST_UL : LIST_OL;
      const items: Inline[][] = [];
      while (i < lines.length && re.test(lines[i]!)) {
        let item = re.exec(lines[i]!)![1]!;
        // eingerückte Folgezeilen gehören zum Punkt
        while (
          i + 1 < lines.length &&
          /^\s{2,}\S/.test(lines[i + 1]!) &&
          !LIST_UL.test(lines[i + 1]!) &&
          !LIST_OL.test(lines[i + 1]!)
        ) {
          item += "\n" + lines[++i]!.trim();
        }
        items.push(parseInline(item));
        i++;
      }
      i--;
      blocks.push({ t: kind, items });
      continue;
    }
    // Zitat: Markierung entfernen, Text als Absatz
    para.push(line.replace(/^\s*>\s?/, ""));
  }
  flushPara();
  return blocks;
}
