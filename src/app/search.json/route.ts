import { getAll } from "@/lib/content";

export const dynamic = "force-static";

// Suchindex aller öffentlichen Seiten (ohne /protect)
export async function GET() {
  const strip = (h: string) =>
    h
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const items = (await getAll())
    .filter((e) => !e.noindex)
    .map((e) => ({
      href: e.href,
      title: e.title,
      description: e.description,
      section: e.section as string,
      text: strip(e.html).slice(0, 4000),
    }));
  items.push(
    {
      href: "/loesungen/meetling/",
      title: "Meetling",
      description: "Videokonferenzen, die vertraulich bleiben",
      section: "seite",
      text: "Meetling Videokonferenz Transkription Ende-zu-Ende-Verschlüsselung Secure-Document-Share Livekit Keycloak Chrome-Extension",
    },
    {
      href: "/",
      title: "Startseite",
      description: "Sichere Kommunikation unter Ihrer Kontrolle",
      section: "seite",
      text: "Element Messenger Nextcloud Keycloak Hardened Kubernetes Behörden Kommunen Bildung Gesundheitswesen Mittelstand",
    },
  );
  return Response.json(items);
}
