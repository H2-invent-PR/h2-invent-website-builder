import { ldJson } from "@/lib/seo";

/** Strukturierte Daten. type=application/ld+json wird nicht ausgeführt und braucht keinen CSP-Hash. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />;
}
