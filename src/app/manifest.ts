import type { MetadataRoute } from "next";
import { SITE } from "@/site.config";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.title,
    short_name: SITE.name,
    description: SITE.description,
    lang: "de",
    start_url: "/",
    display: "browser",
    // Werte entsprechen den Tokens --paper und --signal
    // eslint-disable-next-line no-restricted-syntax
    background_color: "#ffffff",
    // eslint-disable-next-line no-restricted-syntax
    theme_color: "#ffffff",
    icons: [
      { src: "/img/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/img/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
