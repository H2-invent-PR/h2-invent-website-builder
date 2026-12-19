// Fragenkatalog aus dem Theme-Repo (Hauptbranch), mit Zwischenspeicher.
// Fehlt die Datei, gilt questions.default.json aus dem Image. Ist sie ungültig oder Forgejo nicht erreichbar,
// bleibt der zuletzt gültige Katalog aktiv (sonst der Standard), damit ein Tippfehler den Dienst nicht stoppt.
import { DEFAULT_QUESTIONS, createSchema, defaultSchema, parseQuestions } from "./schema.mjs";

export const MAX_QUESTIONS_BYTES = 64 * 1024;

/**
 * @param {{ getFile: (path: string) => Promise<{ content: Buffer } | null> }} forgejo
 * @param {string} path
 * @param {number} ttlMs
 * @param {() => number} [now]
 * @param {(msg: string) => void} [log]
 */
export function createQuestionsCache(forgejo, path, ttlMs, now = Date.now, log = () => {}) {
  /** @type {{ at: number, schema: ReturnType<typeof createSchema> } | null} */
  let cache = null;
  /** @type {ReturnType<typeof createSchema>} */
  let lastGood = defaultSchema;
  return async function questions() {
    if (cache && now() - cache.at < ttlMs) return cache.schema;
    let schema = lastGood;
    try {
      const file = await forgejo.getFile(path);
      if (!file) schema = createSchema(DEFAULT_QUESTIONS);
      else if (file.content.length > MAX_QUESTIONS_BYTES)
        log(`${path}: größer als ${MAX_QUESTIONS_BYTES} Bytes, ignoriert`);
      else {
        /** @type {unknown} */
        let json;
        try {
          json = JSON.parse(file.content.toString("utf8"));
        } catch {
          throw new Error("kein gültiges JSON");
        }
        schema = createSchema(parseQuestions(json));
      }
      lastGood = schema;
    } catch (e) {
      // Nur die Fehlermeldung loggen, nie den Dateiinhalt
      log(`${path}: ${e instanceof Error ? e.message.slice(0, 200) : "Fehler"}; bleibe beim letzten gültigen Katalog`);
    }
    cache = { at: now(), schema };
    return schema;
  };
}
