// Zentrale Bausteine für Metadaten (Open Graph, Twitter, Canonical) und strukturierte Daten (JSON-LD, schema.org).
// Alle URLs in Metadaten und JSON-LD sind absolut und zeigen auf die Produktiv-Domain (SITE.url).
import type { Metadata } from "next";
import manifest from "@/generated/images.json";
import { SITE } from "../site.config";
import type { Entry } from "./content";
import { PEOPLE } from "./people";

type ManifestEntry = { sizes: { src: string; width: number; height: number }[]; og?: string };
const M = manifest as Record<string, ManifestEntry>;

export const abs = (p: string) => (/^https?:\/\//.test(p) ? p : `${SITE.url}${p.startsWith("/") ? "" : "/"}${p}`);

export const ID = {
  org: `${SITE.url}/#organization`,
  website: `${SITE.url}/#website`,
  location: `${SITE.url}/#standort`,
  logo: `${SITE.url}/#logo`,
  page: (path: string) => `${abs(path)}#webpage`,
  crumbs: (path: string) => `${abs(path)}#breadcrumb`,
};

export type SocialImage = { url: string; width: number; height: number; alt: string };

/** Standard-Vorschaubild für Seiten ohne eigenes Bild. */
export function defaultImage(): SocialImage {
  return {
    url: abs(M["hero-rechenzentrum"]?.og ?? "/img/icons/icon-512.png"),
    width: 1200,
    height: 630,
    alt: SITE.title,
  };
}

/** Vorschaubild einer Bilddatei aus assets/images. */
export function assetImage(name: string, alt: string): SocialImage {
  const og = M[name]?.og;
  return og ? { url: abs(og), width: 1200, height: 630, alt } : defaultImage();
}

/** Vorschaubild eines Inhalts (Frontmatter image) oder Standardbild. */
export function entryImage(e: Entry): SocialImage {
  if (e.imageInfo?.og) return { url: abs(e.imageInfo.og), width: 1200, height: 630, alt: e.imageAlt ?? e.title };
  return defaultImage();
}

type PageInput = {
  title?: string;
  /** Titel ohne Vorlage "– H2 invent" (Startseite) */
  absoluteTitle?: boolean;
  description: string;
  path: string;
  image?: SocialImage;
  type?: "website" | "article";
  published?: string;
  modified?: string;
  tags?: readonly string[];
  section?: string;
  authors?: readonly string[];
  noindex?: boolean;
  /** Markdown-Fassung der Seite für Sprachmodelle verlinken (Standard: ja, außer bei noindex) */
  markdown?: boolean;
};

export function pageMetadata(p: PageInput): Metadata {
  const image = p.image ?? defaultImage();
  const url = abs(p.path);
  const title = p.title ?? SITE.title;
  const ogTitle = p.absoluteTitle || !p.title ? title : `${title} – ${SITE.name}`;
  const md = p.markdown ?? !p.noindex;
  return {
    title: p.absoluteTitle ? { absolute: title } : title,
    description: p.description,
    alternates: {
      canonical: p.path,
      languages: { "de-DE": p.path, "x-default": p.path },
      types: {
        "application/rss+xml": [{ url: "/rss.xml", title: `${SITE.name}: Blog und Tutorials` }],
        ...(md ? { "text/markdown": `${p.path}index.md` } : {}),
      },
    },
    robots: p.noindex ? { index: false, follow: false, googleBot: { index: false, follow: false } } : undefined,
    openGraph: {
      type: p.type ?? "website",
      url,
      title: ogTitle,
      description: p.description,
      siteName: SITE.name,
      locale: SITE.locale,
      images: [image],
      ...(p.type === "article"
        ? {
            publishedTime: p.published,
            modifiedTime: p.modified ?? p.published,
            tags: p.tags ? [...p.tags] : undefined,
            section: p.section,
            authors: p.authors ? [...p.authors] : [SITE.legalName],
          }
        : {}),
    },
    twitter: { card: "summary_large_image", title: ogTitle, description: p.description, images: [image] },
  };
}

/** Metadaten für Inhalte aus dem Content-Repo. */
export function entryMetadata(e: Entry): Metadata {
  const article = e.section === "blog" || e.section === "tutorials";
  return pageMetadata({
    title: e.title,
    description: e.description,
    path: e.href,
    image: entryImage(e),
    type: article ? "article" : "website",
    published: e.date,
    modified: e.updated ?? e.date,
    tags: e.tags,
    section: e.category ?? (e.section === "tutorials" ? "Tutorials" : article ? "Blog" : undefined),
    authors: e.author ? [e.author] : undefined,
    noindex: e.noindex,
  });
}

// ---------- JSON-LD ----------

type Node = Record<string, unknown>;

const postalAddress = (): Node => ({
  "@type": "PostalAddress",
  streetAddress: SITE.address.street,
  postalCode: SITE.address.zip,
  addressLocality: SITE.address.city,
  addressRegion: "Baden-Württemberg",
  addressCountry: SITE.address.country,
});

/** Standort für die lokale Suche (LocalBusiness), wie auf der bisherigen Website auf jeder Seite. */
export function localBusinessNode(): Node {
  return {
    "@type": "ProfessionalService",
    "@id": ID.location,
    name: SITE.legalName,
    description: SITE.description,
    url: `${SITE.url}/`,
    image: defaultImage().url,
    telephone: SITE.phoneIntl,
    email: SITE.email,
    address: postalAddress(),
    geo: { "@type": "GeoCoordinates", ...SITE.geo },
    parentOrganization: { "@id": ID.org },
  };
}

export function organizationNode(): Node {
  const logo = M["logo-png:h2-invent"]?.sizes[0];
  return {
    "@type": "Organization",
    "@id": ID.org,
    name: SITE.legalName,
    alternateName: SITE.name,
    url: `${SITE.url}/`,
    description: SITE.description,
    slogan: SITE.slogan,
    logo: {
      "@type": "ImageObject",
      "@id": ID.logo,
      url: abs(logo?.src ?? "/img/icons/icon-512.png"),
      width: logo?.width ?? 512,
      height: logo?.height ?? 512,
      caption: SITE.legalName,
    },
    image: { "@id": ID.logo },
    telephone: SITE.phoneIntl,
    email: SITE.email,
    foundingDate: SITE.foundingYear,
    founder: PEOPLE.map((p) => ({
      "@type": "Person",
      name: p.name,
      jobTitle: p.role,
      worksFor: { "@id": ID.org },
    })),
    address: postalAddress(),
    location: { "@id": ID.location },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: SITE.phoneIntl,
      contactType: "customer support",
      availableLanguage: ["de"],
      areaServed: "DE",
    },
    sameAs: SITE.social.map((s) => s.href),
    memberOf: SITE.memberships.map((m) => ({
      "@type": "Organization",
      name: m.name,
      ...(m.url ? { url: m.url } : {}),
    })),
    knowsAbout: SITE.topics,
  };
}

export function websiteNode(): Node {
  return {
    "@type": "WebSite",
    "@id": ID.website,
    url: `${SITE.url}/`,
    name: SITE.name,
    description: SITE.description,
    inLanguage: "de-DE",
    publisher: { "@id": ID.org },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/suche/?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export type Crumb = { name: string; path: string };

export function breadcrumbNode(path: string, crumbs: Crumb[]): Node {
  return {
    "@type": "BreadcrumbList",
    "@id": ID.crumbs(path),
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path) })),
  };
}

type WebPageInput = {
  path: string;
  name: string;
  description: string;
  type?: string;
  image?: SocialImage;
  crumbs?: Crumb[];
  published?: string;
  modified?: string;
  extra?: Node;
};

export function webPageNode(p: WebPageInput): Node {
  return {
    "@type": p.type ?? "WebPage",
    "@id": ID.page(p.path),
    url: abs(p.path),
    name: p.name,
    description: p.description,
    inLanguage: "de-DE",
    isPartOf: { "@id": ID.website },
    about: { "@id": ID.org },
    ...(p.image ? { primaryImageOfPage: imageObject(p.image) } : {}),
    ...(p.crumbs ? { breadcrumb: { "@id": ID.crumbs(p.path) } } : {}),
    ...(p.published ? { datePublished: p.published, dateModified: p.modified ?? p.published } : {}),
    ...p.extra,
  };
}

export function imageObject(i: SocialImage): Node {
  return { "@type": "ImageObject", url: i.url, width: i.width, height: i.height, caption: i.alt };
}

const strip = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Beitrag (BlogPosting) bzw. Anleitung (TechArticle). */
export function articleNode(e: Entry): Node {
  const image = entryImage(e);
  return {
    "@type": e.section === "tutorials" ? "TechArticle" : "BlogPosting",
    "@id": `${abs(e.href)}#article`,
    headline: e.title,
    description: e.description,
    url: abs(e.href),
    mainEntityOfPage: { "@id": ID.page(e.href) },
    datePublished: e.date,
    dateModified: e.updated ?? e.date,
    inLanguage: "de-DE",
    image: imageObject(image),
    // "H2 invent" als Autor ist die Firma, keine Person
    author: e.author && !/h2 invent/i.test(e.author) ? { "@type": "Person", name: e.author } : { "@id": ID.org },
    publisher: { "@id": ID.org },
    isPartOf: { "@id": ID.website },
    ...(e.category ? { articleSection: e.category } : {}),
    ...(e.tags?.length ? { keywords: e.tags.join(", ") } : {}),
    wordCount: strip(e.html).split(" ").filter(Boolean).length,
    timeRequired: `PT${e.readingMinutes}M`,
  };
}

/** Übersichtsseite mit Liste von Einträgen. */
export function itemListNode(path: string, items: { href: string; title: string }[]): Node {
  return {
    "@type": "ItemList",
    "@id": `${abs(path)}#list`,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: abs(it.href),
      name: it.title,
    })),
  };
}

export function graph(...nodes: Node[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}

/** JSON sicher in <script type="application/ld+json"> einbetten. */
export function ldJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
