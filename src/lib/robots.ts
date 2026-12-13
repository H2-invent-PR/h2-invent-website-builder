import { SITE } from "../site.config";

/** Bereiche, die keine Suchmaschine und kein KI-Crawler abrufen soll. */
export const DISALLOW = ["/protect/", "/oauth2/", "/api/", "/suche/"];

/** KI-Dienste, die Seiten für Antworten mit Quellenangabe abrufen (Suche, Abruf auf Nutzeranfrage). */
export const AI_SEARCH_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "MistralAI-User",
  "DuckAssistBot",
  "Applebot",
  "Bingbot",
  "Googlebot",
];

/** Crawler, die Inhalte zum Training von Sprachmodellen sammeln. */
export const AI_TRAINING_AGENTS = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "meta-externalagent",
];

/**
 * robots.txt. allowTraining entscheidet, ob Trainings-Crawler die öffentlichen Seiten lesen dürfen.
 * Gruppen für einzelne Crawler ersetzen die Gruppe "*", deshalb stehen die Sperren in jeder Gruppe.
 */
export function robotsTxt({ allowTraining, siteUrl = SITE.url }: { allowTraining: boolean; siteUrl?: string }) {
  const rules = (allowAll: boolean) =>
    allowAll ? ["Allow: /", ...DISALLOW.map((d) => `Disallow: ${d}`)] : ["Disallow: /"];
  const group = (agents: string[], allowAll: boolean) =>
    [...agents.map((a) => `User-agent: ${a}`), ...rules(allowAll)].join("\n");
  return `# robots.txt für ${siteUrl.replace(/^https?:\/\//, "")}
# Zusammenfassung für Sprachmodelle: ${siteUrl}/llms.txt
# Volltext aller öffentlichen Seiten:  ${siteUrl}/llms-full.txt
# Jede Seite gibt es zusätzlich als Markdown unter <pfad>/index.md

${group(["*"], true)}

# Suchmaschinen und KI-Assistenten, die mit Quellenangabe antworten
${group(AI_SEARCH_AGENTS, true)}

# Crawler für das Training von Sprachmodellen
${group(AI_TRAINING_AGENTS, allowTraining)}

Sitemap: ${siteUrl}/sitemap.xml
`;
}
