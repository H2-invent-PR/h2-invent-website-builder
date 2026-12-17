import type { Metadata } from "next";
import { PostCard } from "@/components/PostCard";
import { getSection } from "@/lib/content";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbNode, graph, itemListNode, pageMetadata, webPageNode } from "@/lib/seo";

const DESCRIPTION =
  "Anleitungen von H2 invent Schritt für Schritt: Keycloak, Meetling, Jitsi, Kubernetes und sichere Webserver einrichten und betreiben.";

export const metadata: Metadata = pageMetadata({ title: "Tutorials", description: DESCRIPTION, path: "/tutorials/" });

export default async function Page() {
  const items = await getSection("tutorials");
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Tutorials", path: "/tutorials/" },
  ];
  return (
    <section className="wrap pb-28 pt-16">
      <JsonLd
        data={graph(
          webPageNode({
            path: "/tutorials/",
            name: "Tutorials",
            description: DESCRIPTION,
            type: "CollectionPage",
            crumbs,
            extra: { mainEntity: { "@id": `${abs("/tutorials/")}#list` } },
          }),
          itemListNode("/tutorials/", items),
          breadcrumbNode("/tutorials/", crumbs),
        )}
      />
      <div className="bar hx-bar" />
      <h1 className="hx-1 mt-6 text-[clamp(36px,4.4vw,56px)] font-bold">Tutorials</h1>
      <div className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-3">
        {items.map((e, i) => (
          <PostCard key={e.href} e={e} i={i % 3} heading="h2" />
        ))}
      </div>
    </section>
  );
}
