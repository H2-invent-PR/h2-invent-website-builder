"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { closeBanner, setConsent, useConsent } from "./Consent";

export function CookieBanner() {
  const c = useConsent();
  const [chat, setChat] = useState<boolean | null>(null);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const show = mounted && (c.bannerOpen || !c.decided);
  if (!show) return null;
  const chatChecked = chat ?? c.chat;
  const save = (value: boolean) => {
    setConsent({ decided: true, chat: value });
    closeBanner();
  };
  return (
    <div
      role="dialog"
      aria-labelledby="ck-t"
      className="pop fixed bottom-4 left-4 right-4 z-[60] border-t-4 border-signal bg-paper p-7 shadow-[0_24px_64px_-12px_var(--shadow)] sm:right-auto sm:w-[440px]"
    >
      <h2 id="ck-t" className="text-xl font-bold">
        Cookies und KI-Assistent
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
        Wir setzen nur technisch notwendige Speicherung und kein Tracking. Den KI-Assistenten schalten Sie hier frei.
        Mehr in der{" "}
        <Link className="ul" href="/datenschutz/">
          Datenschutzerklärung
        </Link>
        .
      </p>
      <div className="mt-4 border-t border-rule">
        <label className="flex gap-3 border-b border-rule py-3.5 text-[15px]">
          <input type="checkbox" checked disabled className="mt-1 accent-ink" />
          <span>
            <b className="font-semibold">Notwendig</b>
            <br />
            <span className="text-sm text-ink-2">Speichert Ihre Auswahl. Immer aktiv.</span>
          </span>
        </label>
        <label className="flex cursor-pointer gap-3 border-b border-rule py-3.5 text-[15px]">
          <input
            type="checkbox"
            checked={chatChecked}
            onChange={(e) => setChat(e.target.checked)}
            className="mt-1 size-[18px] accent-signal"
          />
          <span>
            <b className="font-semibold">KI-Assistent</b>
            <br />
            <span className="text-sm text-ink-2">
              Ihre Fragen im Chat werden an Mistral AI übertragen und dort verarbeitet. Erst nach Zustimmung ist der
              Chat aktiv.
            </span>
          </span>
        </label>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button type="button" className="btn btn-line !px-2 !py-3 text-sm" onClick={() => save(false)}>
          Nur notwendige
        </button>
        <button type="button" className="btn btn-red !px-2 !py-3 text-sm" onClick={() => save(chatChecked)}>
          Auswahl speichern
        </button>
      </div>
    </div>
  );
}
