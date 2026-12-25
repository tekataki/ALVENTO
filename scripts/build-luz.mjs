#!/usr/bin/env node
/**
 * La luz del estudio: un reflector sobre la pared, que se apaga hacia los cuatro lados hasta
 * desaparecer en la noche. Lleva transparencia, así que se pone encima de cualquier sección sin
 * que se vea una orilla.
 *
 *   npm run luz  → public/media/luz/{pared,pared-alta,tarde}.{avif,webp}
 *
 * Va como imagen y no como degradado de CSS: el grano de la pared evita que en lo oscuro se
 * vean franjas, y el navegador no se detiene a preparar degradados mientras bajas.
 */
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "media", "luz");
mkdirSync(out, { recursive: true });

// ── Ruido de valores en varias octavas: la pared está resanada a mano, no es lisa ─────
function azar(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ruido(seed, lado = 256) {
  const r = azar(seed);
  const g = Float32Array.from({ length: lado * lado }, () => r());
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = s(x - xi), fy = s(y - yi);
    const at = (a, b) => g[(((b % lado) + lado) % lado) * lado + (((a % lado) + lado) % lado)];
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
}
const n1 = ruido(7), n2 = ruido(21), n3 = ruido(33), fino = azar(5);
const suave = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * u * (u * (u * 6 - 15) + 10); };

/**
 * @param luz   color donde pega de lleno
 * @param medio color a media sombra
 * @param c     centro y radios del charco de luz, en fracción del lienzo
 */
async function pared(nombre, w, h, luz, medio, c, anchos) {
  const data = Buffer.alloc(w * h * 4);
  const k = 1400;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1), v = y / (h - 1);
      // La luz entra de arriba a la izquierda: el charco va un poco de lado.
      const dx = (u - c.x - (v - c.y) * 0.05) / c.rx, dy = (v - c.y) / (v < c.y ? c.ry : c.ry * 1.12);
      // Más ancha que un óvalo: las prendas de las orillas también quedan alumbradas.
      const d = Math.pow(Math.pow(Math.abs(dx), 3) + Math.pow(Math.abs(dy), 2.2), 1 / 2.5);
      const px = (x / w) * k, py = (y / h) * k * (h / w);
      const manchas = (n1(px / 170, py / 150) - 0.5) * 0.9 + (n2(px / 46, py / 40) - 0.5) * 0.5 + (n3(px / 9, py / 8) - 0.5) * 0.22;
      const relieve = (n3(px / 9 + 0.35, py / 8 + 0.35) - n3(px / 9, py / 8)) * 0.5;
      const brillo = suave(1 - d * 0.86) * (1 + manchas * 0.12) + relieve * 0.05;
      // Se apaga antes de llegar a la orilla, siempre.
      const orilla = Math.min(suave(u / 0.12), suave((1 - u) / 0.12), suave(v / 0.16), suave((1 - v) / 0.16));
      const a = suave(1.06 - d) * orilla;
      const i = (y * w + x) * 4;
      const g = (fino() - 0.5) * 5;
      for (let j = 0; j < 3; j++) data[i + j] = Math.max(0, Math.min(255, medio[j] + (luz[j] - medio[j]) * Math.min(1.08, Math.max(0, brillo)) + g + manchas * 9));
      data[i + 3] = Math.max(0, Math.min(255, Math.round(a * 255 + (fino() - 0.5) * 2.4)));
    }
  const img = sharp(data, { raw: { width: w, height: h, channels: 4 } });
  const png = await img.png().toBuffer();
  for (const an of anchos) {
    await sharp(png).resize(an).avif({ quality: 74, effort: 6, chromaSubsampling: "4:4:4" }).toFile(path.join(out, `${nombre}-${an}.avif`));
    await sharp(png).resize(an).webp({ quality: 62, alphaQuality: 100, effort: 6 }).toFile(path.join(out, `${nombre}-${an}.webp`));
    console.log(nombre, an, ["avif", "webp"].map((e) => `${e} ${Math.round(statSync(path.join(out, `${nombre}-${an}.${e}`)).size / 1024)} KB`).join(" · "));
  }
}

const arena = [214, 190, 168], sombraArena = [112, 84, 62];
await pared("pared", 1920, 1080, arena, sombraArena, { x: 0.5, y: 0.47, rx: 0.6, ry: 0.54 }, [1280, 1920]);
await pared("pared-alta", 900, 1240, arena, sombraArena, { x: 0.5, y: 0.45, rx: 0.64, ry: 0.52 }, [600, 900]);
await pared("tarde", 1920, 1080, [226, 176, 122], [96, 66, 45], { x: 0.5, y: 0.47, rx: 0.6, ry: 0.54 }, [1280, 1920]);
await pared("tarde-alta", 900, 1240, [226, 176, 122], [96, 66, 45], { x: 0.5, y: 0.45, rx: 0.64, ry: 0.52 }, [600, 900]);
