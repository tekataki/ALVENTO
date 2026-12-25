#!/usr/bin/env node
/**
 * Importa las fotos originales de ALVENTO al repo como "masters" JPEG de alta calidad.
 *
 *   ALVENTO_PHOTOS_DIRS="../Primer Drop;C:/ruta/extra" npm run images:import
 *
 * - Busca cada `source` de assets/photos/media.config.mjs en las carpetas indicadas
 *   (separadas por `;`). Por defecto, las carpetas hermanas del repo: ../Primer Drop y
 *   ../Alvento - Nuevos diseños.
 * - Aplica `crop` cuando existe, aplana transparencias sobre blanco y guarda
 *   assets/photos/masters/<id>.jpg (calidad 92, sin cambiar color ni proporciones).
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { media } from "../assets/photos/media.config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Siempre se busca también en assets/photos/originales (fotos que solo viven en el repo).
const dirs = [
  ...(process.env.ALVENTO_PHOTOS_DIRS ?? ["Primer Drop", "Alvento - Nuevos diseños"].map((d) => path.resolve(root, "..", d)).join(";")).split(";"),
  path.join(root, "assets", "photos", "originales"),
]
  .map((d) => d.trim())
  .filter(Boolean)
  .map((d) => path.resolve(root, d));

const outDir = path.join(root, "assets", "photos", "masters");
mkdirSync(outDir, { recursive: true });

let missing = 0;
for (const item of media) {
  const src = dirs.map((d) => path.join(d, item.source)).find((p) => existsSync(p));
  if (!src) {
    console.warn(`✗ ${item.id}: no encontré "${item.source}" en ${dirs.join(" | ")}`);
    missing++;
    continue;
  }
  let img = sharp(src, { failOn: "none" }).rotate();
  if (item.crop) img = img.extract(item.crop);
  await img
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" })
    .toFile(path.join(outDir, `${item.id}.jpg`));
  console.log(`✓ ${item.id} ← ${path.relative(root, src)}`);
}

if (missing) {
  console.error(`\n${missing} foto(s) sin origen. Revisa ALVENTO_PHOTOS_DIRS.`);
  process.exitCode = 1;
}
