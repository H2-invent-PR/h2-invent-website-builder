import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SolutionPage } from "@/components/SolutionPage";
import { assetImage, pageMetadata } from "@/lib/seo";
import { SOLUTIONS, solution, solutionPath } from "@/lib/solutions";
import { getAll } from "@/lib/content";
import { guidesFor } from "@/lib/guides";

export const dynamicParams = false;

export function generateStaticParams() {
  return SOLUTIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = solution((await params).slug);
  if (!s) return {};
  return pageMetadata({
    title: s.title,
    description: s.description,
    path: solutionPath(s.slug),
    image: assetImage(s.image.name, s.image.alt),
  });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const s = solution((await params).slug);
  if (!s) notFound();
  const guides = guidesFor(await getAll(), s.guideTags);
  return <SolutionPage s={s} guides={guides} />;
}
