import type { MetadataRoute } from "next";
import { getManifest, getAll } from "@/lib/content";
import { abs, entryImage } from "@/lib/seo";
import { CODE_ROUTES } from "@/site.config";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const all = await getAll();
  const content = (await getManifest()).filter((m) => !m.noindex && !m.href.startsWith("/protect/"));
  const latest = (section?: string) =>
    all
      .filter((e) => !e.noindex && (!section || e.section === section))
      .map((e) => e.updated ?? e.date)
      .sort()
      .at(-1);
  const codeDates: Record<string, string | undefined> = {
    "/": latest(),
    "/blog/": latest("blog"),
    "/tutorials/": latest("tutorials"),
  };
  return [
    ...CODE_ROUTES.filter((r) => r !== "/suche/").map((r) => ({
      url: abs(r),
      ...(codeDates[r] ? { lastModified: codeDates[r] } : {}),
    })),
    ...content.map((m) => {
      const e = all.find((x) => x.href === m.href);
      return {
        url: abs(m.href),
        lastModified: e?.updated ?? m.date,
        ...(e?.imageInfo?.og ? { images: [entryImage(e).url] } : {}),
      };
    }),
  ];
}
