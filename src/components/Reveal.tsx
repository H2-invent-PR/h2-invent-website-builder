"use client";
import { useEffect } from "react";

/** Setzt die Klasse "in" auf .rv-Elemente, sobald sie ins Bild kommen (einmalig). */
export function Reveal() {
  useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>(".rv:not(.in)");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in"));
      return;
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
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
