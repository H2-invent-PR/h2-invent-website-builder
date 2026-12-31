import Link from "next/link";
import { Logo } from "./Img";
import { PRODUCTS, SITE } from "@/site.config";
import { CookieSettingsLink } from "./Consent";

/** Kurzer Linktext im Footer: Teil vor dem Doppelpunkt, "Datenschutzerklärung" als "Datenschutz". */
export function footerLabel(title: string) {
  return (title.split(":")[0] ?? title)
    .replace("Datenschutzerklärung", "Datenschutz")
    .replace("Allgemeine Geschäftsbedingungen", "AGB")
    .trim();
}

export function Footer({ links }: { links: { href: string; title: string }[] }) {
  return (
    <footer className="bg-tint text-[15px]">
      <div className="wrap grid gap-8 pb-12 pt-[72px] md:grid-cols-5">
        <div className="md:col-span-2">
          <Logo name="h2-invent" alt={SITE.name} height={32} />
          <address className="mt-5 not-italic leading-relaxed text-ink-2">
            {SITE.legalName}
            <br />
            {SITE.address.street}, {SITE.address.zip} {SITE.address.city}
            <br />
            <a className="ul text-ink-2" href={`tel:${SITE.phoneIntl}`}>
              {SITE.phone}
            </a>
          </address>
        </div>
        <div>
          <h2 className="mb-4 text-[15px] font-bold">Lösungen</h2>
          <ul className="grid gap-2.5">
            {PRODUCTS.map((p) => (
              <li key={p.slug}>
                <Link className="ul text-ink-2" href={p.href}>
                  {p.name}
                </Link>
              </li>
            ))}
            <li>
              <Link className="ul text-ink-2" href="/branchen/">
                Branchen
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-[15px] font-bold">Wissen</h2>
          <ul className="grid gap-2.5">
            <li>
              <Link className="ul text-ink-2" href="/blog/">
                Blog
              </Link>
            </li>
            <li>
              <Link className="ul text-ink-2" href="/tutorials/">
                Tutorials
              </Link>
            </li>
            <li>
              <Link className="ul text-ink-2" href="/ueber-uns/technologien/">
                Technologien
              </Link>
            </li>
            <li>
              <Link className="ul text-ink-2" href="/faq/">
                FAQ
              </Link>
            </li>
            <li>
              <Link className="ul text-ink-2" href="/rss.xml">
                RSS-Feed
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-[15px] font-bold">Kontakt</h2>
          <ul className="grid gap-2.5">
            <li>
              <a className="ul text-ink-2" href={`tel:${SITE.phoneIntl}`}>
                Anrufen
              </a>
            </li>
            <li>
              <a className="ul text-ink-2" href={SITE.statusUrl} rel="noopener noreferrer">
                Statusseite
              </a>
            </li>
            <li>
              <Link className="ul text-ink-2" href="/karriere/">
                Karriere
              </Link>
            </li>
            {SITE.social.map((s) => (
              <li key={s.href}>
                <a className="ul text-ink-2" href={s.href} rel="noopener noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="wrap flex flex-wrap gap-6 border-t border-rule-2 py-6 text-sm text-ink-2">
        <span>
          © 2018–{new Date().getFullYear()} {SITE.legalName}
        </span>
        {links.map((l) => (
          <Link key={l.href} className="ul text-ink-2" href={l.href}>
            {footerLabel(l.title)}
          </Link>
        ))}
        <CookieSettingsLink />
      </div>
    </footer>
  );
}
