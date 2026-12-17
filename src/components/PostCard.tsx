import Link from "next/link";
import { Hand } from "./Icons";
import type { Entry } from "@/lib/content";
import { formatDate } from "@/lib/format";

/* eslint-disable @next/next/no-img-element -- statischer Export: Bilder sind beim Build schon als WebP mit srcset optimiert */
/** heading: Ebene des Titels, damit die Überschriften der Seite lückenlos bleiben (Übersichten: h2) */
export function PostCard({ e, i = 0, heading: H = "h3" }: { e: Entry; i?: number; heading?: "h2" | "h3" }) {
  return (
    <Link href={e.href} className={`pic rv d${i}`}>
      <div className="media aspect-[16/10] bg-tint">
        {e.imageInfo ? (
          <img
            src={e.imageInfo.src}
            width={e.imageInfo.width}
            height={e.imageInfo.height}
            alt={e.imageAlt ?? ""}
            srcSet={e.imageInfo.srcset}
            sizes="(min-width: 768px) 420px, 100vw"
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full flex-col justify-end bg-ink p-7 text-paper" aria-hidden>
            <div className="bar" />
            <span className="mt-4 font-display text-[22px] font-bold">
              {e.section === "tutorials" ? "Tutorial" : (e.category ?? "Blog")}
            </span>
          </div>
        )}
        <div className="ov" aria-hidden>
          <p>{e.description}</p>
          <span className="flex items-center gap-3 font-display text-[15px] font-semibold">
            <Hand />
            {e.section === "tutorials" ? "Tutorial lesen" : "Beitrag lesen"}
          </span>
        </div>
      </div>
      <p className="mt-5 text-sm text-ink-2">
        {e.section === "tutorials" ? "Tutorial" : formatDate(e.date)}
        {e.category && e.category !== "Tutorial" ? `, ${e.category}` : ""}
      </p>
      <H className="mt-2 text-[21px] font-bold leading-snug">{e.title}</H>
    </Link>
  );
}
