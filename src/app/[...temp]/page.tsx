import { notFound } from "next/navigation";
import { getSection } from "@/lib/content";
import { entryMetadata } from "@/lib/pages";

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
  return (
    <article className="wrap pb-28 pt-16">
      <div className="bar hx-bar" />
      <h1 className="hx-1 mt-6 text-[clamp(34px,4.4vw,52px)] font-bold">{e.title}</h1>
      <div className="prose-h2 mt-10 max-w-[760px]" dangerouslySetInnerHTML={{ __html: e.html }} />
    </article>
  );
}
