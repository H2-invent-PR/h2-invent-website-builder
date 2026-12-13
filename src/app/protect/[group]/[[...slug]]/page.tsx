import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSection } from "@/lib/content";

// Geschützter Bereich: statisch im Export, Zugriff prüft ausschließlich der oauth2-proxy vor nginx.
export const dynamicParams = false;
export const metadata: Metadata = { robots: { index: false, follow: false } };

export async function generateStaticParams() {
  return (await getSection("protect")).map((e) => ({ group: e.group!, slug: e.slug === "start" ? [] : [e.slug] }));
}
export default async function Page({ params }: { params: Promise<{ group: string; slug?: string[] }> }) {
  const { group, slug } = await params;
  const e = (await getSection("protect")).find((x) => x.group === group && x.slug === (slug?.[0] ?? "start"));
  if (!e) notFound();
  return (
    <>
      <div className="bg-tint">
        <p className="wrap py-3 text-[15px]">Geschützter Bereich für die Gruppe „{group}“. Anmeldung über Keycloak.</p>
      </div>
      <article className="wrap pb-28 pt-16">
        <div className="bar" />
        <h1 className="mt-6 text-[clamp(34px,4.4vw,52px)] font-bold">{e.title}</h1>
        <p className="mt-5 max-w-[720px] text-lg text-ink-2">{e.description}</p>
        <div className="prose-h2 mt-10 max-w-[760px]" dangerouslySetInnerHTML={{ __html: e.html }} />
      </article>
    </>
  );
}
