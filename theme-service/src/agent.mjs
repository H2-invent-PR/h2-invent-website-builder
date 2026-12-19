// Gesprächsführung über einen LibreChat-Agenten (Agents API, OpenAI-kompatibel).
// Der Agent bekommt nur die Angaben der anfragenden Person und den Bearbeitungsstand,
// nie Inhalte aus dem Forgejo-Repo. Einzige Ausnahme: der Fragenkatalog (questions.json), der nur
// Feldbeschreibungen enthält und vorher streng geprüft wird.
import { defaultSchema } from "./schema.mjs";

export const PATCH_MARKER = "[[theme]]";

/**
 * Steuerkontext für den Agenten. Enthält ausschließlich: Fragenkatalog (Feldbeschreibungen, Hinweise),
 * die bisherigen Angaben der Person, fehlende Felder, Prüffehler und ob das Konto berechtigt ist.
 * @param {{ email: string, permission: "ok" | "needs-key" | "denied", draft: Record<string, string | boolean>, missing: string[], errors: Record<string, string>, ask?: string | null }} s
 * @param {Pick<typeof defaultSchema, "fields" | "notes" | "labelOf">} [schema]
 */
export function controlContext(s, schema = defaultSchema) {
  const { labelOf } = schema;
  const fields = schema.fields
    .filter((f) => !f.ui)
    .map(
      (f) =>
        `- ${f.key}: ${f.label}${f.required ? " (Pflicht)" : ""}${f.help ? ` – ${f.help}` : ""}` +
        `${f.question ? ` – Frage: ${f.question}` : ""}`,
    )
    .join("\n");
  const groups = [...new Set(schema.fields.map((f) => f.group).filter(Boolean))]
    .map((g) =>
      schema.fields
        .filter((f) => f.group === g)
        .map((f) => f.key)
        .join(", "),
    )
    .map((keys) => `- ${keys} nur gemeinsam`)
    .join("\n");
  const values = Object.entries(s.draft)
    .map(([k, v]) => `- ${k}: ${typeof v === "boolean" ? (v ? "ja" : "nein") : v}`)
    .join("\n");
  const errors = Object.entries(s.errors)
    .map(([k, e]) => `- ${labelOf(k)}: ${e}`)
    .join("\n");
  const perm = {
    ok: "Das Konto darf ein Theme erstellen bzw. ändern.",
    "needs-key":
      "Das Konto darf mehrere Themes pflegen. Frage nach dem Kürzel des Themes (Feld themeKey). Ob das Kürzel erlaubt ist, prüft das System.",
    denied:
      "Das Konto darf KEIN Theme erstellen. Erhebe keine Daten. Erkläre freundlich, dass die angemeldete E-Mail-Adresse nicht freigeschaltet ist und die Person sich an H2 invent wenden soll.",
  }[s.permission];
  return [
    "Du führst durch den Meetling-Theme-Konfigurator von H2 invent. Antworte auf Deutsch, kurz und freundlich, stelle höchstens zwei Fragen auf einmal.",
    `Angemeldet (von Keycloak bestätigt): ${s.email}. Frage nie nach der E-Mail-Adresse.`,
    perm,
    "Logo, Favicon, Favoriten-Logo, die Einwilligung zum Screenshot und das Absenden erledigt die Person über die Bedienelemente neben dem Chat. Frage nicht danach im Text und behaupte nie, etwas sei abgesendet.",
    "Erfinde keine Werte. Übernimm nur, was die Person ausdrücklich angibt. Farben als Hex-Wert, Adressen vollständig mit https.",
    `Wenn die Person Angaben macht, hänge am Ende deiner Antwort eine eigene Zeile ${PATCH_MARKER} an und darunter ein JSON-Objekt nur mit den neuen oder geänderten Feldern, z. B.:`,
    `${PATCH_MARKER}\n{"organisation": "Musterstadt", "colors.primary": "#c8102e"}`,
    "Erlaubte Felder (in dieser Reihenfolge abfragen):",
    fields,
    groups ? `Zusammengehörige Felder:\n${groups}` : "",
    schema.notes.length ? `Hinweise:\n${schema.notes.map((n) => `- ${n}`).join("\n")}` : "",
    values ? `Bisherige Angaben:\n${values}` : "Bisher keine Angaben.",
    s.missing.length
      ? `Noch fehlende Pflichtangaben: ${s.missing.map(labelOf).join(", ")}`
      : "Alle Pflichtangaben sind vorhanden. Frage, ob die Person noch optionale Angaben machen möchte. " +
        "Den Hinweis zum Abschluss (rechts bestätigen und absenden) ergänzt das System selbst, wiederhole ihn nicht.",
    errors ? `Diese Angaben waren ungültig und müssen neu erfragt werden:\n${errors}` : "",
    s.ask && s.permission !== "denied"
      ? `Frage als Nächstes genau nach diesem Feld: ${s.ask} (${labelOf(s.ask)})` +
        `${schema.fields.find((f) => f.key === s.ask)?.question ? ` – z. B. „${schema.fields.find((f) => f.key === s.ask)?.question}“` : ""}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Trennt Antworttext und Änderungen ([[theme]] + JSON).
 * @param {string} text
 * @returns {{ answer: string, patch: Record<string, unknown> | null }}
 */
export function parseAgentReply(text) {
  const i = text.lastIndexOf(PATCH_MARKER);
  if (i < 0) return { answer: stripMarkers(text), patch: null };
  const answer = stripMarkers(text.slice(0, i));
  const rest = text
    .slice(i + PATCH_MARKER.length)
    .replace(/```(?:json)?/gi, "")
    .trim();
  const start = rest.indexOf("{");
  const end = rest.lastIndexOf("}");
  if (start < 0 || end <= start) return { answer, patch: null };
  try {
    const patch = JSON.parse(rest.slice(start, end + 1));
    return { answer, patch: patch && typeof patch === "object" && !Array.isArray(patch) ? patch : null };
  } catch {
    return { answer, patch: null };
  }
}

/** @param {string} t */
const stripMarkers = (t) => t.replace(/\[\[[a-z-]+\]\]/gi, "").trim();

/**
 * Ruft das Sprachmodell im OpenAI-Chat-Format auf: standardmäßig den LibreChat-Agenten,
 * für Tests auch Mistral oder vLLM/Ollama (über LLM_API_PATH und LLM_MODEL).
 * @param {{ url: string, path: string, apiKey: string, model: string, timeoutMs: number }} cfg
 * @param {{ role: "user" | "assistant", content: string }[]} messages
 * @param {string} context
 * @param {typeof fetch} fetchFn
 */
export async function askAgent(cfg, messages, context, fetchFn) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), cfg.timeoutMs);
  try {
    const res = await fetchFn(`${cfg.url}${cfg.path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${cfg.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: cfg.model,
        stream: false,
        messages: [{ role: "system", content: context }, ...messages],
      }),
      signal: ctl.signal,
    });
    if (!res.ok) {
      // Grund aus der Fehlerantwort (gekürzt) fürs Log; enthält keine Repo-Daten
      const body = await res.text().catch(() => "");
      let reason = body;
      try {
        const j = JSON.parse(body);
        reason = j?.error?.message ?? j?.message ?? j?.detail ?? j?.error ?? body;
        if (typeof reason !== "string") reason = JSON.stringify(reason);
      } catch {
        /* kein JSON */
      }
      reason = reason.replace(/[\u0000-\u001f]+/g, " ").slice(0, 300);
      throw new Error(`KI-Schnittstelle antwortet mit ${res.status}${reason ? `: ${reason}` : ""}`);
    }
    const data = /** @type {any} */ (await res.json());
    const content = data?.choices?.[0]?.message?.content;
    const text = Array.isArray(content)
      ? content.map((/** @type {any} */ c) => (typeof c === "string" ? c : (c?.text ?? ""))).join("")
      : String(content ?? "");
    if (!text.trim()) throw new Error("Leere Antwort der KI-Schnittstelle");
    return text;
  } finally {
    clearTimeout(timer);
  }
}
