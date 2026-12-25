#!/usr/bin/env node
/**
 * El estudio donde flotan las prendas: la pared con su luz y la sombra del piso.
 *
 *   npm run estudio  → src/assets/estudio/{pared,pared-cerca,sombra,sombra-noche}.webp
 *
 * Van como imagen y no como degradado de CSS para que el navegador no se detenga a preparar
 * los degradados la primera vez que bajas (se notaba un tirón). Pesan menos de 3 KB cada una.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "assets", "estudio");
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smooth = (t) => t * t * (3 - 2 * t);

/** Color de la pared a cierta altura (0 arriba, 1 abajo), entre las paradas dadas. */
function ramp(stops, y) {
  for (let i = 1; i < stops.length; i++) {
    const [y1, c1] = stops[i];
    const [y0, c0] = stops[i - 1];
    if (y <= y1) return mix(c0, c1, (y - y0) / (y1 - y0));
  }
  return stops.at(-1)[1];
}

/** Ruido repetible y siempre igual (no cambia entre corridas). */
function noise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Pared: en sombra arriba, la luz del estudio al centro y el piso claro ──────
async function wall(name, stops, light, { at = 0.44, width = 0.72, height = 0.4, strength = 0.8 } = {}) {
  const w = 96;
  const h = 192;
  const rand = noise(7);
  const data = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const base = ramp(stops, y / (h - 1));
      const d = Math.hypot((x / (w - 1) - 0.5) / width, (y / (h - 1) - at) / height);
      const glow = smooth(Math.max(0, 1 - d)) * strength;
      const c = mix(base, light, glow);
      // Medio nivel de ruido: evita que se noten escalones al estirarla.
      for (let i = 0; i < 3; i++) data[(y * w + x) * 3 + i] = Math.max(0, Math.min(255, Math.round(c[i] + rand() - 0.5)));
    }
  }
  await sharp(data, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 96, smartSubsample: true }).toFile(path.join(out, `${name}.webp`));
}

// ── Sombra de la prenda en el piso ────────────────────────────────────────────
async function shadow(name, [r, g, b], w, h, top) {
  const data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5) * 2;
      const a = Math.pow(Math.max(0, 1 - d), 1.35);
      data.set([r, g, b, Math.round(a * top)], (y * w + x) * 4);
    }
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(out, `${name}.webp`));
}

await wall("pared", [[0, hex("#857060")], [0.16, hex("#a08a79")], [0.4, hex("#c5b09f")], [0.7, hex("#d6c5b8")], [1, hex("#cdbaab")]], hex("#efe1d5"));
await wall("pared-cerca", [[0, hex("#ac9685")], [0.42, hex("#c5b09f")], [1, hex("#d8c8bb")]], hex("#f0e3d8"), { at: 0.44, width: 0.66, height: 0.5, strength: 0.92 });
await shadow("sombra", [58, 38, 26], 256, 64, 150);
await shadow("sombra-noche", [4, 5, 8], 128, 128, 235);
console.log("✓ estudio:", path.relative(process.cwd(), out));
