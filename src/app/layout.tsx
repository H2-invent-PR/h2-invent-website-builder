import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CookieBanner } from "@/components/CookieBanner";
import { ChatWidget } from "@/components/Chat";
import { Reveal } from "@/components/Reveal";
import { getManifest } from "@/lib/content";
import { SITE } from "@/site.config";
import { JsonLd } from "@/components/JsonLd";
import { defaultImage, graph, localBusinessNode, organizationNode, websiteNode } from "@/lib/seo";

// Schriften liegen im Repo (src/fonts) und werden vom eigenen Server ausgeliefert. Keine externen Font-Dienste.
const montserrat = localFont({
  src: "../fonts/montserrat-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-montserrat",
  display: "swap",
  preload: true,
  fallback: ["Arial", "sans-serif"],
});
const roboto = localFont({
  src: "../fonts/roboto-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-roboto",
  display: "swap",
  preload: true,
  fallback: ["Arial", "sans-serif"],
});

export const metadata: Metadata = {
  // Nur seitenunabhängige Werte: Canonical, og:url usw. setzt jede Seite selbst über pageMetadata()
  description: SITE.description,
  openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale, images: [defaultImage()] },
  twitter: { card: "summary_large_image", images: [defaultImage()] },
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: `${SITE.name}: Blog und Tutorials` }] } },
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s – ${SITE.name}` },
  applicationName: SITE.name,
  authors: [{ name: SITE.legalName, url: `${SITE.url}/` }],
  creator: SITE.legalName,
  publisher: SITE.legalName,
  category: "technology",
  formatDetection: { telephone: false, email: false, address: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/img/icons/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/img/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
};

// Meta-Tag theme-color braucht einen Literalwert; entspricht --paper
// eslint-disable-next-line no-restricted-syntax
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const footer = (await getManifest()).filter((m) => m.footer).map((m) => ({ href: m.href, title: m.title }));
  return (
    <html lang="de" className={`${montserrat.variable} ${roboto.variable}`}>
      <head>
        {/* Markiert, dass JavaScript läuft: erst dann werden Elemente für das Einblenden versteckt. Hash steht in der CSP. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <JsonLd data={graph(organizationNode(), localBusinessNode(), websiteNode())} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-paper focus:p-3"
        >
          Zum Inhalt springen
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer links={footer} />
        <CookieBanner />
        <ChatWidget />
        <Reveal />
      </body>
    </html>
  );
}
