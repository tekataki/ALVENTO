#!/usr/bin/env node
/**
 * Genera derivados responsive de cada master (assets/photos/masters/<id>.jpg):
 *   public/media/<id>-<ancho>.avif | .webp   (srcset)
 *   public/media/<id>.jpg                    (respaldo universal)
 *   public/og/<id>.jpg                       (1200×630, solo si `og: true`)
 * y el manifiesto src/data/media.generated.json que consume <Photo />.
 *
 * Es incremental: si el derivado es más nuevo que su master, no se vuelve a codificar.
 * Forzar todo: `npm run images -- --force`.
 */
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { media, widths } from "../assets/photos/media.config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mastersDir = path.join(root, "assets", "photos", "masters");
const mediaDir = path.join(root, "public", "media");
const ogDir = path.join(root, "public", "og");
const manifestPath = path.join(root, "src", "data", "media.generated.json");
const force = process.argv.includes("--force");

mkdirSync(mediaDir, { recursive: true });
mkdirSync(ogDir, { recursive: true });

const fresh = (out, src) => !force && existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs;
const hex = ({ r, g, b }) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/** Recorte "cover" respetando el punto focal. */
async function coverCrop(src, meta, targetW, targetH, [fx, fy]) {
  const scale = Math.max(targetW / meta.width, targetH / meta.height);
  const w = Math.round(meta.width * scale);
  const h = Math.round(meta.height * scale);
  const left = Math.min(Math.max(Math.round((fx / 100) * w - targetW / 2), 0), w - targetW);
  const top = Math.min(Math.max(Math.round((fy / 100) * h - targetH / 2), 0), h - targetH);
  return sharp(src).resize(w, h).extract({ left, top, width: targetW, height: targetH });
}

const manifest = {};
let encoded = 0;

for (const item of media) {
  const src = path.join(mastersDir, `${item.id}.jpg`);
  if (!existsSync(src)) {
    console.warn(`✗ ${item.id}: falta el master. Corre "npm run images:import".`);
    process.exitCode = 1;
    continue;
  }
  const meta = await sharp(src).metadata();
  const { dominant } = await sharp(src).stats();
  const sizes = [...new Set(widths.filter((w) => w < meta.width).concat(meta.width))].sort((a, b) => a - b);

  const avif = [];
  const webp = [];
  for (const w of sizes) {
    const base = `${item.id}-${w}`;
    const avifOut = path.join(mediaDir, `${base}.avif`);
    const webpOut = path.join(mediaDir, `${base}.webp`);
    if (!fresh(avifOut, src)) {
      await sharp(src).resize({ width: w }).avif({ quality: 52, effort: 5 }).toFile(avifOut);
      encoded++;
    }
    if (!fresh(webpOut, src)) {
      await sharp(src).resize({ width: w }).webp({ quality: 76, effort: 5 }).toFile(webpOut);
      encoded++;
    }
    avif.push([w, `/media/${base}.avif`]);
    webp.push([w, `/media/${base}.webp`]);
  }

  const fallbackW = Math.min(1080, meta.width);
  const jpgOut = path.join(mediaDir, `${item.id}.jpg`);
  if (!fresh(jpgOut, src)) {
    await sharp(src).resize({ width: fallbackW }).jpeg({ quality: 80, mozjpeg: true }).toFile(jpgOut);
    encoded++;
  }

  let og = null;
  if (item.og) {
    const ogOut = path.join(ogDir, `${item.id}.jpg`);
    if (!fresh(ogOut, src)) {
      const img = await coverCrop(src, meta, 1200, 630, item.focal);
      await img.jpeg({ quality: 82, mozjpeg: true }).toFile(ogOut);
      encoded++;
    }
    og = `/og/${item.id}.jpg`;
  }

  manifest[item.id] = {
    id: item.id,
    kind: item.kind,
    alt: item.alt,
    width: meta.width,
    height: meta.height,
    focal: item.focal,
    color: hex(dominant),
    avif,
    webp,
    jpg: `/media/${item.id}.jpg`,
    og,
  };
  console.log(`✓ ${item.id} (${meta.width}×${meta.height}) → ${sizes.join(", ")}`);
}

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`\nManifiesto: ${path.relative(root, manifestPath)} · ${Object.keys(manifest).length} fotos · ${encoded} archivos codificados.`);
