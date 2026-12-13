import type { Metadata } from "next";
import { PostCard } from "@/components/PostCard";
import { getSection } from "@/lib/content";

export const metadata: Metadata = {
  title: "Tutorials",
  description:
    "Anleitungen von H2 invent Schritt für Schritt: Keycloak, Meetling, Jitsi, Kubernetes und sichere Webserver einrichten und betreiben.",
  alternates: { canonical: "/tutorials/" },
};

export default async function Page() {
  const items = await getSection("tutorials");
  return (
    <section className="wrap pb-28 pt-16">
      <div className="bar hx-bar" />
      <h1 className="hx-1 mt-6 text-[clamp(36px,4.4vw,56px)] font-bold">Tutorials</h1>
      <div className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-3">
        {items.map((e, i) => (
          <PostCard key={e.href} e={e} i={i % 3} />
        ))}
      </div>
    </section>
  );
}
