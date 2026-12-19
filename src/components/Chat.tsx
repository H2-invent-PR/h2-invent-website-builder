"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { Arrow, Chat as ChatIcon, Close } from "./Icons";
import { setConsent, useConsent } from "./Consent";
import { SITE } from "@/site.config";
import { parseChatMarkdown, type Inline } from "@/lib/chat-markdown";

type Msg = {
  role: "user" | "assistant";
  text: string;
  sources?: { title: string; href: string }[];
  /** Folgefragen, die der Assistent vorschlägt (werden als Buttons angezeigt) */
  followUps?: string[];
};
/** Ab dieser Zahl gestellter Fragen bietet der Chat nach jeder Antwort die Beratung an */
export const CONSULT_AFTER = 4;
export const CONSULT_LINK = { label: "Mehr Informationen in der Beratung", href: "/kontakt/" } as const;

/** true, wenn mindestens CONSULT_AFTER Fragen gestellt sind und die letzte Nachricht eine Antwort ist */
export function shouldOfferConsult(msgs: readonly { role: "user" | "assistant" }[]): boolean {
  return msgs.at(-1)?.role === "assistant" && msgs.filter((m) => m.role === "user").length >= CONSULT_AFTER;
}

/** Startvorschläge, solange noch keine Frage gestellt wurde */
export const SUGGESTIONS = [
  "Wie funktioniert Meetling?",
  "Was ist der Unterschied zwischen Meetling und Jitsi Admin?",
  "Wie kann ich Meetling testen?",
  "Wie funktioniert die Transkription in Meetling?",
  "Ist Meetling Open Source?",
  "Was ist die Meetling Suite?",
  "Was ist Matrix und Element?",
  "Was ist Asterisk?",
];

async function ask(history: Msg[]): Promise<Msg> {
  const res = await fetch(SITE.chatEndpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages: history.slice(-8).map(({ role, text }) => ({ role, content: text })) }),
  });
  if (!res.ok) throw new Error(String(res.status));
  const data = (await res.json()) as {
    answer?: string;
    sources?: { title: string; href: string }[];
    followUps?: unknown;
  };
  if (!data.answer) throw new Error("leer");
  const followUps = Array.isArray(data.followUps)
    ? data.followUps
        .filter((f): f is string => typeof f === "string" && f.trim() !== "")
        .map((f) => f.trim().slice(0, 120))
        .slice(0, 3)
    : [];
  return {
    role: "assistant",
    text: data.answer,
    sources: data.sources?.filter((s) => s.href.startsWith("/")),
    followUps,
  };
}

/** Chat-Inhalt: ohne Einwilligung nur Hinweis, mit Einwilligung Verlauf und Eingabe. */
/** Zufällige Verzögerung von 1 bis 2 Sekunden für die Anzeige „Der Assistent schreibt“ */
const typingDelay = () => 1000 + Math.random() * 1000;

export function ChatPanel({ className = "" }: { className?: string }) {
  const { chat } = useConsent();
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", text: "Hallo! Ich beantworte Fragen zu unseren Produkten, Dienstleistungen und Tutorials." },
  ]);
  const [busy, setBusy] = useState(false);
  // Anzeige „Der Assistent schreibt“ erscheint erst nach 1–2 Sekunden (zufällig), damit der Chat natürlicher wirkt
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Nach jeder neuen Nachricht und wenn die Anzeige erscheint ans Ende scrollen,
  // damit eigene Frage und Antwort immer zu sehen sind
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" }));
  }, [msgs, typing]);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (!chat) {
    return (
      <div className={`flex flex-1 flex-col justify-center gap-4 bg-tint p-8 ${className}`}>
        <h3 className="text-xl font-bold">Der KI-Assistent ist noch aus</h3>
        <p className="leading-relaxed text-ink-2">
          Ihre Fragen werden an Mistral AI übertragen. Deshalb ist der Chat erst nach Ihrer Zustimmung aktiv. Mehr in
          der{" "}
          <Link className="ul" href="/datenschutz/">
            Datenschutzerklärung
          </Link>
          .
        </p>
        <div className="flex flex-wrap items-center gap-3.5">
          <button type="button" className="btn btn-red" onClick={() => setConsent({ decided: true, chat: true })}>
            KI-Assistent aktivieren
          </button>
          <a className="btn btn-line" href={`tel:${SITE.phoneIntl}`}>
            Anrufen: {SITE.phone}
          </a>
        </div>
      </div>
    );
  }

  const send = async (text: string) => {
    const q = text.trim().slice(0, 1000);
    if (!q || busy) return;
    const next = [...msgs, { role: "user" as const, text: q }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    const delay = typingDelay();
    const shown = new Promise<void>((resolve) => {
      timer.current = setTimeout(() => {
        setTyping(true);
        resolve();
      }, delay);
    });
    let answer: Msg;
    try {
      answer = await ask(next);
    } catch {
      answer = {
        role: "assistant",
        text: `Der Assistent ist gerade nicht erreichbar. Rufen Sie uns gern an: ${SITE.phone}.`,
      };
    }
    // Die Antwort kommt frühestens kurz nach der Anzeige, damit sie nicht nur aufblitzt
    await shown;
    await new Promise((r) => setTimeout(r, 600));
    setTyping(false);
    setMsgs([...next, answer]);
    setBusy(false);
  };

  // Zu Beginn die Startvorschläge, danach die Folgefragen der letzten Antwort
  const last = msgs.at(-1);
  const buttons = msgs.length === 1 ? SUGGESTIONS : last?.role === "assistant" ? (last.followUps ?? []) : [];

  return (
    <>
      <div
        ref={list}
        className={`flex flex-1 flex-col gap-3.5 overflow-auto bg-tint p-5 ${className}`}
        aria-live="polite"
      >
        {msgs.map((m, i) => (
          <div
            key={i}
            className={
              m.role === "user"
                ? "max-w-[85%] self-end bg-ink px-3.5 py-3 text-[15px] text-paper"
                : "max-w-[90%] self-start border-l-[3px] border-signal bg-paper px-3.5 py-3 text-[15px] leading-relaxed"
            }
          >
            {m.role === "assistant" ? <ChatText text={m.text} /> : m.text}
            {m.sources?.length ? (
              <p className="mt-2.5 text-[13px] text-ink-2">
                Quellen:{" "}
                {m.sources.map((s, j) => (
                  <span key={s.href}>
                    {j > 0 && ", "}
                    <Link className="ul" href={s.href}>
                      {s.title}
                    </Link>
                  </span>
                ))}
              </p>
            ) : null}
          </div>
        ))}
        {typing && (
          <div className="flex items-center gap-2.5 self-start bg-paper px-3.5 py-3 text-[15px] text-ink-2">
            <span>Der Assistent schreibt</span>
            <span className="typing" aria-hidden>
              <i />
              <i />
              <i />
            </span>
          </div>
        )}
        {!busy && <QuestionButtons questions={buttons} onAsk={send} consult={shouldOfferConsult(msgs)} />}
      </div>
      <form
        className="flex gap-2 border-t border-rule p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <label className="flex flex-1">
          <span className="sr-only">Ihre Frage</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            placeholder="Ihre Frage …"
            className="flex-1 border border-rule-2 px-3 py-3"
          />
        </label>
        <button type="submit" aria-label="Frage senden" disabled={busy} className="btn btn-red !p-0 w-12">
          <Arrow size={20} />
        </button>
      </form>
      <p className="px-3.5 pb-3 text-xs leading-snug text-ink-2">
        KI-generierte Antworten (Mistral AI) können Fehler enthalten. Bitte keine personenbezogenen Daten eingeben.
      </p>
    </>
  );
}

/** Vorschläge und Folgefragen als Buttons; ein Klick stellt die Frage. */
function QuestionButtons({
  questions,
  onAsk,
  consult = false,
}: {
  questions: readonly string[];
  onAsk: (q: string) => void;
  /** zusätzlich den Link zur Beratung anzeigen */
  consult?: boolean;
}) {
  if (!questions.length && !consult) return null;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Vorschläge für Ihre nächste Frage">
      {questions.map((q) => (
        <button
          key={q}
          type="button"
          onClick={() => onAsk(q)}
          className="border border-rule-2 bg-paper px-3 py-2 text-left text-[13px] transition-colors duration-300 hover:border-ink"
        >
          {q}
        </button>
      ))}
      {consult && (
        <Link
          href={CONSULT_LINK.href}
          className="border border-signal bg-paper px-3 py-2 text-left text-[13px] font-semibold text-signal transition-colors duration-300 hover:bg-signal hover:text-paper"
        >
          {CONSULT_LINK.label}
        </Link>
      )}
    </div>
  );
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  // Auf Seiten mit eigenem Assistenten (Theme-Konfigurator) kein zweiter Chat
  const path = usePathname();
  if (path?.startsWith("/tools/")) return null;
  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-labelledby="ch-t"
          className="pop fixed bottom-[96px] right-4 z-[56] flex h-[560px] max-h-[calc(100vh-120px)] w-[calc(100vw-32px)] flex-col bg-paper shadow-[0_24px_64px_-12px_var(--shadow)] sm:right-7 sm:w-[420px]"
        >
          <div className="flex items-center gap-3 bg-ink px-5 py-4 text-paper">
            <span className="size-2.5 bg-signal" />
            <div className="flex-1">
              <h2 id="ch-t" className="text-base font-bold">
                H2 Assistent
              </h2>
              <p className="text-[13px] text-ink-3">Antwortet aus unserer Wissensdatenbank</p>
            </div>
            <button type="button" aria-label="Chat schließen" onClick={() => setOpen(false)} className="p-1.5">
              <Close />
            </button>
          </div>
          <ChatPanel />
        </div>
      )}
      <button
        type="button"
        aria-label={open ? "KI-Assistent schließen" : "KI-Assistent öffnen"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        data-chat-fab
        className="fixed bottom-4 right-4 z-[55] flex h-14 items-center gap-2.5 bg-ink px-5 font-display text-[15px] font-semibold text-paper shadow-[0_12px_32px_-8px_var(--shadow)] transition-transform hover:scale-105 sm:bottom-7 sm:right-7 sm:h-[60px]"
      >
        <ChatIcon />
        <span className="hidden sm:inline">Fragen Sie uns</span>
      </button>
    </>
  );
}

function InlineNodes({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.t) {
          case "text":
            return <Fragment key={i}>{n.v}</Fragment>;
          case "br":
            return <br key={i} />;
          case "b":
            return (
              <strong key={i} className="font-semibold">
                <InlineNodes nodes={n.c} />
              </strong>
            );
          case "i":
            return (
              <em key={i}>
                <InlineNodes nodes={n.c} />
              </em>
            );
          case "s":
            return (
              <del key={i}>
                <InlineNodes nodes={n.c} />
              </del>
            );
          case "code":
            return (
              <code key={i} className="bg-tint px-1 font-mono text-[13px]">
                {n.v}
              </code>
            );
          case "a":
            return n.href.startsWith("/") ? (
              <Link key={i} className="ul" href={n.href}>
                <InlineNodes nodes={n.c} />
              </Link>
            ) : (
              <a key={i} className="ul" href={n.href} rel="noopener noreferrer nofollow" target="_blank">
                <InlineNodes nodes={n.c} />
              </a>
            );
        }
      })}
    </>
  );
}

/** Antwort des Assistenten: Markdown als Text formatiert, ohne HTML aus der Antwort zu übernehmen. */
export function ChatText({ text }: { text: string }) {
  const blocks = parseChatMarkdown(text);
  return (
    <div className="space-y-2">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "p":
            return (
              <p key={i}>
                <InlineNodes nodes={b.c} />
              </p>
            );
          case "h":
            return (
              <p key={i} className="font-display font-semibold">
                <InlineNodes nodes={b.c} />
              </p>
            );
          case "ul":
          case "ol": {
            const List = b.t;
            return (
              <List key={i} className={`space-y-1 pl-5 ${b.t === "ul" ? "list-disc" : "list-decimal"}`}>
                {b.items.map((it, j) => (
                  <li key={j}>
                    <InlineNodes nodes={it} />
                  </li>
                ))}
              </List>
            );
          }
          case "pre":
            return (
              <pre key={i} className="overflow-x-auto bg-tint p-2.5 font-mono text-[13px] leading-snug">
                {b.v}
              </pre>
            );
        }
      })}
    </div>
  );
}
