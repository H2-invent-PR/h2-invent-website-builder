"use client";

import { useEffect, useState } from "react";

type UserInfo = { email?: string; preferredUsername?: string; user?: string };

/**
 * Leiste im geschützten Bereich: zeigt, wer angemeldet ist, und bietet die Abmeldung an.
 * Die Angaben kommen von oauth2-proxy (/oauth2/userinfo); die Seite selbst ist statisch.
 */
export function ProtectBar({ group }: { group: string }) {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/oauth2/userinfo", { credentials: "same-origin", headers: { accept: "application/json" } })
      .then((r) => (r.ok ? (r.json() as Promise<UserInfo>) : null))
      .then((u) => {
        if (active && u) setName(u.preferredUsername || u.email || u.user || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="bg-tint">
      <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3 text-[15px]">
        <p>
          Geschützter Bereich für die Gruppe „{group}“.{" "}
          {name ? (
            <>
              Angemeldet als <strong className="font-semibold">{name}</strong>.
            </>
          ) : (
            "Anmeldung über Keycloak."
          )}
        </p>
        {/* Volle Navigation zu oauth2-proxy, kein Client-Routing */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="ul font-display font-semibold" href="/oauth2/sign_out?rd=%2F">
          Abmelden
        </a>
      </div>
    </div>
  );
}
