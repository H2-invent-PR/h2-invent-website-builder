import { SectionHead } from "./Section";
import type { Question } from "@/lib/questions";

/**
 * Sichtbare Fragen und Antworten (W-Fragen) für Leser, Suchmaschinen und Sprachmodelle.
 * Jede Frage ist eine eigene Überschrift mit direkter Antwort, damit sie einzeln zitierbar ist.
 */
export function QuestionsAnswers({
  title,
  items,
  id = "fragen",
}: {
  title: string;
  items: readonly Question[];
  id?: string;
}) {
  return (
    <section id={id} className="wrap scroll-mt-24 pt-24 lg:pt-28" aria-label={title}>
      <SectionHead title={title} />
      <div className="mt-12 grid gap-x-16 gap-y-10 lg:grid-cols-2">
        {items.map((x) => (
          <div key={x.q} className="rv border-t border-rule pt-6">
            <h3 className="text-xl font-bold leading-snug">{x.q}</h3>
            <p className="mt-3 text-[16px] leading-relaxed text-ink-2">{x.a}</p>
            {x.list && (
              <ul className="mt-3 grid gap-1.5 text-[16px] leading-relaxed text-ink-2">
                {x.list.map((l) => (
                  <li key={l} className="flex gap-3">
                    <span aria-hidden className="mt-[11px] h-0.5 w-3 shrink-0 bg-signal" />
                    <span>{l}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
