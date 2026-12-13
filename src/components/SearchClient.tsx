"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Item = { href: string; title: string; description: string; section: string; text: string };
const LABEL: Record<string, string> = { blog: "Blog", tutorials: "Tutorial", temp: "Seite", seite: "Seite" };

export function SearchClient() {
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => {
    void fetch("/search.json")
      .then((r) => r.json() as Promise<Item[]>)
      .then((data) => {
        setItems(data);
        const p = new URLSearchParams(window.location.search).get("q");
        if (p) setQ(p);
      });
  }, []);
  const hits = useMemo(() => {
    const words = q
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 1);
    if (!words.length) return [];
    return items
      .map((it) => {
        const hay = `${it.title} ${it.description} ${it.text}`.toLowerCase();
        const score = words.reduce(
          (s, w) => s + (it.title.toLowerCase().includes(w) ? 5 : 0) + (hay.includes(w) ? 1 : 0),
          0,
        );
        return { it, score, all: words.every((w) => hay.includes(w)) };
      })
      .filter((h) => h.all)
      .sort((a, b) => b.score - a.score)
      .map((h) => h.it);
  }, [q, items]);
  return (
    <>
      <label className="mt-10 flex max-w-[720px] items-center gap-3 border-b-2 border-ink">
        <span className="sr-only">Suchbegriff</span>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Wonach suchen Sie?"
          className="flex-1 bg-transparent py-4 text-2xl outline-none"
        />
      </label>
      <p className="mt-4 text-sm text-ink-2" aria-live="polite">
        {q ? `${hits.length} Treffer` : "Mindestens zwei Buchstaben eingeben."}
      </p>
      <ul className="mt-6 max-w-[820px]">
        {hits.map((h) => (
          <li key={h.href} className="border-t border-rule py-5">
            <Link href={h.href} className="group block text-ink">
              <span className="text-sm text-ink-2">{LABEL[h.section] ?? h.section}</span>
              <span className="mt-1 block font-display text-xl font-bold group-hover:text-signal">{h.title}</span>
              <span className="mt-1 block text-ink-2">{h.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
