import type { Metadata } from "next";
import Link from "next/link";

// Zeigt nginx mit Status 403, wenn oauth2-proxy die Gruppe für /protect/<gruppe>/ ablehnt.
export const metadata: Metadata = { title: "Kein Zugriff", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <section className="wrap py-32">
      <div className="bar" />
      <h1 className="mt-6 text-[clamp(36px,4.4vw,56px)] font-bold">Kein Zugriff</h1>
      <p className="mt-5 max-w-[620px] text-lg text-ink-2">
        Sie sind angemeldet, Ihr Konto gehört aber nicht zur Gruppe dieses Bereichs. Wenn Sie Zugriff brauchen, wenden
        Sie sich an Ihre Ansprechperson bei H2 invent.
      </p>
      <div className="mt-9 flex flex-wrap gap-3.5">
        {/* Volle Navigation zu oauth2-proxy, kein Client-Routing */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn btn-red" href="/oauth2/sign_out?rd=%2F">
          Mit anderem Konto anmelden
        </a>
        <Link href="/" className="btn btn-line">
          Zur Startseite
        </Link>
      </div>
    </section>
  );
}
