"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Setzt die Klasse "in" auf .rv-Elemente, sobald sie ins Bild kommen (einmalig).
 * Läuft im Root-Layout und bleibt bei Seitenwechseln bestehen. Deshalb werden auch Elemente
 * beobachtet, die später ins DOM kommen (Navigation über Links ohne Neuladen).
 */
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window) || !("MutationObserver" in window)) {
      const show = () => document.querySelectorAll<HTMLElement>(".rv:not(.in)").forEach((el) => el.classList.add("in"));
      show();
      if (!("MutationObserver" in window)) return;
      const mo = new MutationObserver(show);
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }

    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 },
    );
    const seen = new WeakSet<Element>();
    const scan = () =>
      document.querySelectorAll<HTMLElement>(".rv:not(.in)").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, [pathname]);

  return null;
}
