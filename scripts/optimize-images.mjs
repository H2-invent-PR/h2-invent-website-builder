// Erzeugt aus assets/images/*.jpg WebP-Dateien in mehreren Breiten unter public/img/
// und aus assets/logos/*.png optimierte PNG + WebP. Schreibt src/generated/images.json.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const WIDTHS = [480, 960, 1440, 1920];
const out = path.join(ROOT, "public", "img");
await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });
const manifest = {};

for (const file of await fs.readdir(path.join(ROOT, "assets", "images"))) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue;
  const name = file.replace(/\.[^.]+$/, "");
  const src = sharp(path.join(ROOT, "assets", "images", file)).rotate();
  const meta = await src.metadata();
  const sizes = [];
  for (const w of WIDTHS.filter((x) => x <= (meta.width ?? 0) || x === WIDTHS[0])) {
    const target = `${name}-${w}.webp`;
    const info = await sharp(path.join(ROOT, "assets", "images", file))
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 74, effort: 5 })
      .toFile(path.join(out, target));
    sizes.push({ src: `/img/${target}`, width: info.width, height: info.height });
  }
  // Vorschaubild für soziale Netzwerke
  await fs.mkdir(path.join(out, "og"), { recursive: true });
  await sharp(path.join(ROOT, "assets", "images", file))
    .rotate()
    .resize({ width: 1200, height: 630, fit: "cover", position: "attention" })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(path.join(out, "og", `${name}.jpg`));
  manifest[name] = { sizes, width: meta.width, height: meta.height, og: `/img/og/${name}.jpg` };
}

const logoOut = path.join(out, "logos");
await fs.mkdir(logoOut, { recursive: true });
for (const file of await fs.readdir(path.join(ROOT, "assets", "logos"))) {
  if (!file.endsWith(".png")) continue;
  const name = file.replace(/\.png$/, "");
  const info = await sharp(path.join(ROOT, "assets", "logos", file))
    .resize({ height: 160, withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(path.join(logoOut, `${name}.webp`));
  manifest[`logo:${name}`] = {
    sizes: [{ src: `/img/logos/${name}.webp`, width: info.width, height: info.height }],
    width: info.width,
    height: info.height,
  };
}

// Logo als PNG für strukturierte Daten (Organization.logo) und App-Icons aus dem Favicon
await sharp(path.join(ROOT, "assets", "logos", "h2-invent.png"))
  .resize({ height: 160, withoutEnlargement: true })
  .png({ compressionLevel: 9 })
  .toFile(path.join(logoOut, "h2-invent.png"));
const pngMeta = await sharp(path.join(logoOut, "h2-invent.png")).metadata();
manifest["logo-png:h2-invent"] = {
  sizes: [{ src: "/img/logos/h2-invent.png", width: pngMeta.width, height: pngMeta.height }],
  width: pngMeta.width,
  height: pngMeta.height,
};
const icons = path.join(out, "icons");
await fs.mkdir(icons, { recursive: true });
const favicon = path.join(ROOT, "public", "favicon.svg");
for (const [file, size] of [
  ["apple-touch-icon.png", 180],
  ["icon-192.png", 192],
  ["icon-512.png", 512],
]) {
  await sharp(favicon, { density: 600 })
    .resize(size, size)
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(icons, file));
}

await fs.mkdir(path.join(ROOT, "src", "generated"), { recursive: true });
await fs.writeFile(path.join(ROOT, "src", "generated", "images.json"), JSON.stringify(manifest, null, 2));
console.log(`Bilder optimiert: ${Object.keys(manifest).length}`);
