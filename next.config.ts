import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Rein statische Ausspielung: nginx liefert den Ordner out/ aus.
  output: "export",
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  // Bilder werden beim Build von scripts/optimize-images.mjs vorbereitet (WebP in mehreren Breiten).
  images: { unoptimized: true },
  experimental: {
    // CSS direkt ins HTML schreiben: ein Request weniger, kein Render-Blocking.
    inlineCss: true,
  },
};

export default nextConfig;
