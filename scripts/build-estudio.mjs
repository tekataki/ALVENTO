#!/usr/bin/env node
/**
 * El estudio donde flotan las prendas: la pared con su luz, la sombra del piso y los herrajes
 * de la etiqueta que cuelga.
 *
 *   npm run estudio  → src/assets/estudio/{pared,pared-cerca,sombra,clavo,ojillo}.webp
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

// ── Pared: en sombra arriba, la luz del estudio al centro y el piso claro ──────
async function wall(name, stops, light, { at = 0.44, width = 0.72, height = 0.4, strength = 0.8 } = {}) {
  const w = 240;
  const h = 480;
  const data = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const base = ramp(stops, y / (h - 1));
      const d = Math.hypot((x / (w - 1) - 0.5) / width, (y / (h - 1) - at) / height);
      const glow = smooth(Math.max(0, 1 - d)) * strength;
      const c = mix(base, light, glow);
      for (let i = 0; i < 3; i++) data[(y * w + x) * 3 + i] = Math.round(c[i]);
    }
  }
  await sharp(data, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 100, smartSubsample: true }).toFile(path.join(out, `${name}.webp`));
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

// Clavo y ojillo de la etiqueta colgante. Van como imagen y no como degradado de CSS: la
// tarjeta gráfica compilaba ese degradado en pleno scroll y la página daba un tirón.
const herraje = (name, w, h, body) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}">${body}</svg>`))
    .webp({ quality: 90, alphaQuality: 95, effort: 6 })
    .toFile(path.join(out, `${name}.webp`));

await herraje(
  "clavo",
  30,
  36,
  `<defs>
    <filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"/></filter>
    <radialGradient id="m" cx="0.36" cy="0.3" r="0.78">
      <stop offset="0" stop-color="#fbf7ef"/><stop offset="0.2" stop-color="#d5cdc3"/><stop offset="0.5" stop-color="#8b847b"/>
      <stop offset="0.82" stop-color="#4a4641"/><stop offset="1" stop-color="#2b2926"/>
    </radialGradient>
    <radialGradient id="r" cx="0.7" cy="0.86" r="0.36"><stop offset="0" stop-color="#e9d9c6" stop-opacity="0.5"/><stop offset="1" stop-color="#e9d9c6" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="18.4" cy="21" rx="7" ry="7.6" fill="#34210f" fill-opacity="0.5" filter="url(#b)"/>
  <circle cx="15" cy="14" r="7.5" fill="url(#m)"/>
  <circle cx="15" cy="14" r="7.5" fill="url(#r)"/>
  <ellipse cx="12.7" cy="11.2" rx="1.9" ry="1.3" transform="rotate(-34 12.7 11.2)" fill="#fffdf8" fill-opacity="0.85"/>`,
);

await herraje(
  "ojillo",
  38,
  38,
  `<defs>
    <clipPath id="c"><circle cx="19" cy="19" r="13"/></clipPath>
    <filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter>
    <linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d5c4d"/><stop offset="0.62" stop-color="#b9a694"/><stop offset="1" stop-color="#c4b2a1"/></linearGradient>
    <linearGradient id="a" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="#5b5b63"/><stop offset="0.3" stop-color="#1e1e23"/><stop offset="0.7" stop-color="#101013"/><stop offset="1" stop-color="#3a3a42"/></linearGradient>
  </defs>
  <circle cx="19" cy="19.8" r="17.6" fill="#34210f" fill-opacity="0.22"/>
  <circle cx="19" cy="19" r="17.6" fill="#ffffff" fill-opacity="0.4"/>
  <circle cx="19" cy="19" r="17" fill="url(#a)"/>
  <circle cx="19" cy="19" r="13" fill="url(#p)"/>
  <g clip-path="url(#c)"><circle cx="19" cy="24.4" r="15.4" fill="none" stroke="#1d1209" stroke-opacity="0.75" stroke-width="7" filter="url(#b)"/></g>
  <path d="M7.4 10.6A14.4 14.4 0 0 1 17 4.7" fill="none" stroke="#ffffff" stroke-opacity="0.42" stroke-width="1.1" stroke-linecap="round"/>`,
);

console.log("✓ estudio:", path.relative(process.cwd(), out));
