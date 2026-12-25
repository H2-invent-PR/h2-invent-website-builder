// Bereitet die Inhalte für den Build vor:
// 1. Quelle wählen: CONTENT_DIR, sonst ./content (Checkout des Content-Repos), sonst ./content-sample
// 2. Markdown nach .content/ kopieren
// 3. PDFs aus öffentlichen Content-Bereichen nach public/media kopieren,
//    Bilder nach public/content und zusätzlich als WebP (max. 1600 px) ablegen
// 4. .content/images.json mit Breite/Höhe je Bild schreiben (für width/height im HTML)
// 5. Formulare (forms/<id>.yaml) prüfen, nach .content/forms.json und als public/forms/<id>.json exportieren
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import sharp from "sharp";
import { parseFormDefinition } from "../form-service/src/definition.mjs";

const ROOT = process.cwd();
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"]);
const DOWNLOAD_NAME = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}$/;
const MAX_DOWNLOAD_BYTES = 50 * 1024 * 1024;

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

const SECTIONS = ["blog", "tutorials", "temp", "protect"];
const PUBLIC_SECTIONS = new Set(["blog", "tutorials", "temp"]);

/**
 * Quelle der Inhalte. Mit REQUIRE_CONTENT=true (Release) ist content-sample verboten:
 * fehlt der Checkout des Content-Repos, bricht der Build ab statt Beispielinhalte auszuliefern.
 */
export async function pickSource(env = process.env, root = ROOT) {
  if (env.CONTENT_DIR) return path.resolve(env.CONTENT_DIR);
  for (const s of SECTIONS) if (await exists(path.join(root, "content", s))) return path.join(root, "content");
  if (env.REQUIRE_CONTENT === "true")
    throw new Error(
      "REQUIRE_CONTENT=true, aber ./content fehlt oder ist leer. Das Content-Repo wurde nicht ausgecheckt " +
        "(Variable CONTENT_REPO und Secret CONTENT_REPO_TOKEN im Builder-Repo prüfen).",
    );
  return path.join(root, "content-sample");
}

async function* walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Symbolische Links sind im Content nicht erlaubt: ${full}`);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

/**
 * Maße von SVG (width/height, sonst viewBox) bzw. GIF (erstes Bild).
 * @param {string} file
 * @param {string} ext
 */
export async function vectorSize(file, ext) {
  if (ext === ".svg") {
    const head = (await fs.readFile(file, "utf8")).slice(0, 4096);
    const tag = /<svg\b[^>]*>/i.exec(head)?.[0] ?? "";
    const num = (/** @type {string} */ a) => {
      const m = new RegExp(`\\s${a}\\s*=\\s*["']\\s*([0-9.]+)\\s*(px)?\\s*["']`, "i").exec(tag);
      return m ? Math.round(Number(m[1])) : 0;
    };
    let width = num("width");
    let height = num("height");
    const vb = /\sviewBox\s*=\s*["']\s*[-0-9.]+[\s,]+[-0-9.]+[\s,]+([0-9.]+)[\s,]+([0-9.]+)\s*["']/i.exec(tag);
    if (vb && (!width || !height)) {
      const [vw, vh] = [Number(vb[1]), Number(vb[2])];
      if (!width && !height) [width, height] = [Math.round(vw), Math.round(vh)];
      else if (!height) height = Math.round((width * vh) / vw);
      else width = Math.round((height * vw) / vh);
    }
    return { width, height };
  }
  const meta = await sharp(file).metadata();
  return { width: meta.width ?? 0, height: meta.pageHeight ?? meta.height ?? 0 };
}

export async function prepare(src = undefined, { out = ".content", pub = "public" } = {}) {
  const source = src ?? (await pickSource());
  const outDir = path.join(ROOT, out);
  const pubContent = path.join(ROOT, pub, "content");
  const pubProtect = path.join(ROOT, pub, "protect");
  const pubMedia = path.join(ROOT, pub, "media");
  const pubForms = path.join(ROOT, pub, "forms");
  await Promise.all([outDir, pubContent, pubProtect, pubForms].map((d) => fs.rm(d, { recursive: true, force: true })));
  await fs.mkdir(outDir, { recursive: true });
  await fs.mkdir(pubMedia, { recursive: true });
  for (const entry of await fs.readdir(pubMedia, { withFileTypes: true })) {
    if (entry.isFile() && path.extname(entry.name).toLowerCase() === ".pdf") {
      await fs.rm(path.join(pubMedia, entry.name));
    }
  }

  const images = {};
  const downloads = new Map();
  for await (const file of walk(source)) {
    const rel = path.relative(source, file).split(path.sep).join("/");
    const ext = path.extname(file).toLowerCase();
    const [section] = rel.split("/");
    if (!["blog", "tutorials", "temp", "protect"].includes(section ?? "")) continue;

    if (ext === ".md") {
      await fs.mkdir(path.dirname(path.join(outDir, rel)), { recursive: true });
      await fs.copyFile(file, path.join(outDir, rel));
      continue;
    }

    // Downloads im geschützten Bereich: protect/<gruppe>/files/<datei>
    const protectFile = rel.match(/^protect\/([a-z0-9-]+)\/files\/(.+)$/);
    if (protectFile) {
      const name = protectFile[2];
      if (!DOWNLOAD_NAME.test(name))
        throw new Error(`Ungültiger Dateiname in ${rel}: nur a-z, A-Z, 0-9, Punkt, Minus, Unterstrich`);
      const stat = await fs.stat(file);
      if (stat.size > MAX_DOWNLOAD_BYTES) throw new Error(`Datei zu groß (max. 50 MB): ${rel}`);
      const target = path.join(pubProtect, protectFile[1], "files", name);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.copyFile(file, target);
      continue;
    }

    if (ext === ".pdf" && PUBLIC_SECTIONS.has(section ?? "")) {
      const name = path.basename(file);
      if (!DOWNLOAD_NAME.test(name))
        throw new Error(`Ungültiger PDF-Dateiname in ${rel}: nur a-z, A-Z, 0-9, Punkt, Minus, Unterstrich`);
      const stat = await fs.stat(file);
      if (stat.size > MAX_DOWNLOAD_BYTES) throw new Error(`Datei zu groß (max. 50 MB): ${rel}`);
      if (downloads.has(name)) throw new Error(`Doppelter PDF-Dateiname "${name}": ${downloads.get(name)} und ${rel}`);
      downloads.set(name, rel);
      await fs.copyFile(file, path.join(pubMedia, name));
      continue;
    }

    if (IMAGE_EXT.has(ext)) {
      const target = path.join(pubContent, rel);
      await fs.mkdir(path.dirname(target), { recursive: true });
      if (ext === ".svg" || ext === ".gif") {
        await fs.copyFile(file, target);
        // Maße auch für SVG/GIF, sonst fehlen width/height am <img> (Layout-Sprünge, Export-Test)
        const { width, height } = await vectorSize(file, ext);
        if (!width || !height) throw new Error(`${rel}: Bildmaße nicht lesbar (SVG braucht width/height oder viewBox)`);
        // Vorschaubild für Open Graph / Twitter: SVG zeigen soziale Netzwerke nicht an
        let og;
        if (width >= 600) {
          const ogRel = rel.replace(/\.(svg|gif)$/i, "-og.jpg");
          await sharp(file, { density: Math.min(300, Math.max(72, Math.ceil((72 * 1200) / width))) })
            .resize({ width: 1200, height: 630, fit: "cover", position: "attention" })
            .flatten({ background: { r: 255, g: 255, b: 255 } })
            .jpeg({ quality: 80, mozjpeg: true })
            .toFile(path.join(pubContent, ogRel));
          og = `/content/${ogRel}`;
        }
        images[rel] = { src: `/content/${rel}`, width, height, ...(og ? { og } : {}) };
        continue;
      }
      const webpRel = rel.replace(/\.(jpe?g|png|webp)$/i, ".webp");
      const img = sharp(file).rotate().resize({ width: 1600, withoutEnlargement: true });
      const info = await img.webp({ quality: 78 }).toFile(path.join(pubContent, webpRel));
      // kleinere Varianten für srcset (Karten, Handy)
      const srcset = [];
      for (const w of [480, 960]) {
        if (w >= info.width) continue;
        const vRel = webpRel.replace(/\.webp$/, `-${w}.webp`);
        await sharp(file).rotate().resize({ width: w }).webp({ quality: 76 }).toFile(path.join(pubContent, vRel));
        srcset.push(`/content/${vRel} ${w}w`);
      }
      srcset.push(`/content/${webpRel} ${info.width}w`);
      // Vorschaubild für Open Graph / Twitter: 1200x630 JPEG (WebP zeigen nicht alle Plattformen an)
      let og;
      if (info.width >= 600) {
        const ogRel = rel.replace(/\.(jpe?g|png|webp)$/i, "-og.jpg");
        await sharp(file)
          .rotate()
          .resize({ width: 1200, height: 630, fit: "cover", position: "attention" })
          .flatten({ background: { r: 255, g: 255, b: 255 } })
          .jpeg({ quality: 80, mozjpeg: true })
          .toFile(path.join(pubContent, ogRel));
        og = `/content/${ogRel}`;
      }
      images[rel] = {
        src: `/content/${webpRel}`,
        width: info.width,
        height: info.height,
        srcset: srcset.join(", "),
        ...(og ? { og } : {}),
      };
    }
  }
  await fs.writeFile(path.join(outDir, "images.json"), JSON.stringify(images, null, 2));
  const forms = await prepareForms(source, pubForms);
  await fs.writeFile(path.join(outDir, "forms.json"), JSON.stringify(forms, null, 2));
  await fs.writeFile(path.join(outDir, "source.txt"), path.relative(ROOT, source) || ".");
  return { source, images: Object.keys(images).length, forms: Object.keys(forms).length };
}

/**
 * Formular-Definitionen aus forms/*.yaml (YAML ohne eigene Tags) prüfen und exportieren.
 * Fehler brechen den Build ab, damit kein kaputtes Formular online geht.
 * @param {string} source
 * @param {string} pubForms
 */
export async function prepareForms(source, pubForms) {
  const dir = path.join(source, "forms");
  /** @type {Record<string, unknown>} */
  const forms = {};
  if (!(await exists(dir))) return forms;
  const errors = [];
  for (const name of (await fs.readdir(dir)).sort()) {
    const m = /^(.+)\.ya?ml$/.exec(name);
    if (!m) continue;
    const rel = `forms/${name}`;
    try {
      let data;
      try {
        data = matter.engines.yaml.parse(await fs.readFile(path.join(dir, name), "utf8"));
      } catch (e) {
        throw new Error(`${rel}: kein gültiges YAML (${e instanceof Error ? e.message.split("\n")[0] : e})`);
      }
      const def = parseFormDefinition(data, m[1], rel);
      if (forms[def.id]) throw new Error(`${rel}: ID ${def.id} doppelt`);
      forms[def.id] = def;
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  if (errors.length) throw new Error(`Formulare fehlerhaft:\n${errors.join("\n")}`);
  await fs.mkdir(pubForms, { recursive: true });
  for (const [id, def] of Object.entries(forms))
    await fs.writeFile(path.join(pubForms, `${id}.json`), `${JSON.stringify(def)}\n`);
  return forms;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = await prepare();
  console.log(
    `Content vorbereitet aus ${path.relative(ROOT, res.source)} (${res.images} Bilder, ${res.forms} Formulare)`,
  );
}
