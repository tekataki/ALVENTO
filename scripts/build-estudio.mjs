#!/usr/bin/env node
/**
 * La sombra bajo la prenda, la etiqueta que cuelga (papel, herrajes) y la luz que tiene atrás. (La luz de la pared la hace
 * scripts/build-luz.mjs.)
 *
 *   npm run estudio  → src/assets/estudio/{sombra,clavo,ojillo,halo,papel,tarjeta,avance,cifra,anillo,sol,brillo,penumbra,gancho,gancho-sombra}.webp
 *
 * Van como imagen y no como degradado de CSS para que el navegador no se detenga a preparar
 * los degradados la primera vez que bajas (se notaba un tirón). Pesan menos de 3 KB cada una; el
 * gancho del carrito vacío, que es un render, unos 25 KB.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "assets", "estudio");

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

await shadow("sombra", [58, 38, 26], 256, 64, 150);

// ── Degradados que en CSS trababan el primer scroll ───────────────────────────
const rgba = (c) => (c.startsWith("#") ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(1) : c.match(/[\d.]+/g).map(Number));
function parada(paradas, t) {
  if (t <= paradas[0][0]) return paradas[0][1];
  for (let i = 1; i < paradas.length; i++) {
    const [t1, c1] = paradas[i];
    const [t0, c0] = paradas[i - 1];
    // Se mezcla premultiplicado, como CSS: lo transparente no ensucia el color.
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      const al = c0[3] + (c1[3] - c0[3]) * k;
      return [0, 1, 2].map((j) => (al ? (c0[j] * c0[3] * (1 - k) + c1[j] * c1[3] * k) / al : c1[j])).concat(al);
    }
  }
  return paradas.at(-1)[1];
}
async function degradado(name, w, h, donde, lista) {
  const paradas = lista.map(([t, c]) => [t, rgba(c)]);
  const data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = parada(paradas, donde((x + 0.5) / w, (y + 0.5) / h));
      // Un grano mínimo evita franjas al estirarla.
      const g = (Math.random() - 0.5) * 1.6;
      for (let j = 0; j < 3; j++) data[(y * w + x) * 4 + j] = Math.max(0, Math.min(255, Math.round(c[j] + g)));
      data[(y * w + x) * 4 + 3] = Math.max(0, Math.min(255, Math.round(c[3] * 255 + (c[3] > 0.004 ? g * 0.6 : 0))));
    }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 92, alphaQuality: 100, smartSubsample: true }).toFile(path.join(out, `${name}.webp`));
}
/** Avance de un linear-gradient(<grados>) en una caja de w × h. */
const lineal = (grados, w, h) => {
  const a = (grados * Math.PI) / 180;
  const largo = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
  return (u, v) => 0.5 + ((u - 0.5) * w * Math.sin(a) - (v - 0.5) * h * Math.cos(a)) / largo;
};
await degradado("halo", 320, 320, (u, v) => Math.hypot(u - 0.5, v - 0.5) * 2, [
  [0, "rgba(244, 204, 150, 0.7)"],
  [0.26, "rgba(230, 180, 120, 0.5)"],
  [0.54, "rgba(190, 134, 78, 0.24)"],
  [0.79, "rgba(146, 96, 52, 0.075)"],
  [1, "rgba(146, 96, 52, 0)"],
]);
await degradado("papel", 198, 280, lineal(166, 198, 280), [[0, "#fbf5ea"], [0.46, "#efe8da"], [1, "#dfd2be"]]);
await degradado("avance", 96, 4, (u) => u, [[0, "#f0b667"], [0.6, "#efe8da"], [1, "#efe8da"]]);
await degradado("cifra", 300, 100, lineal(98, 300, 100), [[0, "#cfc4b2"], [0.34, "#efe8da"], [0.66, "#fff6e6"], [1.18, "#f0b667"]]);
// La órbita del descuento: un aro fino con su cometa. Se calcula suave para que no salga escalonado.
{
  const n = 960;
  const data = Buffer.alloc(n * n * 4);
  const cometa = [[0, "rgba(240, 182, 103, 0.2)"], [170 / 360, "rgba(240, 182, 103, 0.2)"], [300 / 360, "rgba(240, 182, 103, 0.7)"], [354 / 360, "rgba(255, 246, 226, 1)"], [1, "rgba(240, 182, 103, 0.2)"]].map(([t, c]) => [t, rgba(c)]);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - n / 2;
      const dy = y + 0.5 - n / 2;
      const aro = Math.max(0, 1 - Math.abs(Math.hypot(dx, dy) - (n / 2 - 5)) / 2.6);
      if (!aro) continue;
      const c = parada(cometa, ((Math.atan2(dx, -dy) / (2 * Math.PI)) % 1 + 1) % 1);
      data.set([c[0], c[1], c[2], Math.round(c[3] * Math.min(1, aro * 1.5) * 255)], (y * n + x) * 4);
    }
  await sharp(data, { raw: { width: n, height: n, channels: 4 } }).webp({ quality: 90, alphaQuality: 90 }).toFile(path.join(out, "anillo.webp"));
}
const redondo = (u, v) => Math.hypot(u - 0.5, v - 0.5) * 2;
// Escena del 002: el sol, el brillo de la estrella y las sombras que ayudan a leer.
await degradado("sol", 256, 256, redondo, [[0, "rgba(255, 196, 108, 0.5)"], [0.45, "rgba(250, 158, 66, 0.2)"], [1, "rgba(240, 130, 50, 0)"]]);
await degradado("brillo", 256, 256, redondo, [[0, "rgba(255, 232, 196, 0.34)"], [0.42, "rgba(255, 214, 150, 0.1)"], [1, "rgba(255, 214, 150, 0)"]]);
await degradado("penumbra", 256, 256, redondo, [[0, "rgba(11, 9, 8, 0.66)"], [0.52, "rgba(11, 9, 8, 0.4)"], [1, "rgba(11, 9, 8, 0)"]]);
await degradado("tarjeta", 240, 152, lineal(128, 240, 152), [[0, "#3a2d22"], [0.48, "#14100d"], [1, "#2b211a"]]);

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

// ── El gancho del carrito vacío ──────────────────────────────────────────────
// El maestro sale de Blender (gancho.py, en la carpeta de animaciones de Dalí). Su sombra es la
// misma silueta, desenfocada desde aquí para que el navegador no tenga que calcularla.
const gancho = path.resolve(out, "..", "..", "..", "assets", "estudio", "gancho.webp");
await sharp(gancho).resize({ width: 1060 }).webp({ quality: 82, alphaQuality: 92, effort: 6 }).toFile(path.join(out, "gancho.webp"));
{
  const w = 212;
  const aire = 16;
  const { data, info } = await sharp(gancho).resize({ width: w }).extractChannel(3).extend({ top: aire, bottom: aire, left: aire, right: aire, background: "#000" }).blur(4).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  const rgba4 = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) rgba4.set([10, 6, 3, Math.round(data[i] * 0.78)], i * 4);
  await sharp(rgba4, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 60, alphaQuality: 80, effort: 6 }).toFile(path.join(out, "gancho-sombra.webp"));
}

console.log("✓ estudio:", path.relative(process.cwd(), out));
