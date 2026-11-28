#!/usr/bin/env node
/**
 * Convierte el wordmark tipográfico "ALVENTO" (Archivo ExtraBold, licencia OFL) en
 * trazos SVG. Así el nombre es legible en el primer cuadro de la intro sin esperar
 * la fuente, y la capa negra y la blanca comparten exactamente la misma geometría.
 *
 *   node scripts/build-wordmark.mjs   → src/data/wordmark.generated.ts
 *
 * El espaciado óptico se ajusta por par de letras en `TRACK` (unidades de 1/1000 em).
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fontFile = path.join(root, "node_modules/@fontsource/archivo/files/archivo-latin-800-normal.woff");
const buffer = readFileSync(fontFile);
const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

const TEXT = "ALVENTO";
const SIZE = 1000; // unidades de diseño = 1 em
const BASE_TRACK = 45; // +0.045 em: mayúsculas con aire
// Ajustes ópticos por par (se suman al tracking base).
const TRACK = { AL: -10, LV: -55, VE: -10, EN: 0, NT: -5, TO: -10 };

let x = 0;
const parts = [];
const glyphs = [...TEXT].map((ch) => font.charToGlyph(ch));
for (let i = 0; i < glyphs.length; i++) {
  const glyph = glyphs[i];
  const p = glyph.getPath(x, 0, SIZE);
  parts.push(p.toPathData({ decimalPlaces: 1, flipY: false }));
  const next = glyphs[i + 1];
  const kern = next ? font.getKerningValue(glyph, next) * (SIZE / font.unitsPerEm) : 0;
  const pair = TEXT[i] + (TEXT[i + 1] ?? "");
  const track = next ? BASE_TRACK + (TRACK[pair] ?? 0) : 0;
  x += glyph.advanceWidth * (SIZE / font.unitsPerEm) + kern + track;
}

// Caja real del trazo (sin el espacio lateral de la primera y última letra).
const full = new opentype.Path();
for (let i = 0, cx = 0; i < glyphs.length; i++) {
  const g = glyphs[i];
  full.extend(g.getPath(cx, 0, SIZE));
  const next = glyphs[i + 1];
  const kern = next ? font.getKerningValue(g, next) * (SIZE / font.unitsPerEm) : 0;
  const pair = TEXT[i] + (TEXT[i + 1] ?? "");
  cx += g.advanceWidth * (SIZE / font.unitsPerEm) + kern + (next ? BASE_TRACK + (TRACK[pair] ?? 0) : 0);
}
const box = full.getBoundingBox();
const vb = [box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1].map((n) => Math.round(n * 10) / 10);

const out = `/* Generado por scripts/build-wordmark.mjs (Archivo ExtraBold · OFL). No editar a mano. */
export const WORDMARK = {
  text: ${JSON.stringify(TEXT)},
  viewBox: ${JSON.stringify(vb.join(" "))},
  width: ${vb[2]},
  height: ${vb[3]},
  d: ${JSON.stringify(parts.join(" "))},
} as const;
`;
writeFileSync(path.join(root, "src/data/wordmark.generated.ts"), out);
console.log(`Wordmark ${TEXT}: viewBox ${vb.join(" ")} (relación ${(vb[2] / vb[3]).toFixed(2)}:1)`);

// ── Ícono: la "A" del wordmark, blanca sobre negro ───────────────────────────
const a = font.charToGlyph("A");
const aPath = a.getPath(0, 0, SIZE);
const ab = aPath.getBoundingBox();
const aw = ab.x2 - ab.x1;
const ah = ab.y2 - ab.y1;
const ICON = 1000;
const scale = (ICON * 0.56) / Math.max(aw, ah);
const tx = (ICON - aw * scale) / 2 - ab.x1 * scale;
const ty = (ICON - ah * scale) / 2 - ab.y1 * scale;
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ICON} ${ICON}"><rect width="${ICON}" height="${ICON}" rx="220" fill="#050505"/><path fill="#fff" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${scale.toFixed(4)})" d="${aPath.toPathData({ decimalPlaces: 1 })}"/></svg>\n`;
writeFileSync(path.join(root, "src/app/icon.svg"), icon);
const sharp = (await import("sharp")).default;
await sharp(Buffer.from(icon.replace('rx="220"', 'rx="0"'))).resize(180, 180).png().toFile(path.join(root, "src/app/apple-icon.png"));
console.log("Íconos: src/app/icon.svg y src/app/apple-icon.png");
