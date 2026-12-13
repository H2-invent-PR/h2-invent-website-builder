import { notFound } from "next/navigation";
import { Article } from "@/components/Article";
import { getAll, getEntry, getSection } from "@/lib/content";
import { entryMetadata } from "@/lib/pages";

export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getSection("tutorials")).map((e) => ({ slug: e.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const e = await getEntry("tutorials", (await params).slug);
  return e ? entryMetadata(e) : {};
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const e = await getEntry("tutorials", (await params).slug);
  if (!e) notFound();
  const all = await getAll();
  const related = (e.related ?? []).map((r) => all.find((x) => `${x.section}/${x.slug}` === r)).filter((x) => !!x);
  return (
    <Article
      e={e}
      related={related}
      crumbs={[
        { href: "/", label: "Start" },
        { href: "/tutorials/", label: "Tutorials" },
      ]}
    />
  );
}
