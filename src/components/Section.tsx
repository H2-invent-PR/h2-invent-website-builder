import Link from "next/link";
import { Arrow } from "./Icons";

export function SectionHead({
  title,
  id,
  link,
}: {
  title: string;
  id?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="rv flex flex-wrap items-end justify-between gap-6">
      <div>
        <div className="bar" />
        <h2 id={id} className="mt-6 text-[clamp(32px,4vw,48px)] font-bold leading-[1.1]">
          {title}
        </h2>
      </div>
      {link && (
        <Link href={link.href} className="arr ul inline-flex items-center gap-2 font-display font-semibold">
          {link.label} <Arrow />
        </Link>
      )}
    </div>
  );
}
