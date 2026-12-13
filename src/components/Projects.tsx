"use client";
import { useRef, useState, type MouseEvent } from "react";
import { Arrow, Plus } from "./Icons";

export type Project = { id: string; kind: string; title: string; text: string; href?: string };

export function Projects({ items }: { items: Project[] }) {
  const [open, setOpen] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // Klick irgendwo auf die Kachel klappt sie auf oder zu und setzt den Fokus auf ihren Schalter.
  // Links in der Kachel funktionieren weiter normal.
  const onTileClick = (i: number) => (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a")) return;
    setOpen((cur) => (cur === i ? -1 : i));
    buttons.current[i]?.focus({ preventScroll: true });
  };

  return (
    <div className="mt-12 grid items-start gap-1 md:grid-cols-3">
      {items.map((p, i) => (
        // Die Kachel ist zusätzlich per Maus klickbar; per Tastatur bedient man den Schalter (button)
        <div
          key={p.id}
          className={`rv d${i} cursor-pointer bg-tint px-9 pb-9 pt-8 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-signal`}
          data-open={open === i}
          onClick={onTileClick(i)}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[15px] text-ink-2">{p.kind}</p>
              <h3 className="mt-4 text-[26px] font-bold">{p.title}</h3>
            </div>
            <button
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              className="pl grid size-11 shrink-0 place-items-center text-paper"
              aria-expanded={open === i}
              aria-controls={`projekt-${p.id}`}
              aria-label={`${p.title} ${open === i ? "zuklappen" : "aufklappen"}`}
            >
              <Plus />
            </button>
          </div>
          <div className="acc" id={`projekt-${p.id}`}>
            <div>
              <p className="mt-4 leading-relaxed text-ink-2">{p.text}</p>
              {p.href && (
                <a className="arr ul mt-5 inline-flex items-center gap-2 font-display font-semibold" href={p.href}>
                  Projekt ansehen <Arrow />
                </a>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
