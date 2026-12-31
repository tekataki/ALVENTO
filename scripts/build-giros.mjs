#!/usr/bin/env node
/**
 * Vueltas de 360° (lo que se gira con el dedo).
 *
 *   npm run giros -- <carpeta con 00.png, 01.png…> <id> [alto=640] [recorte] [al-reves] [espejo] [sin-blancos]
 *
 * La carpeta trae los cuadros de la vuelta con transparencia: el 00 es el frente y el de en
 * medio la espalda. Sale public/media/giros/<id>/NN.{avif,webp} y se apunta en
 * src/data/giros.generated.json. Si se da un `recorte` ("hoodie-negro"), también arma las fotos
 * nítidas del frente y la espalda en la postura exacta del cuadro 00 y del de en medio, para que al
 * parar de girar la prenda se enfoque sin encimarse (lib-reposo.mjs).
 *
 *   npm run giros -- <carpeta con frente.png y espalda.png> persona-orbita [alto=1000]
 *
 * Así se arma una persona: dos fotos recortadas del mismo tamaño, con los pies en la misma línea.
 * Si la carpeta trae además 00.png, 01.png… (la vuelta completa, en el mismo lienzo), gira en
 * 360°; si no, se voltea con las dos fotos. A todo se le pinta un contraluz cálido en la orilla
 * para que la ropa negra se despegue de la noche.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { aSharp, enfoca, entona, lee, sinBlancos } from "./lib-reposo.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [src, id, altoArg = "640", recorte, ...opciones] = process.argv.slice(2);
/** "al-reves": el video gira para el otro lado. "espejo": la espalda va volteada (sin letras). */
const alReves = opciones.includes("al-reves");
const espejo = opciones.includes("espejo");
/** "sin-blancos": quita restos del fondo del video. Solo para ropa oscura sin nada blanco. */
const limpiar = opciones.includes("sin-blancos");
if (!src || !id) {
  console.error("Uso: npm run giros -- <carpeta> <id> [alto] [recorte]");
  process.exit(1);
}
const alto = Number(altoArg);
const cuadrosDe = (dir) =>
  readdirSync(dir)
    .filter((f) => /^\d+\.png$/.test(f))
    .sort((a, b) => parseInt(a) - parseInt(b));

// Se revisa antes de tocar lo publicado: con una carpeta mal escrita no se borra nada.
const esPersona = existsSync(path.join(src, "frente.png"));
if (!existsSync(src) || (esPersona ? !existsSync(path.join(src, "espalda.png")) : cuadrosDe(src).length < 2)) {
  console.error(`En ${src} no están los cuadros (00.png, 01.png…) ni frente.png con espalda.png. No se cambió nada.`);
  process.exit(1);
}

/** Se arma aparte y se cambia de un jalón al final: si algo truena, lo publicado sigue completo. */
const publicada = path.join(root, "public", "media", "giros", id);
const out = `${publicada}.nueva`;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

function apuntar(entry) {
  rmSync(publicada, { recursive: true, force: true });
  cpSync(out, publicada, { recursive: true });
  rmSync(out, { recursive: true, force: true });
  const manifest = path.join(root, "src", "data", "giros.generated.json");
  const all = existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")) : {};
  if (JSON.stringify(all[id]) === JSON.stringify(entry)) return;
  all[id] = entry;
  const texto = `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`;
  // Con varias vueltas a la vez (u OneDrive subiendo el archivo) a veces está ocupado: se espera tantito.
  for (let intento = 0; ; intento++) {
    try {
      writeFileSync(manifest, texto);
      return;
    } catch (error) {
      if (intento > 20) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150);
    }
  }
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
  for (let y = 1; y < h - 1; y++) {
    // En la cara la luz ancha se come las facciones: ahí casi solo queda el filo.
    const ancha = 0.15 + 0.35 * Math.min(1, Math.max(0, (y / h - 0.13) / 0.05));
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (alfa[i] < 8) continue;
      for (const [campo, fuerza, luz] of [[cerca, 1.15, [255, 214, 158]], [lejos, ancha, [214, 150, 92]]]) {
        // Hacia dónde da la orilla. El reflector está atrás a la izquierda; a la derecha solo rebota.
        const gx = (campo[i + 1] - campo[i - 1]) / 255, gy = (campo[i + w] - campo[i - w]) / 255;
        const lado = Math.max(0, gx) + Math.max(0, -gx) * 0.34 + Math.max(0, gy) * 0.75;
        const k = Math.min(0.85, lado * (h / 26) * fuerza * 0.5) * Math.pow(1 - campo[i] / 255, 0.55);
        if (k <= 0.004) continue;
        for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.min(255, data[i * 4 + c] + (luz[c] - data[i * 4 + c] * 0.35) * k);
      }
    }
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

if (esPersona) {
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
  const vuelta = cuadrosDe(src);
  const h = vuelta.length ? Number(process.argv[4] ?? 1000) : m.height;
  const w = Math.round((m.width / m.height) * h);
  let cuadros = 0;
  await Promise.all(
    vuelta.map(async (f, i) => {
      const nm = path.join(out, String(i).padStart(2, "0"));
      const img = sharp(await contraluz(path.join(src, f))).resize(w, h, { fit: "fill", kernel: "lanczos3" });
      await img.clone().avif({ quality: 50, effort: 5 }).toFile(`${nm}.avif`);
      await img.clone().webp({ quality: 74, alphaQuality: 90, effort: 5 }).toFile(`${nm}.webp`);
      cuadros += statSync(`${nm}.avif`).size / 1024;
    }),
  );
  apuntar({ n: vuelta.length || 2, w, h, base: `/media/giros/${id}`, ext: ["avif", "webp"], fotos: altos });
  console.log(id, vuelta.length ? `${vuelta.length} cuadros de ${w}×${h}, ${Math.round(cuadros)} KB en AVIF` : "de frente y de espalda", `· fotos medianas ${Math.round(peso)} KB`);
  process.exit(0);
}

const files = cuadrosDe(src);
if (alReves) files.push(...files.splice(1).reverse());
const n = files.length;
const meta = await sharp(path.join(src, files[0])).metadata();
const ancho = Math.round((meta.width / meta.height) * alto);

const cuadro = async (i) => {
  const img = await lee(path.join(src, files[i]));
  return limpiar ? sinBlancos(img) : img;
};
const entry = { n, w: ancho, h: alto, base: `/media/giros/${id}`, ext: ["avif", "webp"] };

/** Las fotos nítidas, ya en la postura en la que para la vuelta. */
const focos = new Map();
if (recorte) {
  if (meta.width !== meta.height) throw new Error("Con recorte, los cuadros tienen que ser cuadrados");
  const masters = path.join(root, "assets", "photos", "recortes");
  for (const [lado, c] of [["frente", 0], ["espalda", n / 2]]) {
    const master = [".png", ".webp"].map((e) => path.join(masters, `${recorte}-${lado}${e}`)).find(existsSync);
    if (!master) throw new Error(`No está ${recorte}-${lado} en assets/photos/recortes`);
    const foto = await lee(await sharp(master).flop(espejo && lado === "espalda").png().toBuffer());
    const foco = await enfoca(await cuadro(c), foto);
    focos.set(c, { lado, ...foco });
    console.log(`${id} ${lado}: la foto venía ladeada ${foco.ladeo.toFixed(1)}° · dibujo calcado al ${(foco.calca * 100).toFixed(0)} % · foto en el ${foco.cubre.toFixed(0)} % de la prenda`);
  }
}

/** El tono de los cuadros va del de la foto de frente al de la espalda. */
const tonoDe = (i) => {
  if (!focos.size) return null;
  const f = (1 + Math.cos((2 * Math.PI * i) / n)) / 2;
  return focos.get(0).tono.map((v, c) => v * f + focos.get(n / 2).tono[c] * (1 - f));
};

const kb = {};
const sum = (f, t) => (kb[t] = (kb[t] ?? 0) + statSync(f).size / 1024);
for (let i = 0; i < n; i++) {
  const tono = tonoDe(i);
  // El cuadro en el que para ES la foto, más chica: por eso no se ve el cambio.
  const img = focos.get(i)?.imagen ?? (tono ? entona(await cuadro(i), tono) : await cuadro(i));
  const nm = path.join(out, String(i).padStart(2, "0"));
  const lista = sharp(await aSharp(img).png().toBuffer()).resize(ancho, alto, { fit: "fill", kernel: "lanczos3" });
  await Promise.all([lista.clone().avif({ quality: 50, effort: 5 }).toFile(`${nm}.avif`), lista.clone().webp({ quality: 74, alphaQuality: 86, effort: 5 }).toFile(`${nm}.webp`)]);
  sum(`${nm}.avif`, "avif");
  sum(`${nm}.webp`, "webp");
}

if (focos.size) {
  entry.fotos = [480, 800, 1200];
  for (const { lado, imagen } of focos.values()) {
    const grande = await aSharp(imagen).png().toBuffer();
    for (const t of entry.fotos) {
      const nm = path.join(out, `${lado}-${t}`);
      await sharp(grande).resize({ height: t }).avif({ quality: 58, effort: 6 }).toFile(`${nm}.avif`);
      await sharp(grande).resize({ height: t }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${nm}.webp`);
    }
  }
}

apuntar(entry);
console.log(id, `${n} cuadros de ${ancho}×${alto}`, Object.entries(kb).map(([t, v]) => `${t} ${Math.round(v)} KB`).join(" · "));
