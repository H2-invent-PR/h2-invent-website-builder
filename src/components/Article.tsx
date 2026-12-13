import Link from "next/link";
import type { Entry } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { PostCard } from "./PostCard";
import { SectionHead } from "./Section";

export function Article({
  e,
  related,
  crumbs,
}: {
  e: Entry;
  related: Entry[];
  crumbs: { href: string; label: string }[];
}) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: e.title,
    description: e.description,
    datePublished: e.date,
    dateModified: e.updated ?? e.date,
    author: { "@type": "Organization", name: e.author ?? "H2 invent" },
    image: e.imageInfo?.src,
  };
  const bc = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [...crumbs, { href: e.href, label: e.title }].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: c.href,
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([ld, bc]) }} />
      <article>
        <header className="wrap pt-6">
          <nav aria-label="Brotkrumen" className="text-sm text-ink-2">
            {crumbs.map((c) => (
              <span key={c.href}>
                <Link className="ul" href={c.href}>
                  {c.label}
                </Link>{" "}
                <span aria-hidden>/</span>{" "}
              </span>
            ))}
            <span className="text-ink">{e.title}</span>
          </nav>
          <div className="max-w-[900px] pt-14">
            <p className="flex flex-wrap items-center gap-4 text-[15px] text-ink-2">
              {e.category && (
                <span className="bg-ink px-2.5 py-1 font-display text-[13px] font-semibold text-paper">
                  {e.category}
                </span>
              )}
              <time dateTime={e.date}>{formatDate(e.date)}</time>
              <span>{e.readingMinutes === 1 ? "1 Minute" : `${e.readingMinutes} Minuten`} Lesezeit</span>
            </p>
            <div className="bar hx-bar mt-8" />
            <h1 className="hx-1 mt-6 text-[clamp(34px,4.4vw,56px)] font-bold leading-[1.08] [hyphens:auto]">
              {e.title}
            </h1>
            <p className="hx-2 mt-6 max-w-[720px] text-xl leading-relaxed text-ink-2">{e.description}</p>
          </div>
        </header>
        {e.imageInfo && (
          <figure className="wrap mt-14">
            <div className="hero-img relative max-h-[520px] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={e.imageInfo.src}
                width={e.imageInfo.width}
                height={e.imageInfo.height}
                alt={e.imageAlt ?? ""}
                srcSet={e.imageInfo.srcset}
                sizes="(min-width: 1440px) 1280px, 100vw"
                fetchPriority="high"
                className="h-[clamp(240px,40vw,520px)] w-full object-cover"
              />
            </div>
            <figcaption className="mt-3 text-sm text-ink-2">{e.imageAlt}</figcaption>
          </figure>
        )}
        <div className="wrap grid gap-12 pt-16 lg:grid-cols-12">
          <div className="prose-h2 max-w-[720px] lg:col-span-8" dangerouslySetInnerHTML={{ __html: e.html }} />
          <aside className="lg:col-span-3 lg:col-start-10">
            <div className="sticky top-28 text-[15px]">
              {e.toc.length > 1 && (
                <>
                  <p className="font-display font-bold">Auf dieser Seite</p>
                  <ol className="mt-3.5 border-l border-rule-2">
                    {e.toc.map((t) => (
                      <li key={t.id} className="-ml-px border-l-2 border-transparent py-1.5 pl-4 hover:border-signal">
                        <a href={`#${t.id}`} className="text-ink-2 hover:text-ink">
                          {t.text}
                        </a>
                      </li>
                    ))}
                  </ol>
                </>
              )}
              {e.author && (
                <div className="mt-9 border-t border-rule-2 pt-6">
                  <p className="text-sm text-ink-2">Autor</p>
                  <p className="mt-1 font-medium">{e.author}</p>
                </div>
              )}
              <div className="mt-6 grid gap-2.5 border-t border-rule-2 pt-6">
                <a className="ul justify-self-start" href={`${e.href}index.md`}>
                  Diese Seite als Markdown
                </a>
                <a className="ul justify-self-start" href="/rss.xml">
                  RSS-Feed abonnieren
                </a>
              </div>
            </div>
          </aside>
        </div>
        {e.tags?.length ? (
          <div className="wrap mt-12">
            <p className="flex max-w-[720px] flex-wrap gap-3 border-t border-rule-2 pt-6 text-sm text-ink-2">
              Schlagwörter: {e.tags.join(", ")}
            </p>
          </div>
        ) : null}
      </article>
      {related.length > 0 && (
        <section className="mt-28 bg-tint" aria-label="Weiterlesen">
          <div className="wrap py-24">
            <SectionHead title="Weiterlesen" />
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {related.map((r, i) => (
                <PostCard key={r.href} e={r} i={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
