import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/data/giros.generated.json";
import { baseProducts } from "@/data/products";
import { getGiro, giroId, type GiroEntry } from "@/lib/giros";

const publico = (p: string) => path.join(process.cwd(), "public", p);

describe("vueltas de 360°", () => {
  it("todos los cuadros y fotos del manifiesto existen", () => {
    for (const [id, g] of Object.entries(manifest as unknown as Record<string, GiroEntry>)) {
      for (const ext of g.ext) {
        if (g.n > 2) for (let i = 0; i < g.n; i++) expect(existsSync(publico(`${g.base}/${String(i).padStart(2, "0")}.${ext}`)), `${id} ${i}.${ext}`).toBe(true);
        for (const lado of ["frente", "espalda"]) for (const t of g.fotos ?? []) expect(existsSync(publico(`${g.base}/${lado}-${t}.${ext}`)), `${id} ${lado}-${t}.${ext}`).toBe(true);
      }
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
