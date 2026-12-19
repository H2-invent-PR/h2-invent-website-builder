import type { Metadata } from "next";
import { ThemeChat } from "@/components/ThemeChat";

// Nur nach Anmeldung erreichbar (nginx + oauth2-proxy), nicht in Sitemap, Suche oder llms.txt.
export const metadata: Metadata = {
  title: "Theme-Konfigurator für Meetling",
  description:
    "Angaben für ein eigenes Meetling-Theme im Gespräch mit dem Assistenten erfassen und an H2 invent senden.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    // Kompakter Kopf, damit der Chat ohne Scrollen ganz in das Fenster passt
    <section className="wrap py-6 lg:py-8">
      <h1 className="text-[clamp(24px,2.4vw,32px)] font-bold">Theme-Konfigurator für Meetling</h1>
      <p className="mt-2 max-w-[860px] text-[15px] leading-relaxed text-ink-2">
        Der Assistent fragt die Angaben für Ihr Theme ab. Logos laden Sie rechts hoch. Nach dem Absenden prüfen wir
        alles und melden uns per E-Mail.
      </p>
      <div className="mt-5">
        <ThemeChat />
      </div>
    </section>
  );
}
