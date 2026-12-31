import type { Metadata } from "next";
import { PostCard } from "@/components/PostCard";
import { getSection } from "@/lib/content";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbNode, graph, itemListNode, pageMetadata, webPageNode } from "@/lib/seo";

const DESCRIPTION =
  "Neuigkeiten, Releases und Fachbeiträge von H2 invent zu Videokonferenz, Open Source, IT-Sicherheit und dem Betrieb souveräner Plattformen.";

export const metadata: Metadata = pageMetadata({
  title: "Blog – Open Source, Videokonferenz und IT-Sicherheit",
  description: DESCRIPTION,
  path: "/blog/",
});

export default async function Page() {
  const items = await getSection("blog");
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Blog", path: "/blog/" },
  ];
  return (
    <section className="wrap pb-28 pt-16">
      <JsonLd
        data={graph(
          webPageNode({
            path: "/blog/",
            name: "Blog – Open Source, Videokonferenz und IT-Sicherheit",
            description: DESCRIPTION,
            type: "CollectionPage",
            crumbs,
            extra: { mainEntity: { "@id": `${abs("/blog/")}#list` } },
          }),
          itemListNode("/blog/", items),
          breadcrumbNode("/blog/", crumbs),
        )}
      />
      <div className="bar hx-bar" />
      <h1 className="hx-1 mt-6 text-[clamp(36px,4.4vw,56px)] font-bold">Blog</h1>
      <p className="hx-2 mt-5 max-w-[760px] text-xl leading-relaxed text-ink-2">{DESCRIPTION}</p>
      <div className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-3">
        {items.map((e, i) => (
          <PostCard key={e.href} e={e} i={i % 3} heading="h2" />
        ))}
      </div>
    </section>
  );
}
