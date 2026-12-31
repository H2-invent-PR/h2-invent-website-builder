import Link from "next/link";
import { LlmContext } from "./LlmContext";
import { QuestionsAnswers } from "./QuestionsAnswers";
import { faqPageNode } from "@/lib/questions";
import { Img, Logo } from "@/components/Img";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/Section";
import { formatVersion, productVersions } from "@/lib/versions";
import { FaqLink } from "@/components/FaqLink";
import { Projects } from "@/components/Projects";
import { JsonLd } from "@/components/JsonLd";
import { abs, assetImage, breadcrumbNode, graph, ID, imageObject, webPageNode } from "@/lib/seo";
import { solutionPath, type Solution } from "@/lib/solutions";

const external = (href: string) => /^https?:\/\//.test(href);

function Cta({ href, label, primary }: { href: string; label: string; primary: boolean }) {
  const cls = `btn ${primary ? "btn-red" : "btn-line"}`;
  return external(href) ? (
    <a className={cls} href={href} rel="noopener noreferrer">
      {label}
    </a>
  ) : (
    <Link className={cls} href={href}>
      {label}
    </Link>
  );
}

/** Gestaltete Seite für ein Produkt oder eine Dienstleistung, aufgebaut wie /loesungen/meetling/. */
export function SolutionPage({ s }: { s: Solution }) {
  const path = solutionPath(s.slug);
  const version = s.version ? productVersions()[s.version.key] : undefined;
  const facts: [string, string][] = s.facts.map(([k, v]) =>
    version?.version && k === s.version?.replaces ? ["Aktuelle Version", formatVersion(version)] : [k, v],
  );
  const image = assetImage(s.image.name, s.image.alt);
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Lösungen", path: "/loesungen/" },
    { name: s.name, path },
  ];
  const main =
    s.schema === "SoftwareApplication"
      ? {
          "@type": "SoftwareApplication",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          author: { "@id": ID.org },
        }
      : { "@type": "Service", serviceType: s.name, provider: { "@id": ID.org }, areaServed: "DE" };
  const ld = graph(
    webPageNode({
      path,
      name: s.title,
      description: s.description,
      image,
      crumbs,
      extra: { mainEntity: { "@id": `${abs(path)}#angebot` } },
    }),
    {
      ...main,
      "@id": `${abs(path)}#angebot`,
      name: s.name,
      description: s.description,
      url: abs(path),
      inLanguage: "de-DE",
      image: imageObject(image),
      publisher: { "@id": ID.org },
      ...(s.sameAs ? { sameAs: s.sameAs } : {}),
      ...(s.schema === "SoftwareApplication" ? { featureList: s.features.map(([t, d]) => `${t}: ${d}`) } : {}),
      ...(version?.version ? { softwareVersion: version.version } : {}),
    },
    breadcrumbNode(path, crumbs),
    ...(s.questions ? [faqPageNode(abs(path), s.questions)] : []),
  );

  return (
    <>
      <JsonLd data={ld} />
      <nav aria-label="Brotkrumen" className="wrap pt-6 text-sm text-ink-2">
        <Link className="ul" href="/">
          Start
        </Link>{" "}
        <span aria-hidden>/</span>{" "}
        <Link className="ul" href="/loesungen/">
          Lösungen
        </Link>{" "}
        <span aria-hidden>/</span> <span className="text-ink">{s.name}</span>
      </nav>

      <section className="hero-bg mt-6 overflow-hidden">
        <div className="grid min-h-[600px] md:grid-cols-2">
          <div className="flex justify-end">
            <div className="w-full max-w-[660px] px-5 pb-20 pt-14 sm:px-10">
              {s.logo ? (
                <Logo name={s.logo.name} alt={s.logo.alt} height={s.logo.height} />
              ) : (
                <p className="font-display text-sm font-semibold uppercase tracking-wider text-ink-2">{s.kind}</p>
              )}
              <div className="bar hx-bar mt-9" />
              <h1 className="hx-1 mt-6 text-[clamp(36px,4.2vw,60px)] font-bold leading-[1.06] [hyphens:auto]">
                {s.heroTitle}
              </h1>
              <p className="hx-2 mt-6 max-w-[520px] text-xl leading-relaxed text-ink-2">{s.lead}</p>
              <div className="hx-3 mt-9 flex flex-wrap gap-3.5">
                {s.ctas.map((c, i) => (
                  <Cta key={c.href} {...c} primary={i === 0} />
                ))}
              </div>
            </div>
          </div>
          <div className="hero-img relative order-first min-h-[300px] md:order-none">
            <Img
              name={s.image.name}
              alt={s.image.alt}
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="absolute inset-0 size-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="wrap" aria-label="Eckdaten">
        <dl className="rv grid grid-cols-2 border-b border-rule lg:grid-cols-4">
          {facts.map(([k, v], i) => (
            <div
              key={k}
              className={`py-8 pr-4 ${i % 2 ? "border-l border-rule pl-4 lg:pl-8" : ""} ${i === 2 ? "lg:border-l lg:pl-8" : ""}`}
            >
              <dt className="text-sm text-ink-2">{k}</dt>
              <dd className="nm mt-1.5 font-display text-lg font-bold lg:text-[22px]">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap pt-24 lg:pt-28" aria-label={s.featuresTitle}>
        <SectionHead title={s.featuresTitle} />
        <div className="mt-12 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {s.features.map(([t, d], i) => (
            <div key={t} className={`tile rv d${i % 3} px-7 pb-9 pt-8`}>
              <div className="bar" />
              <h3 className="mt-6 text-xl font-bold leading-tight">{t}</h3>
              <p className="mt-2.5 text-[15px] leading-normal text-ink-2">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {s.highlight && (
        <section className="mt-24 bg-tint lg:mt-28">
          <div className="wrap grid items-center gap-12 py-24 lg:grid-cols-2 lg:gap-16">
            <div className="rv">
              <div className="bar" />
              <h2 className="mt-6 text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">{s.highlight.title}</h2>
              {s.highlight.text.map((t) => (
                <p key={t} className="mt-5 text-lg leading-relaxed text-ink-2">
                  {t}
                </p>
              ))}
              {s.highlight.link && (
                <Link
                  href={s.highlight.link.href}
                  className="arr ul mt-7 inline-flex items-center gap-2 font-display font-semibold"
                >
                  {s.highlight.link.label} <Arrow />
                </Link>
              )}
            </div>
            <div className="rv d1 h-[260px] overflow-hidden sm:h-[420px]">
              <Img
                name={s.highlight.image.name}
                alt={s.highlight.image.alt}
                sizes="(min-width: 1024px) 620px, 100vw"
                className="size-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {s.details && (
        <section className="wrap pt-24 lg:pt-28" aria-label={s.details.title}>
          <SectionHead title={s.details.title} />
          <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-2">
            {s.details.sections.map((x) => (
              <div key={x.title} className="rv">
                <h3 className="text-[22px] font-bold leading-snug">{x.title}</h3>
                {x.text.map((t) => (
                  <p key={t} className="mt-3 leading-relaxed text-ink-2">
                    {t}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {s.columns && (
        <section className="wrap pt-24 lg:pt-28" aria-label={s.columnsTitle}>
          <SectionHead title={s.columnsTitle ?? ""} />
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {s.columns.map((c, i) => (
              <div key={c.title} className={`rv d${i} border-t-2 border-ink pt-6`}>
                <h3 className="text-[22px] font-bold">{c.title}</h3>
                <ul className="mt-4 space-y-2.5 text-ink-2">
                  {c.items.map((it) => (
                    <li key={it} className="flex gap-3 leading-relaxed">
                      <span aria-hidden className="mt-[11px] h-0.5 w-3 shrink-0 bg-signal" />
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {s.faq && (
        <section className="wrap pt-24 lg:pt-28" aria-label="Häufige Fragen">
          <SectionHead title="Häufige Fragen" />
          <Projects items={s.faq} />
        </section>
      )}

      {s.questions && <QuestionsAnswers title={`Fragen und Antworten zu ${s.name}`} items={s.questions} />}

      {s.faqLink && <FaqLink product={s.faqLink.product ?? s.name} href={s.faqLink.href} label={s.faqLink.label} />}

      {s.related && (
        <section className="wrap pt-24 lg:pt-28" aria-label="Das könnte Sie auch interessieren">
          <SectionHead title="Das könnte Sie auch interessieren" />
          <ul className="mt-10 grid gap-x-16 lg:grid-cols-2">
            {s.related.map((r) => (
              <li key={r.href} className="rv border-t border-rule py-5">
                <Link href={r.href} className="arr ul inline-flex items-center gap-2 font-display font-semibold">
                  {r.label} <Arrow />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap py-24 lg:py-28" aria-label="Kontakt">
        <div className="rv bg-ink px-8 py-14 text-paper sm:px-14">
          <div className="bar" />
          <h2 className="mt-6 max-w-[760px] text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.12]">
            {s.closing.title}
          </h2>
          <p className="mt-5 max-w-[680px] text-lg leading-relaxed opacity-85">{s.closing.text}</p>
          <div className="mt-9 flex flex-wrap gap-3.5">
            <Link className="btn btn-red" href="/kontakt/">
              Beratung anfragen
            </Link>
            <Link
              className="arr ul inline-flex items-center gap-2 font-display font-semibold text-paper"
              href="/loesungen/"
            >
              Alle Lösungen <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <LlmContext items={s.llmContext} />
    </>
  );
}
