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
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s – ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { type: "website", locale: SITE.locale, siteName: SITE.name },
  twitter: { card: "summary_large_image" },
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
  icons: { icon: "/favicon.svg" },
};

// Meta-Tag theme-color braucht einen Literalwert; entspricht --paper
// eslint-disable-next-line no-restricted-syntax
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const footer = (await getManifest()).filter((m) => m.footer).map((m) => ({ href: m.href, title: m.title }));
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.legalName,
    url: SITE.url,
    logo: `${SITE.url}/img/logos/h2-invent.webp`,
    telephone: SITE.phoneIntl,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.street,
      postalCode: SITE.address.zip,
      addressLocality: SITE.address.city,
      addressCountry: SITE.address.country,
    },
  };
  return (
    <html lang="de" className={`${montserrat.variable} ${roboto.variable}`}>
      <head>
        {/* Markiert, dass JavaScript läuft: erst dann werden Elemente für das Einblenden versteckt. Hash steht in der CSP. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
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
