import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IndustryPage } from "@/components/IndustryPage";
import { INDUSTRIES, industry, industryPath } from "@/lib/industries";
import { assetImage, pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const x = industry((await params).slug);
  if (!x) return {};
  return pageMetadata({
    title: x.title,
    description: x.description,
    path: industryPath(x.slug),
    image: assetImage(x.image.name, x.image.alt),
  });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const x = industry((await params).slug);
  if (!x) notFound();
  return <IndustryPage x={x} />;
}
