#!/usr/bin/env node
/**
 * Convierte assets/marca/marca.json (los trazos originales del Illustrator "Drop Completo
 * Alvento") en src/data/marca.generated.ts.
 *
 *   npm run marca
 *
 * - WORDMARK: "ALVENTO" con las puntas de la estrella que asoman arriba y abajo.
 * - EMBLEMA: estrella asimétrica y sus dos arcos de órbita, por separado para animarlos.
 * - FRASE: "Let the wind carry you" en letra de firma.
 * - FIRMA: "Alvento" como va bordada en el pants.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const marca = JSON.parse(readFileSync(path.join(root, "assets/marca/marca.json"), "utf8"));
const out = `/* Generado por scripts/build-marca.mjs con los trazos originales de ALVENTO. No editar a mano. */
export const WORDMARK = ${JSON.stringify(marca.WORDMARK)} as const;

export const EMBLEMA = ${JSON.stringify(marca.EMBLEMA)} as const;

export const FIRMA = ${JSON.stringify(marca.FIRMA)} as const;
`;
writeFileSync(path.join(root, "src/data/marca.generated.ts"), out);
// La frase pesa más: va como archivo para no cargarla en el JavaScript.
const { w, h, d } = marca.FRASE;
writeFileSync(
  path.join(root, "public/media/frase.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path fill="#EFE8DA" d="${d}"/></svg>\n`,
);
console.log("✓ src/data/marca.generated.ts y public/media/frase.svg");
