import { notFound } from "next/navigation";
import { getSection } from "@/lib/content";
import { entryMetadata } from "@/lib/pages";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, graph, webPageNode, type Crumb } from "@/lib/seo";

// Passender schema.org-Typ für bekannte Seiten
const PAGE_TYPES: Record<string, string> = {
  "/ueber-uns/": "AboutPage",
  "/kontakt/": "ContactPage",
  "/faq/": "CollectionPage",
  "/faq/matrix-und-element/": "CollectionPage",
  "/produkte/": "CollectionPage",
  "/dienstleistungen/": "CollectionPage",
};

// temp-Seiten (Impressum, Datenschutz, Aktionen): Pfad kommt aus dem Frontmatter-Feld url
export const dynamicParams = false;
const segs = (href: string) => href.split("/").filter(Boolean);

export async function generateStaticParams() {
  return (await getSection("temp")).map((e) => ({ temp: segs(e.href) }));
}
async function find(temp: string[]) {
  return (await getSection("temp")).find((e) => segs(e.href).join("/") === temp.join("/"));
}
export async function generateMetadata({ params }: { params: Promise<{ temp: string[] }> }) {
  const e = await find((await params).temp);
  return e ? entryMetadata(e) : {};
}
export default async function Page({ params }: { params: Promise<{ temp: string[] }> }) {
  const e = await find((await params).temp);
  if (!e) notFound();
  const all = await getSection("temp");
  // Brotkrumen aus den Pfadsegmenten, z. B. Start > Dienstleistungen > Keycloak
  const parts = segs(e.href);
  const crumbs: Crumb[] = [{ name: "Start", path: "/" }];
  for (let i = 1; i < parts.length; i++) {
    const href = `/${parts.slice(0, i).join("/")}/`;
    const parent = all.find((x) => x.href === href);
    if (parent) crumbs.push({ name: parent.title, path: href });
  }
  crumbs.push({ name: e.title, path: e.href });
  return (
    <article className="wrap pb-28 pt-16">
      <JsonLd
        data={graph(
          webPageNode({
            path: e.href,
            name: e.title,
            description: e.description,
            type: PAGE_TYPES[e.href] ?? "WebPage",
            crumbs,
            modified: e.updated ?? e.date,
          }),
          breadcrumbNode(e.href, crumbs),
        )}
      />
      <div className="bar hx-bar" />
      <h1 className="hx-1 mt-6 text-[clamp(34px,4.4vw,52px)] font-bold">{e.title}</h1>
      <div className="prose-h2 mt-10 max-w-[760px]" dangerouslySetInnerHTML={{ __html: e.html }} />
    </article>
  );
}
