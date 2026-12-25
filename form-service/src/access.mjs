// Berechtigungen aus dem Forgejo-Repo (z. B. zugriff.json auf dem Hauptbranch).
// Format:
//   { "themes": { "musterstadt": { "emails": ["it@musterstadt.de"], "domains": ["musterstadt.de"] } } }
// Ergebnis für den Chat ist nur "ok", "needs-key" oder "denied" – nie Kürzel oder andere Inhalte aus der Datei.

/**
 * @typedef {{ themes: Record<string, { emails: string[], domains: string[] }> }} AccessFile
 */

/**
 * Prüft und normalisiert die Zugriffsdatei.
 * @param {unknown} data
 * @returns {AccessFile}
 */
export function parseAccess(data) {
  const themes = /** @type {any} */ (data)?.themes;
  if (!themes || typeof themes !== "object" || Array.isArray(themes)) throw new Error("Zugriffsdatei: themes fehlt");
  /** @type {AccessFile["themes"]} */
  const out = {};
  for (const [slug, v] of Object.entries(themes)) {
    if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug)) throw new Error(`Zugriffsdatei: ungültiges Kürzel ${slug}`);
    const list = (/** @type {unknown} */ x) =>
      Array.isArray(x)
        ? x
            .filter((e) => typeof e === "string")
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean)
        : [];
    out[slug] = { emails: list(/** @type {any} */ (v)?.emails), domains: list(/** @type {any} */ (v)?.domains) };
  }
  return { themes: out };
}

/**
 * Themes, die eine E-Mail-Adresse pflegen darf.
 * @param {AccessFile} access
 * @param {string} email bereits geprüft und klein geschrieben
 */
export function allowedThemes(access, email) {
  const domain = email.split("@")[1] ?? "";
  return Object.entries(access.themes)
    .filter(([, v]) => v.emails.includes(email) || v.domains.includes(domain))
    .map(([slug]) => slug);
}

/**
 * Entscheidet, welches Theme bearbeitet wird.
 * @param {string[]} slugs erlaubte Themes
 * @param {string | undefined} requested vom Nutzer genanntes Kürzel
 * @returns {{ permission: "ok" | "needs-key" | "denied", slug?: string }}
 */
export function resolveTheme(slugs, requested) {
  if (slugs.length === 0) return { permission: "denied" };
  if (slugs.length === 1) return { permission: "ok", slug: slugs[0] };
  if (requested && slugs.includes(requested)) return { permission: "ok", slug: requested };
  return { permission: "needs-key" };
}

/**
 * Lädt die Zugriffsdatei mit kurzem Cache.
 * @param {{ getFile: (p: string) => Promise<{ content: Buffer } | null> }} forgejo
 * @param {string} path
 * @param {number} ttlMs
 * @param {() => number} [now]
 */
export function createAccessCache(forgejo, path, ttlMs, now = Date.now) {
  /** @type {{ at: number, access: AccessFile } | null} */
  let cache = null;
  return async () => {
    if (cache && now() - cache.at < ttlMs) return cache.access;
    const file = await forgejo.getFile(path);
    const access = file ? parseAccess(JSON.parse(file.content.toString("utf8"))) : { themes: {} };
    cache = { at: now(), access };
    return access;
  };
}
