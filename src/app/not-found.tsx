import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap py-32">
      <div className="bar" />
      <h1 className="mt-6 text-[clamp(36px,4.4vw,56px)] font-bold">Seite nicht gefunden</h1>
      <p className="mt-5 max-w-[560px] text-lg text-ink-2">
        Die Adresse gibt es nicht oder nicht mehr. Über die Startseite finden Sie alle Lösungen und Beiträge.
      </p>
      <Link href="/" className="btn btn-red mt-9">
        Zur Startseite
      </Link>
    </section>
  );
}
