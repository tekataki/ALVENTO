#!/usr/bin/env node
/**
 * Materiales de la escena del Drop 002 (src/components/drops/vuelta).
 *
 *   npm run vuelta  → public/media/vuelta/{mascara-*,emblema-relieve}.webp
 *
 * - mascara-<foto>: quiénes están adelante (blanco) y qué es fondo (negro). Con ella "Drop 001" y
 *   "002" pasan por detrás de las personas y la foto gana profundidad al mover el mouse. Va en
 *   grises: pesa la mitad que un recorte con color, y el color ya está en la foto.
 * - emblema-relieve: la estrella (rojo) y su órbita (verde) guardadas como distancia a la orilla.
 *   De ahí la escena saca el emblema en 3D a cualquier ángulo, sin bajar los 40 cuadros del giro.
 *
 * Los recortes maestros viven en assets/photos/capas. El de jardin-cerca solo trae hasta la
 * cintura: de ahí para abajo se prolonga, porque las letras nunca llegan tan abajo.
 */
import { mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const capas = path.join(root, "assets/photos/capas");
const out = path.join(root, "public/media/vuelta");
mkdirSync(out, { recursive: true });
const peso = (file) => `${Math.round(statSync(file).size / 1024)} KB`;

// ── Máscaras ─────────────────────────────────────────────────────────────────
const MASCARAS = [
  ["jardin-cerca", "tarde-h", [1200]],
  ["jardin-v", "tarde-v", [720]],
  ["noche-h", "noche-h", [1600]],
  ["noche-v", "noche-v", [900]],
];
for (const [capa, nombre, anchos] of MASCARAS) {
  for (const w of anchos) {
    const file = path.join(out, `mascara-${nombre}-${w}.webp`);
    const { data, info } = await sharp(path.join(capas, `${capa}.webp`)).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 1 } })
      .resize({ width: w })
      .webp({ quality: 82, effort: 6 })
      .toFile(file);
    console.log(`✓ mascara-${nombre}-${w}  ${peso(file)}`);
  }
}

// ── Emblema como relieve ─────────────────────────────────────────────────────
/** Distancia de cada punto a la orilla del trazo, en pixeles: positiva adentro, negativa afuera. */
function distancia(dentro, w, h) {
  const INF = 1e20;
  // Transformada exacta (Felzenszwalb): una pasada por columnas y otra por renglones.
  const linea = (f, n) => {
    const d = new Float64Array(n);
    const v = new Int32Array(n);
    const z = new Float64Array(n + 1);
    let k = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s;
      do {
        const r = v[k];
        s = (f[q] + q * q - (f[r] + r * r)) / (2 * q - 2 * r);
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) ** 2 + f[v[k]];
    }
    return d;
  };
  const campo = (es) => {
    const g = new Float64Array(w * h);
    for (let i = 0; i < g.length; i++) g[i] = es(dentro[i]) ? 0 : INF;
    const col = new Float64Array(h);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) col[y] = g[y * w + x];
      const d = linea(col, h);
      for (let y = 0; y < h; y++) g[y * w + x] = d[y];
    }
    for (let y = 0; y < h; y++) g.set(linea(g.subarray(y * w, y * w + w), w), y * w);
    return g;
  };
  const afuera = campo((v) => v > 127);
  const adentro = campo((v) => v <= 127);
  return Float64Array.from(afuera, (a, i) => Math.sqrt(adentro[i]) - Math.sqrt(a));
}

const { EMBLEMA } = JSON.parse(readFileSync(path.join(root, "assets/marca/marca.json"), "utf8"));
/** Lado de la imagen final y cuántas veces más grande se calcula. */
const LADO = 512;
const VECES = 4;
/** Margen alrededor del trazo, en partes del lado: deja lugar al resplandor. */
const MARGEN = 0.09;
/** Alcance de la distancia guardada, en partes del lado (128 = la orilla). */
const ALCANCE = 0.0625;
const N = LADO * VECES;
const escala = (N * (1 - MARGEN * 2)) / Math.max(EMBLEMA.w, EMBLEMA.h);
const dibuja = async (d) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><rect width="100%" height="100%" fill="#000"/><g transform="translate(${(N - EMBLEMA.w * escala) / 2} ${(N - EMBLEMA.h * escala) / 2}) scale(${escala})" fill="#fff">${d.map((p) => `<path d="${p}"/>`).join("")}</g></svg>`;
  const { data } = await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  const dist = distancia(data, N, N);
  const chico = Buffer.alloc(LADO * LADO);
  for (let y = 0; y < LADO; y++)
    for (let x = 0; x < LADO; x++) {
      let s = 0;
      for (let j = 0; j < VECES; j++) for (let i = 0; i < VECES; i++) s += dist[(y * VECES + j) * N + x * VECES + i];
      chico[y * LADO + x] = Math.max(0, Math.min(255, Math.round(128 + (s / (VECES * VECES) / (ALCANCE * N)) * 127)));
    }
  return chico;
};
const [estrella, orbita] = [await dibuja([EMBLEMA.star]), await dibuja([EMBLEMA.arc1, EMBLEMA.arc2])];
const rgb = Buffer.alloc(LADO * LADO * 3);
for (let i = 0; i < LADO * LADO; i++) {
  rgb[i * 3] = estrella[i];
  rgb[i * 3 + 1] = orbita[i];
}
const relieve = path.join(out, "emblema-relieve.webp");
await sharp(rgb, { raw: { width: LADO, height: LADO, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(relieve);
console.log(`✓ emblema-relieve  ${peso(relieve)}`);

// Dónde queda la estrella dentro del relieve: lo usa vuelta/telon.ts para volar al pecho.
let [x0, y0, x1, y1] = [1, 1, 0, 0];
for (let y = 0; y < LADO; y++)
  for (let x = 0; x < LADO; x++)
    if (estrella[y * LADO + x] > 128) [x0, y0, x1, y1] = [Math.min(x0, x / LADO), Math.min(y0, y / LADO), Math.max(x1, x / LADO), Math.max(y1, y / LADO)];
console.log(`  estrella: centro ${((x0 + x1) / 2).toFixed(4)}, ${((y0 + y1) / 2).toFixed(4)} · ancho ${(x1 - x0).toFixed(4)}`);
