import { Arrow } from "./Icons";
import { SectionHead } from "./Section";

/** Abschnitt „Häufige Fragen“, der auf die FAQ der Produktwebsite verweist. */
export function FaqLink({ product, href, label }: { product: string; href: string; label: string }) {
  return (
    <section className="wrap pt-24 lg:pt-28" aria-label="Häufige Fragen">
      <SectionHead title="Häufige Fragen" />
      <div className="rv mt-12 flex flex-wrap items-center justify-between gap-8 bg-tint px-9 py-10">
        <p className="max-w-[640px] text-lg leading-relaxed text-ink-2">
          Antworten auf häufige Fragen zu {product} finden Sie auf der Website des Produkts. Ihre Frage ist nicht dabei?
          Rufen Sie uns an oder schreiben Sie uns.
        </p>
        <a className="arr btn btn-red inline-flex items-center gap-2" href={href} rel="noopener noreferrer">
          {label} <Arrow />
        </a>
      </div>
    </section>
  );
}
