#!/usr/bin/env node
/**
 * Prendas recortadas (sin fondo) y capas de campaña con transparencia.
 *
 *   npm run recortes            (incremental; --force para rehacer todo)
 *
 * - assets/photos/recortes/<id>.webp  → public/media/recortes/<id>-<ancho>.avif | .webp
 *   Lienzo cuadrado de 1200 px con la prenda centrada: frente y espalda comparten escala,
 *   así la prenda puede darse la vuelta sin brincar.
 * - assets/photos/capas/<id>.webp     → public/media/capas/<id>-<ancho>.webp
 *   Las personas de cada campaña, para que la órbita y las letras pasen por detrás.
 */
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const force = process.argv.includes("--force");
const fresh = (out, src) => !force && existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs;

const ANCHOS = [360, 640, 1000];
const CAPAS = { "jardin-h": [1100, 1672], "jardin-v": [640, 941], "noche-h": [1200, 2000], "noche-v": [720, 1200] };

const from = path.join(root, "assets/photos/recortes");
const to = path.join(root, "public/media/recortes");
mkdirSync(to, { recursive: true });
const manifest = {};
for (const file of readdirSync(from).filter((f) => f.endsWith(".webp")).sort()) {
  const id = file.replace(/\.webp$/, "");
  const src = path.join(from, file);
  const avif = [];
  const webp = [];
  for (const w of ANCHOS) {
    const a = path.join(to, `${id}-${w}.avif`);
    const b = path.join(to, `${id}-${w}.webp`);
    if (!fresh(a, src)) await sharp(src).resize({ width: w }).avif({ quality: 54, effort: 5 }).toFile(a);
    if (!fresh(b, src)) await sharp(src).resize({ width: w }).webp({ quality: 78, alphaQuality: 88, effort: 5 }).toFile(b);
    avif.push([w, `/media/recortes/${id}-${w}.avif`]);
    webp.push([w, `/media/recortes/${id}-${w}.webp`]);
  }
  manifest[id] = { avif, webp };
  console.log(`✓ ${id}`);
}
writeFileSync(path.join(root, "src/data/recortes.generated.json"), JSON.stringify(manifest, null, 2) + "\n");

const capasFrom = path.join(root, "assets/photos/capas");
const capasTo = path.join(root, "public/media/capas");
mkdirSync(capasTo, { recursive: true });
for (const [id, widths] of Object.entries(CAPAS)) {
  const src = path.join(capasFrom, `${id}.webp`);
  for (const w of widths) {
    const out = path.join(capasTo, `${id}-${w}.webp`);
    if (!fresh(out, src)) await sharp(src).resize({ width: w }).webp({ quality: 80, alphaQuality: 86, effort: 5 }).toFile(out);
    console.log(`✓ capa ${id}-${w} · ${Math.round(statSync(out).size / 1024)} KB`);
  }
}
