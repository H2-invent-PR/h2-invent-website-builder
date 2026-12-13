import type { MetadataRoute } from "next";
import { getManifest } from "@/lib/content";
import { CODE_ROUTES, SITE } from "@/site.config";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = (await getManifest()).filter((m) => !m.noindex && !m.href.startsWith("/protect/"));
  return [
    ...CODE_ROUTES.filter((r) => r !== "/suche/").map((r) => ({ url: `${SITE.url}${r}` })),
    ...content.map((m) => ({ url: `${SITE.url}${m.href}`, lastModified: m.date })),
  ];
}
