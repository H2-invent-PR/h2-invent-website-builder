"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Close, Menu, Search } from "./Icons";
import { NAV, PRODUCTS, SERVICES, SITE } from "@/site.config";
import manifest from "@/generated/images.json";

const logo = (manifest as Record<string, { sizes: { src: string; width: number; height: number }[] }>)[
  "logo:h2-invent"
]!.sizes[0]!;

export function Header() {
  const [small, setSmall] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setSmall(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header className="hdr sticky top-0 z-40 border-b border-rule bg-paper/95 backdrop-blur" data-small={small}>
      <div className="wrap hdr-in flex items-center gap-14">
        <Link href="/" aria-label={`${SITE.name}, Startseite`} className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logo.src}
            alt={SITE.name}
            width={Math.round((logo.width / logo.height) * 34)}
            height={34}
            fetchPriority="high"
          />
        </Link>
        <nav
          aria-label="Hauptnavigation"
          className="hidden items-center gap-8 font-display text-[15px] font-semibold lg:flex"
        >
          <div className="dd relative">
            <Link className="nl" href="/loesungen/meetling/" aria-haspopup="true">
              Lösungen
            </Link>
            <div className="mega">
              <div className="grid w-[720px] grid-cols-2 gap-7 border-t-[3px] border-signal bg-paper p-8 font-sans font-normal shadow-[0_24px_48px_-16px_var(--shadow)]">
                <div>
                  <p className="mb-3.5 text-[13px] text-ink-2">Produkte</p>
                  {PRODUCTS.map((p) => (
                    <Link key={p.slug} href={p.href} className="group mb-3.5 block text-ink">
                      <span className="block font-display text-base font-semibold group-hover:text-signal">
                        {p.name}
                      </span>
                      <span className="text-sm text-ink-2">{p.teaser}</span>
                    </Link>
                  ))}
                </div>
                <div>
                  <p className="mb-3.5 text-[13px] text-ink-2">Plattform und Betrieb</p>
                  {SERVICES.map((s) => (
                    <Link key={s.name} href={s.href} className="group mb-3.5 block text-ink">
                      <span className="block font-display text-base font-semibold group-hover:text-signal">
                        {s.name}
                      </span>
                      <span className="text-sm text-ink-2">{s.teaser}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {NAV.map((n) => (
            <Link key={n.href} className="nl" href={n.href}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <Link href="/suche/" aria-label="Suche" className="grid size-11 place-items-center text-ink">
            <Search />
          </Link>
          <a href={`tel:${SITE.phoneIntl}`} className="btn btn-red hidden !px-5 !py-3 text-[15px] lg:inline-flex">
            Kontakt
          </a>
          <button
            type="button"
            className="grid size-11 place-items-center text-ink lg:hidden"
            aria-label={open ? "Menü schließen" : "Menü öffnen"}
            aria-expanded={open}
            aria-controls="mobilmenue"
            onClick={() => setOpen(!open)}
          >
            {open ? <Close size={24} /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div
          id="mobilmenue"
          className="pop fixed inset-x-0 bottom-0 top-16 z-50 flex flex-col overflow-auto bg-paper lg:hidden"
        >
          <nav aria-label="Mobile Navigation" className="flex-1 px-5">
            <p className="pt-5 text-[13px] text-ink-2">Produkte</p>
            {PRODUCTS.map((p) => (
              <Link key={p.slug} href={p.href} onClick={() => setOpen(false)} className="block py-2 text-lg text-ink">
                {p.name}
              </Link>
            ))}
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="mt-2 block border-t border-rule py-4 font-display text-[22px] font-bold text-ink"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="grid gap-2.5 border-t border-rule px-5 pb-6 pt-4">
            <a href={`tel:${SITE.phoneIntl}`} className="btn btn-red">
              Anrufen: {SITE.phone}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
