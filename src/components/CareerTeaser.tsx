import Link from "next/link";
import { Img } from "./Img";
import { Arrow } from "./Icons";
import { SITE } from "@/site.config";

/** Abschnitt „Arbeiten bei H2 invent“ mit Link zur Karriereseite (Startseite, Über uns). `flush`: ohne Abstand nach oben, direkt nach einem farbigen Abschnitt. */
export function CareerTeaser({ flush = false }: { flush?: boolean }) {
  return (
    <section
      className={`${flush ? "" : "mt-24 lg:mt-32"} bg-ink text-paper`}
      aria-labelledby="karriere-h"
      id="karriere"
    >
      <div className="wrap grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div className="rv">
          <div className="bar" />
          <h2 id="karriere-h" className="mt-6 text-[clamp(32px,4vw,48px)] font-bold leading-[1.1]">
            Arbeiten bei H2 invent
          </h2>
          <p className="mt-5 max-w-[560px] text-lg leading-relaxed opacity-85">
            Wir entwickeln und betreiben Open-Source-Software für sichere Kommunikation, für Behörden, Kommunen und den
            Mittelstand. Unsere offenen Stellen finden Sie auf Workwise, Initiativbewerbungen gehen an {SITE.jobsEmail}.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link className="btn btn-red" href="/karriere/">
              Karriere bei uns
            </Link>
            <a
              className="arr ul inline-flex items-center gap-2 font-display font-semibold text-paper"
              href={SITE.jobsUrl}
              rel="noopener noreferrer"
            >
              Offene Stellen auf Workwise <Arrow />
            </a>
          </div>
        </div>
        <div className="rv d1 h-[240px] overflow-hidden sm:h-[360px]">
          <Img
            name="workshop"
            alt="Team bespricht Notizzettel an einer Wand"
            sizes="(min-width: 1024px) 620px, 100vw"
            className="size-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
