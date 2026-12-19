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
    <section className="wrap py-16 lg:py-20">
      <div className="bar hx-bar" />
      <h1 className="hx-1 mt-6 text-[clamp(32px,3.6vw,48px)] font-bold">Theme-Konfigurator für Meetling</h1>
      <p className="hx-2 mt-4 max-w-[720px] text-lg leading-relaxed text-ink-2">
        Der Assistent fragt die Angaben für Ihr Theme ab: Organisation, Adressen, Farben und Footer. Logos laden Sie
        rechts hoch. Nach dem Absenden prüfen wir alles und melden uns per E-Mail.
      </p>
      <div className="mt-10">
        <ThemeChat />
      </div>
    </section>
  );
}
