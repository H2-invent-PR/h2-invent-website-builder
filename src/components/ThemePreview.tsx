"use client";

import { toHex, type FormValue } from "@/lib/forms";

/** Vereinfachte Vorschau: Header, Buttons, Badges, Footer mit den gewählten Farben und Texten. */
export function ThemePreview({
  draft,
  logo,
  favicon,
}: {
  draft: Record<string, FormValue>;
  logo?: string;
  favicon?: string;
}) {
  const s = (k: string) => (typeof draft[k] === "string" ? String(draft[k]) : "");
  const primary = toHex(draft["colors.primary"]) ?? "var(--ink)";
  const secondary = toHex(draft["colors.secondary"]) ?? "var(--ink-2)";
  const header = toHex(draft["header.color"]) ?? primary;
  const badges = [
    ["Organisator", toHex(draft["badges.organizer"]) ?? secondary],
    ["Terminplanung", toHex(draft["badges.scheduling"]) ?? secondary],
    ["Intern", toHex(draft["badges.internal"]) ?? secondary],
  ] as const;
  const links = [
    s("support.text") && s("support.text"),
    s("footerLink.text") && s("footerLink.text"),
    "Impressum",
    "Datenschutz",
  ].filter(Boolean);
  return (
    <div>
      <p className="text-sm font-semibold">Vorschau</p>
      <div className="mt-2 border border-rule bg-paper text-[14px]" aria-hidden>
        <div className="flex items-center gap-3 px-4 py-3 text-paper" style={{ background: header }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {favicon && <img src={favicon} alt="" className="size-5 bg-paper" />}
          <span className="truncate font-semibold">{s("header.text") || s("organisation") || "Ihr Meetling"}</span>
        </div>
        <div className="space-y-4 p-4">
          <div className="flex h-12 items-center">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="max-h-12 w-auto" />
            ) : (
              <span className="text-ink-2">Logo</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-2 font-semibold text-paper" style={{ background: primary }}>
              Konferenz starten
            </span>
            <span className="border-2 px-3 py-1.5 font-semibold" style={{ borderColor: secondary, color: secondary }}>
              Termin planen
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {badges.map(([label, c]) => (
              <span key={label} className="px-2 py-0.5 text-[12px] text-paper" style={{ background: c }}>
                {label}
              </span>
            ))}
          </div>
          <p className="truncate text-ink-2">{s("meetingUrl") || "https://ihr-meetling.example"}</p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule px-4 py-3 text-[12px] text-ink-2">
          {links.map((l) => (
            <span key={l} className="underline">
              {l}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[12px] text-ink-2">Vereinfachte Darstellung, das fertige Theme kann abweichen.</p>
    </div>
  );
}
