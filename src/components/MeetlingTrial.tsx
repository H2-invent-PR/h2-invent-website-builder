"use client";

import { useState } from "react";
import { Arrow } from "./Icons";
import { meetlingRoomUrl } from "@/lib/meetling";

/** Eingabe für einen Konferenznamen, daraus entsteht der Link zur Testkonferenz. */
export function MeetlingTrial() {
  const [name, setName] = useState("");
  const url = meetlingRoomUrl(name);
  return (
    <div className="mt-8 max-w-[560px]">
      <label className="flex items-center gap-3 border-b-2 border-ink">
        <span className="sr-only">Name der Konferenz</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name der Konferenz, z. B. Projekt Start"
          className="flex-1 bg-transparent py-3 text-xl outline-none"
        />
      </label>
      <p className="mt-3 break-all text-sm text-ink-2" aria-live="polite">
        {url ?? "Geben Sie einen Namen ein, daraus entsteht Ihr Link."}
      </p>
      {url && (
        <a
          className="arr btn btn-red mt-6 inline-flex items-center gap-2"
          href={url}
          rel="noopener noreferrer"
          target="_blank"
        >
          Konferenz öffnen <Arrow />
        </a>
      )}
    </div>
  );
}
