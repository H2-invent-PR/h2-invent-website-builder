import type { Metadata } from "next";
import type { Entry } from "./content";
import { SITE } from "../site.config";

export function entryMetadata(e: Entry): Metadata {
  return {
    title: e.title,
    description: e.description,
    alternates: { canonical: e.href },
    robots: e.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      title: e.title,
      description: e.description,
      url: `${SITE.url}${e.href}`,
      publishedTime: e.date,
      images: e.imageInfo
        ? [{ url: e.imageInfo.src, width: e.imageInfo.width, height: e.imageInfo.height, alt: e.imageAlt }]
        : undefined,
    },
  };
}
