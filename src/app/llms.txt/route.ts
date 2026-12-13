import { getAll } from "@/lib/content";
import { PRODUCTS, SERVICES, SITE } from "@/site.config";

export const dynamic = "force-static";

// llms.txt nach https://llmstxt.org: Kurzbeschreibung und Links auf die Markdown-Fassungen
export async function GET() {
  const all = (await getAll()).filter((e) => !e.noindex);
  const list = (section: string) =>
    all
      .filter((e) => e.section === section)
      .map((e) => `- [${e.title}](${SITE.url}${e.href}index.md): ${e.description}`)
      .join("\n");
  const body = `# ${SITE.legalName}

> ${SITE.description}

## Produkte
${PRODUCTS.map((p) => `- [${p.name}](${p.href.startsWith("http") ? p.href : SITE.url + p.href}): ${p.teaser}`).join("\n")}

## Dienstleistungen
${SERVICES.map((s) => `- ${s.name}: ${s.teaser}`).join("\n")}

## Blog
${list("blog")}

## Tutorials
${list("tutorials")}

## Rechtliches
${list("temp")}
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
