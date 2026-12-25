// E-Mails des Formular-Dienstes: Zustellung an den Empfänger (mit ZIP) und Bestätigung an die Person. Nur Text.
import nodemailer from "nodemailer";

/** @param {string} s */
const oneLine = (s) => s.replace(/[\r\n]+/g, " ").slice(0, 200);

/**
 * @param {{ host: string, port: number, secure: boolean, requireTls: boolean, user: string, password: string, from: string, replyTo?: string }} cfg
 * @param {{ sendMail: (m: object) => Promise<unknown> }} [transport] für Tests
 */
export function createMailer(cfg, transport) {
  const tx =
    transport ??
    nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      requireTLS: !cfg.secure && cfg.requireTls,
      ignoreTLS: !cfg.secure && !cfg.requireTls,
      ...(cfg.user ? { auth: { user: cfg.user, pass: cfg.password } } : {}),
    });
  return {
    /**
     * Zustellung an den Empfänger aus FORM_MAIL_<SCHLÜSSEL>.
     * @param {{ to: string, requester: string, reference: string, title: string, subjectExtra?: string, summary: string, attachment?: { filename: string, content: Buffer } }} m
     */
    deliver: (m) =>
      tx.sendMail({
        from: cfg.from,
        to: m.to,
        replyTo: m.requester,
        subject: oneLine(`${m.title} ${m.reference}${m.subjectExtra ? `: ${m.subjectExtra}` : ""}`),
        text: [
          `Neue Anfrage über das Formular „${m.title}“ von ${m.requester} (E-Mail über die Anmeldung bestätigt).`,
          `Referenz: ${m.reference}`,
          ...(m.attachment ? [`Anhang: ${m.attachment.filename}`] : []),
          "",
          m.summary,
        ].join("\n"),
        ...(m.attachment
          ? {
              attachments: [
                { filename: m.attachment.filename, content: m.attachment.content, contentType: "application/zip" },
              ],
            }
          : {}),
      }),
    /**
     * Bestätigung an die anfragende Person: nur ihre eigenen Angaben und die Referenz.
     * @param {{ to: string, reference: string, title: string, summary: string, replyTo?: string }} m
     */
    confirm: (m) =>
      tx.sendMail({
        from: cfg.from,
        to: m.to,
        ...(m.replyTo || cfg.replyTo ? { replyTo: m.replyTo || cfg.replyTo } : {}),
        subject: oneLine(`Ihre Anfrage ${m.reference}: ${m.title}`),
        text: [
          "Guten Tag,",
          "",
          `vielen Dank für Ihre Anfrage „${m.title}“ (Referenz ${m.reference}). Wir melden uns bei Ihnen.`,
          "",
          "Ihre Angaben:",
          "",
          m.summary,
          "",
          "Bei Rückfragen antworten Sie einfach auf diese E-Mail.",
          "",
          "Ihr Team von H2 invent",
        ].join("\n"),
      }),
  };
}
