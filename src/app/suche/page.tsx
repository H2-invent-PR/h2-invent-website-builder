import type { Metadata } from "next";
import { SearchClient } from "@/components/SearchClient";

export const metadata: Metadata = {
  title: "Suche",
  description: "Volltextsuche über alle Blogbeiträge, Tutorials und Seiten von H2 invent.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/suche/" },
};

export default function Page() {
  return (
    <section className="wrap min-h-[60vh] pb-28 pt-16">
      <div className="bar" />
      <h1 className="mt-6 text-[clamp(36px,4.4vw,56px)] font-bold">Suche</h1>
      <SearchClient />
    </section>
  );
}
