// Holt beim Build die aktuelle Version von Meetling und SKiB aus den GitHub-Releases.
// Gezeigt wird nur Major.Minor (ohne Patch). Schlägt der Abruf fehl (offline, Rate-Limit),
// bleibt die vorhandene Datei bzw. der Standardwert aus src/lib/versions.ts; der Build bricht nicht ab.
// Ausgabe: .content/versions.json, z. B. {"meetling":{"version":"1.5","date":"2026-09-14"}}
// Optional: GITHUB_TOKEN (höheres Rate-Limit, nötig bei privaten Repos), SKIP_VERSION_FETCH=true (kein Netzzugriff),
// VERSION_REPO_MEETLING / VERSION_REPO_SKIB (anderes Repo als owner/repo).
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

// GitHub-Organisation heißt H2-invent (Docker Hub: h2invent)
export const PRODUCTS = {
  meetling: "H2-invent/jitsi-admin",
  skib: "H2-invent/skib-unsere-schulkindbetreuung",
};

const REPO = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
/** Repos je Produkt, überschreibbar per VERSION_REPO_<PRODUKT> */
export function repos(env = process.env) {
  return Object.fromEntries(
    Object.entries(PRODUCTS).map(([key, repo]) => {
      const own = env[`VERSION_REPO_${key.toUpperCase()}`]?.trim();
      return [key, own && REPO.test(own) ? own : repo];
    }),
  );
}

// Build-Nummer wie 1.3.8-4 ist erlaubt, Vorabversionen wie 1.6.0-rc1 nicht
const SEMVER = /^v?(\d+)\.(\d+)(?:\.(\d+))?(?:-\d+)?$/i;

/** "v1.5.3" → [1, 5, 3]; Vorabversionen und andere Namen → undefined */
export function parseTag(tag) {
  const m = SEMVER.exec(String(tag ?? "").trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)] : undefined;
}

const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/**
 * Höchste stabile Version aus einer Liste von Releases ({tag_name, draft, prerelease, published_at})
 * oder Tags ({name}). Ergebnis: {version: "1.5", date?: "JJJJ-MM-TT"} oder undefined.
 * Das Datum ist das des ersten Releases dieser Minor-Version (x.y.0), damit es sich bei Patches nicht ändert.
 */
export function pickVersion(items) {
  const list = (Array.isArray(items) ? items : [])
    .filter((r) => r && !r.draft && !r.prerelease)
    .map((r) => ({ v: parseTag(r.tag_name ?? r.name), date: r.published_at }))
    .filter((r) => r.v);
  if (!list.length) return undefined;
  list.sort((a, b) => cmp(b.v, a.v));
  const [major, minor] = list[0].v;
  const sameMinor = list.filter((r) => r.v[0] === major && r.v[1] === minor && r.date);
  const first = sameMinor.sort((a, b) => cmp(a.v, b.v))[0];
  const date = first && /^\d{4}-\d{2}-\d{2}/.test(first.date) ? first.date.slice(0, 10) : undefined;
  return date ? { version: `${major}.${minor}`, date } : { version: `${major}.${minor}` };
}

async function getJson(url, env, fetchImpl) {
  const headers = { accept: "application/vnd.github+json", "user-agent": "h2-invent-website-builder" };
  if (env.GITHUB_TOKEN) headers.authorization = `Bearer ${env.GITHUB_TOKEN}`;
  let res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(8000) });
  // Ungültiger Token: öffentliche Repos gehen auch ohne
  if (res.status === 401 && headers.authorization) {
    delete headers.authorization;
    res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(8000) });
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Version eines Repos: zuerst Releases, ohne Releases die Tags. */
export async function fetchVersion(repo, env = process.env, fetchImpl = fetch) {
  const api = `https://api.github.com/repos/${repo}`;
  const releases = await getJson(`${api}/releases?per_page=50`, env, fetchImpl);
  return pickVersion(releases) ?? pickVersion(await getJson(`${api}/tags?per_page=50`, env, fetchImpl));
}

export async function main(env = process.env, fetchImpl = fetch, root = process.cwd()) {
  const file = path.join(root, ".content", "versions.json");
  let result = {};
  try {
    result = JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    /* noch keine Datei */
  }
  if (env.SKIP_VERSION_FETCH === "true") {
    console.log("Versionen: Abruf übersprungen (SKIP_VERSION_FETCH=true).");
  } else {
    for (const [key, repo] of Object.entries(repos(env))) {
      try {
        const v = await fetchVersion(repo, env, fetchImpl);
        if (!v) throw new Error("keine stabile Version gefunden");
        result[key] = v;
        console.log(`Versionen: ${key} ${v.version}${v.date ? ` (${v.date})` : ""} aus ${repo}`);
      } catch (e) {
        console.warn(`Warnung: Version von ${repo} nicht abrufbar (${e.message}), Standardwert bleibt.`);
      }
    }
  }
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(result, null, 2) + "\n");
  return result;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
