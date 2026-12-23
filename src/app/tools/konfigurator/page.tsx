import type { Metadata } from "next";
import { ThemeForm } from "@/components/ThemeForm";

// Nur nach Anmeldung erreichbar (nginx + oauth2-proxy), nicht in Sitemap, Suche oder llms.txt.
export const metadata: Metadata = {
  title: "Theme-Konfigurator für Meetling",
  description:
    "Angaben und Logos für ein eigenes Meetling-Theme im Formular erfassen, mit Vorschau prüfen und an H2 invent senden.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <section className="wrap py-10 lg:py-14">
      <h1 className="text-[clamp(28px,3vw,40px)] font-bold">Theme-Konfigurator für Meetling</h1>
      <p className="mt-3 max-w-[760px] text-lg leading-relaxed text-ink-2">
        Füllen Sie die Angaben für Ihr Theme aus und laden Sie Ihre Logos hoch. Rechts sehen Sie eine Vorschau. Nach dem
        Senden prüfen wir alles und melden uns per E-Mail.
      </p>
      <div className="mt-10">
        <ThemeForm />
      </div>
    </section>
  );
}
