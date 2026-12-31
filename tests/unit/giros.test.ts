import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { tandas } from "@/components/giro/cuadros";
import manifest from "@/data/giros.generated.json";
import { baseProducts } from "@/data/products";
import { getGiro, giroId, type GiroEntry } from "@/lib/giros";

const publico = (p: string) => path.join(process.cwd(), "public", p);

/** Silueta de una imagen, en chico. */
const silueta = (file: string) => sharp(file).resize(180, 180, { fit: "fill" }).ensureAlpha().extractChannel(3).raw().toBuffer();

describe("vueltas de 360°", () => {
  it("todos los cuadros y fotos del manifiesto existen", () => {
    for (const [id, g] of Object.entries(manifest as unknown as Record<string, GiroEntry>)) {
      for (const ext of g.ext) {
        if (g.n > 2) for (let i = 0; i < g.n; i++) expect(existsSync(publico(`${g.base}/${String(i).padStart(2, "0")}.${ext}`)), `${id} ${i}.${ext}`).toBe(true);
        for (const lado of ["frente", "espalda"]) for (const t of g.fotos ?? []) expect(existsSync(publico(`${g.base}/${lado}-${t}.${ext}`)), `${id} ${lado}-${t}.${ext}`).toBe(true);
      }
    }
  });

  it("al parar, la foto que se enfoca cae exacta sobre el último cuadro (no se ven dos)", async () => {
    for (const [id, g] of Object.entries(manifest as unknown as Record<string, GiroEntry>)) {
      if (!g.fotos) continue;
      for (const [lado, i] of [["frente", 0], ["espalda", g.n / 2]] as const) {
        const [cuadro, foto] = await Promise.all([silueta(publico(`${g.base}/${String(i).padStart(2, "0")}.webp`)), silueta(publico(`${g.base}/${lado}-${g.fotos[0]}.webp`))]);
        let juntas = 0;
        let todo = 0;
        for (let k = 0; k < cuadro.length; k++) {
          juntas += Math.min(cuadro[k]!, foto[k]!);
          todo += Math.max(cuadro[k]!, foto[k]!);
        }
        expect((1 - juntas / todo) * 100, `${id} ${lado}: % de silueta distinta`).toBeLessThan(1);
      }
    }
  });

  it("primero se bajan los reposos y con eso ya se puede girar", () => {
    for (const n of [48, 60]) {
      const [primera, ...resto] = tandas(n);
      // De frente y de espalda: de ahí salen y ahí terminan todas las vueltas, así no brincan al arrancar.
      expect(primera!.slice(0, 2)).toEqual([0, n / 2]);
      const orden = [primera!, ...resto].flat();
      expect(new Set(orden).size).toBe(n);
      expect(orden).toHaveLength(n);
      // Con la primera tanda nunca falta un cuadro a más de dos lugares.
      for (let i = 0; i < n; i++) expect(Math.min(...primera!.map((k) => Math.min(Math.abs(k - i), n - Math.abs(k - i))))).toBeLessThanOrEqual(2);
    }
  });

  it("las cuatro personas dan la vuelta completa", () => {
    const gente = Object.entries(manifest as unknown as Record<string, GiroEntry>).filter(([id]) => id.startsWith("persona-"));
    expect(gente).toHaveLength(4);
    for (const [id, g] of gente) {
      expect(g.n, id).toBeGreaterThan(2);
      expect(g.n % 2, id).toBe(0);
      expect(g.fotos?.length, id).toBeGreaterThan(0);
    }
  });

  it("cada prenda recortada se puede girar completa", () => {
    for (const product of baseProducts) {
      for (const color of product.colors) {
        if (!color.cutout) continue;
        const giro = getGiro(giroId(color.cutout.front));
        expect(giro, `${product.name} ${color.name}`).not.toBeNull();
        // Par: el cuadro de en medio es la espalda exacta.
        expect(giro!.n % 2).toBe(0);
        expect(giro!.n).toBeGreaterThan(2);
      }
    }
  });
});
