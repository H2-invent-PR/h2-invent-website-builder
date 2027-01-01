import Link from "next/link";
import { Arrow } from "./Icons";
import { Img } from "./Img";
import { JsonLd } from "./JsonLd";
import { QuestionsAnswers } from "./QuestionsAnswers";
import { SectionHead } from "./Section";
import { INDUSTRIES, industryPath, type Industry } from "@/lib/industries";
import { faqPageNode } from "@/lib/questions";
import { abs, assetImage, breadcrumbNode, graph, ID, webPageNode } from "@/lib/seo";

/** Gestaltete Seite für eine Branche, aufgebaut wie die Lösungsseiten. */
export function IndustryPage({ x }: { x: Industry }) {
  const path = industryPath(x.slug);
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Branchen", path: "/branchen/" },
    { name: x.name, path },
  ];
  const ld = graph(
    webPageNode({
      path,
      name: x.title,
      description: x.description,
      image: assetImage(x.image.name, x.image.alt),
      crumbs,
      extra: { mainEntity: { "@id": `${abs(path)}#angebot` } },
    }),
    {
      "@type": "Service",
      "@id": `${abs(path)}#angebot`,
      name: x.title,
      description: x.description,
      url: abs(path),
      provider: { "@id": ID.org },
      areaServed: "DE",
      audience: { "@type": "Audience", audienceType: x.name },
    },
    breadcrumbNode(path, crumbs),
    faqPageNode(abs(path), x.questions),
  );
  return (
    <>
      <JsonLd data={ld} />
      <nav aria-label="Brotkrumen" className="wrap pt-6 text-sm text-ink-2">
        <Link className="ul" href="/">
          Start
        </Link>{" "}
        <span aria-hidden>/</span>{" "}
        <Link className="ul" href="/branchen/">
          Branchen
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-ink">{x.name}</span>
      </nav>

      <section className="hero-bg mt-6 overflow-hidden">
        <div className="grid min-h-[600px] md:grid-cols-2">
          <div className="flex justify-end">
            <div className="w-full max-w-[660px] px-5 pb-20 pt-14 sm:px-10">
              <div className="bar hx-bar" />
              <h1 className="hx-1 mt-6 text-[clamp(32px,3.6vw,52px)] font-bold leading-[1.08] [hyphens:auto]">
                {x.heroTitle}
              </h1>
              <p className="hx-2 mt-6 max-w-[520px] text-xl leading-relaxed text-ink-2">{x.lead}</p>
              <div className="hx-3 mt-9 flex flex-wrap gap-3.5">
                <Link className="btn btn-red" href="/kontakt/">
                  Beratung anfragen
                </Link>
                <a className="btn btn-line" href="#loesungen">
                  Passende Lösungen
                </a>
              </div>
            </div>
          </div>
          <div className="hero-img relative order-first min-h-[300px] md:order-none">
            <Img
              name={x.image.name}
              alt={x.image.alt}
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="absolute inset-0 size-full object-cover"
              style={{ objectPosition: x.image.position }}
            />
            {x.image.inset && (
              <Img
                name={x.image.inset.name}
                alt={x.image.inset.alt}
                priority
                sizes="(min-width: 768px) 25vw, 50vw"
                className="absolute bottom-5 left-5 aspect-[3/2] w-[48%] border-4 border-white object-cover shadow-xl md:bottom-8 md:left-8"
              />
            )}
          </div>
        </div>
      </section>

      <section className="wrap pt-24 lg:pt-28" aria-label={x.needsTitle}>
        <SectionHead title={x.needsTitle} />
        <div className="mt-12 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {x.needs.map(([t, d], i) => (
            <div key={t} className={`tile rv d${i % 3} px-7 pb-9 pt-8`}>
              <div className="bar" />
              <h3 className="mt-6 text-xl font-bold leading-tight">{t}</h3>
              <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="loesungen" className="mt-24 scroll-mt-16 bg-tint lg:mt-28" aria-label={x.solutionsTitle}>
        <div className="wrap py-24">
          <SectionHead title={x.solutionsTitle} link={{ href: "/loesungen/", label: "Alle Lösungen" }} />
          <div className="mt-12 grid gap-1 sm:grid-cols-2">
            {x.solutions.map((s, i) => (
              <Link
                key={s.href}
                href={s.href}
                className={`group rv d${i % 2} flex flex-col bg-paper px-8 py-9 text-ink`}
              >
                <h3 className="text-2xl font-bold group-hover:text-signal">{s.name}</h3>
                <p className="mt-2.5 flex-1 leading-relaxed text-ink-2">{s.text}</p>
                <span className="arr mt-5 inline-flex items-center gap-2 font-display font-semibold">
                  Mehr erfahren <Arrow />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap pt-24 lg:pt-28" aria-label="So setzen Sie es ein">
        <SectionHead title="So setzen Sie es ein" />
        <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-2">
          {x.details.map((d) => (
            <div key={d.title} className="rv">
              <h3 className="text-[22px] font-bold leading-snug">{d.title}</h3>
              {d.text.map((t) => (
                <p key={t} className="mt-3 leading-relaxed text-ink-2">
                  {t}
                </p>
              ))}
            </div>
          ))}
        </div>
        {x.references && (
          <p className="rv mt-12 max-w-[760px] border-l-2 border-signal pl-6 text-lg leading-relaxed">{x.references}</p>
        )}
      </section>

      <QuestionsAnswers title="Fragen und Antworten" items={x.questions} />

      <section className="wrap pt-24 lg:pt-28" aria-label="Weitere Branchen">
        <SectionHead title="Weitere Branchen" />
        <ul className="mt-10 grid gap-x-16 lg:grid-cols-2">
          {INDUSTRIES.filter((o) => o.slug !== x.slug).map((o) => (
            <li key={o.slug} className="rv border-t border-rule py-5">
              <Link
                href={industryPath(o.slug)}
                className="arr ul inline-flex items-center gap-2 font-display font-semibold"
              >
                {o.name} <Arrow />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap py-24 lg:py-28" aria-label="Kontakt">
        <div className="rv bg-ink px-8 py-14 text-paper sm:px-14">
          <div className="bar" />
          <h2 className="mt-6 max-w-[760px] text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">
            {x.closing.title}
          </h2>
          <p className="mt-5 max-w-[680px] text-lg leading-relaxed opacity-85">{x.closing.text}</p>
          <Link className="btn btn-red mt-9" href="/kontakt/">
            Beratung anfragen
          </Link>
        </div>
      </section>
    </>
  );
}
