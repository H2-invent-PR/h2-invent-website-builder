// E-Mails an die anfragende Person und an H2 invent (nur Text, keine Inhalte aus dem Repo an die Person).
import nodemailer from "nodemailer";

/** @param {string} s */
const oneLine = (s) => s.replace(/[\r\n]+/g, " ").slice(0, 200);

/**
 * @param {{ host: string, port: number, secure: boolean, requireTls: boolean, user: string, password: string, from: string, team: string }} cfg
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
     * Bestätigung an die anfragende Person: nur ihre eigenen Angaben und eine Referenz.
     * @param {{ to: string, reference: string, organisation: string, summary: string }} m
     */
    requester: (m) =>
      tx.sendMail({
        from: cfg.from,
        to: m.to,
        subject: oneLine(`Ihre Theme-Anfrage ${m.reference} für ${m.organisation}`),
        text: [
          "Guten Tag,",
          "",
          `vielen Dank für Ihre Anfrage zum Meetling-Theme (Referenz ${m.reference}). Wir prüfen die Angaben und melden uns, sobald das Theme bereitsteht.`,
          "",
          "Ihre Angaben:",
          m.summary,
          "",
          "Bei Rückfragen antworten Sie einfach auf diese E-Mail.",
          "",
          "Ihr Team von H2 invent",
        ].join("\n"),
        replyTo: cfg.team,
      }),
    /**
     * Information an H2 invent: mit ZIP im Anhang (Zustellung per E-Mail) oder mit Link zum Pull Request.
     * @param {{ requester: string, reference: string, organisation: string, slug: string, pullUrl?: string, summary: string, attachment?: { filename: string, content: Buffer } }} m
     */
    team: (m) =>
      tx.sendMail({
        from: cfg.from,
        to: cfg.team,
        replyTo: m.requester,
        subject: oneLine(`Theme-Anfrage ${m.reference}: ${m.organisation} (${m.slug})`),
        text: [
          `Neue Theme-Anfrage von ${m.requester} (E-Mail über Keycloak bestätigt).`,
          "",
          m.pullUrl ? `Pull Request: ${m.pullUrl}` : `Theme-Paket im Anhang: ${m.attachment?.filename ?? "-"}`,
          "",
          "Angaben:",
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
  };
}
