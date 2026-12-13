"use client";
import { useState } from "react";
import { Arrow, Plus } from "./Icons";

export type Project = { id: string; kind: string; title: string; text: string; href?: string };

export function Projects({ items }: { items: Project[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="mt-12 grid items-start gap-1 md:grid-cols-3">
      {items.map((p, i) => (
        <div key={p.id} className={`rv d${i} bg-tint px-9 pb-9 pt-8`} data-open={open === i}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[15px] text-ink-2">{p.kind}</p>
              <h3 className="mt-4 text-[26px] font-bold">{p.title}</h3>
            </div>
            <button
              type="button"
              className="pl grid size-11 shrink-0 place-items-center text-paper"
              aria-expanded={open === i}
              aria-controls={`projekt-${p.id}`}
              aria-label={`Projekt ${p.title} ${open === i ? "zuklappen" : "aufklappen"}`}
              onClick={() => setOpen(open === i ? -1 : i)}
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
