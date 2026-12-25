#!/usr/bin/env node
/**
 * Vueltas de 360° (lo que se gira con el dedo).
 *
 *   npm run giros -- <carpeta con 00.png, 01.png…> <id> [alto=640] [recorte] [al-reves] [espejo]
 *
 * La carpeta trae los cuadros de la vuelta con transparencia: el 00 es el frente y el de en
 * medio la espalda. Sale public/media/giros/<id>/NN.{avif,webp} y se apunta en
 * src/data/giros.generated.json. Si se da un `recorte` ("hoodie-negro"), también arma las fotos
 * nítidas del frente y la espalda, colocadas justo encima del cuadro 00 y del de en medio, para
 * que al parar de girar la prenda se enfoque sin brincar.
 *
 *   npm run giros -- <carpeta con frente.png y espalda.png> persona-orbita 1400
 *
 * Así se arma una persona: dos fotos recortadas del mismo tamaño, con los pies en la misma línea.
 * Se les pinta un contraluz cálido en la orilla para que la ropa negra se despegue de la noche.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [src, id, altoArg = "640", recorte, ...opciones] = process.argv.slice(2);
/** "al-reves": el video gira para el otro lado. "espejo": la espalda va volteada (sin letras). */
const alReves = opciones.includes("al-reves");
const espejo = opciones.includes("espejo");
if (!src || !id) {
  console.error("Uso: npm run giros -- <carpeta> <id> [alto] [recorte]");
  process.exit(1);
}
const alto = Number(altoArg);
const out = path.join(root, "public", "media", "giros", id);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

function apuntar(entry) {
  const manifest = path.join(root, "src", "data", "giros.generated.json");
  const all = existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")) : {};
  all[id] = entry;
  writeFileSync(manifest, `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
}

/** Contraluz: una orilla de luz cálida donde el cuerpo da la vuelta. */
async function contraluz(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const alfa = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) alfa[i] = data[i * 4 + 3];
  const suave = async (sigma) => (await sharp(alfa, { raw: { width: w, height: h, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer());
  const cerca = await suave(h / 420);
  const lejos = await suave(h / 110);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (alfa[i] < 8) continue;
      for (const [campo, fuerza, luz] of [[cerca, 1.15, [255, 214, 158]], [lejos, 0.5, [214, 150, 92]]]) {
        // Hacia dónde da la orilla. El reflector está atrás a la izquierda; a la derecha solo rebota.
        const gx = (campo[i + 1] - campo[i - 1]) / 255, gy = (campo[i + w] - campo[i - w]) / 255;
        const lado = Math.max(0, gx) + Math.max(0, -gx) * 0.34 + Math.max(0, gy) * 0.75;
        const k = Math.min(0.85, lado * (h / 26) * fuerza * 0.5) * Math.pow(1 - campo[i] / 255, 0.55);
        if (k <= 0.004) continue;
        for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.min(255, data[i * 4 + c] + (luz[c] - data[i * 4 + c] * 0.35) * k);
      }
    }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

if (existsSync(path.join(src, "frente.png"))) {
  const m = await sharp(path.join(src, "frente.png")).metadata();
  const altos = [640, 1000, Math.min(1400, m.height)];
  let peso = 0;
  for (const lado of ["frente", "espalda"]) {
    const png = await contraluz(path.join(src, `${lado}.png`));
    for (const t of altos) {
      const nm = path.join(out, `${lado}-${t}`);
      await sharp(png).resize({ height: t }).avif({ quality: 56, effort: 6 }).toFile(`${nm}.avif`);
      await sharp(png).resize({ height: t }).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(`${nm}.webp`);
      if (t === altos[1]) peso += statSync(`${nm}.avif`).size / 1024;
    }
  }
  apuntar({ n: 2, w: m.width, h: m.height, base: `/media/giros/${id}`, ext: ["avif", "webp"], fotos: altos });
  console.log(id, "persona", `${m.width}×${m.height}`, `${Math.round(peso)} KB las dos fotos medianas en AVIF`);
  process.exit(0);
}

const files = readdirSync(src)
  .filter((f) => /^\d+\.png$/.test(f))
  .sort((a, b) => parseInt(a) - parseInt(b));
if (alReves) files.push(...files.splice(1).reverse());
const n = files.length;
const meta = await sharp(path.join(src, files[0])).metadata();
const ancho = Math.round((meta.width / meta.height) * alto);

/** Caja de lo que no es transparente, en fracción del lienzo. */
async function caja(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, x1 = 0, y0 = info.height, y1 = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 110) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return { x: x0 / info.width, y: y0 / info.height, w: (x1 - x0 + 1) / info.width, h: (y1 - y0 + 1) / info.height, px: { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
}

const kb = {};
const sum = (f, t) => (kb[t] = (kb[t] ?? 0) + statSync(f).size / 1024);
await Promise.all(
  files.map(async (f, i) => {
    const nm = path.join(out, String(i).padStart(2, "0"));
    const img = sharp(path.join(src, f)).resize(ancho, alto, { fit: "fill", kernel: "lanczos3" });
    await img.clone().avif({ quality: 50, effort: 5 }).toFile(`${nm}.avif`);
    await img.clone().webp({ quality: 74, alphaQuality: 86, effort: 5 }).toFile(`${nm}.webp`);
    sum(`${nm}.avif`, "avif");
    sum(`${nm}.webp`, "webp");
  }),
);

const entry = { n, w: ancho, h: alto, base: `/media/giros/${id}`, ext: ["avif", "webp"] };

if (recorte) {
  const masters = path.join(root, "assets", "photos", "recortes");
  const lienzo = 1200;
  entry.fotos = [];
  for (const [lado, cuadro] of [["frente", 0], ["espalda", n / 2]]) {
    const master = [".png", ".webp"].map((e) => path.join(masters, `${recorte}-${lado}${e}`)).find(existsSync);
    if (!master) throw new Error(`No está ${recorte}-${lado} en assets/photos/recortes`);
    const a = await caja(path.join(src, files[cuadro]));
    const b = await caja(master);
    // Se acomoda la foto nítida a la altura del cuadro y centrada en él, sin deformarla.
    const h = Math.round(a.h * lienzo);
    const w = Math.round((h * b.px.w) / b.px.h);
    const pieza = await sharp(master)
      .extract({ left: b.px.x0, top: b.px.y0, width: b.px.w, height: b.px.h })
      .flop(espejo && lado === "espalda")
      .resize(w, h, { fit: "fill", kernel: "lanczos3" })
      .png()
      .toBuffer();
    const lx = Math.round(lienzo * (meta.width / meta.height));
    const lona = await sharp({ create: { width: lx, height: lienzo, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: pieza, left: Math.max(0, Math.round((a.x + a.w / 2) * lx - w / 2)), top: Math.round(a.y * lienzo) }])
      .png()
      .toBuffer();
    for (const t of [480, 800, 1200]) {
      const nm = path.join(out, `${lado}-${t}`);
      await sharp(lona).resize({ height: t }).avif({ quality: 58, effort: 6 }).toFile(`${nm}.avif`);
      await sharp(lona).resize({ height: t }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${nm}.webp`);
    }
    console.log(lado, "proporción foto/cuadro", (b.px.w / b.px.h / (a.px.w / a.px.h)).toFixed(3));
  }
  entry.fotos = [480, 800, 1200];
}

apuntar(entry);
console.log(id, `${n} cuadros de ${ancho}×${alto}`, Object.entries(kb).map(([t, v]) => `${t} ${Math.round(v)} KB`).join(" · "));
