import { getAll } from "@/lib/content";
import { SITE } from "@/site.config";

export const dynamic = "force-static";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function GET() {
  const items = (await getAll()).filter((e) => e.section === "blog" || e.section === "tutorials");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(SITE.name)}</title><link>${SITE.url}/</link><description>${esc(SITE.description)}</description><language>de</language>
${items
  .map(
    (e) =>
      `<item><title>${esc(e.title)}</title><link>${SITE.url}${e.href}</link><guid>${SITE.url}${e.href}</guid><pubDate>${new Date(`${e.date}T08:00:00Z`).toUTCString()}</pubDate><description>${esc(e.description)}</description></item>`,
  )
  .join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
