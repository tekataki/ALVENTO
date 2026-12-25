import { describe, expect, it } from "vitest";
import { atletas } from "@/data/atletas";
import { athletePromos, findPromo, normalizeCode, PROMOS } from "@/lib/checkout/promo";

describe("códigos de atleta", () => {
  it("cada registro está bien escrito y no choca con otro código", () => {
    const codes = atletas.map((a) => normalizeCode(a.codigo));
    expect(new Set(codes).size).toBe(codes.length);
    for (const a of atletas) {
      expect(a.codigo, a.nombre).toMatch(/^[A-Z0-9]{3,20}$/);
      expect(PROMOS[normalizeCode(a.codigo)], a.codigo).toBeUndefined();
      expect(a.descuento).toBeGreaterThan(0);
      expect(a.descuento).toBeLessThanOrEqual(100);
      expect(a.nombre.trim()).not.toBe("");
    }
  });

  it("los de prueba solo existen en la vista previa y los pausados en ningún lado", () => {
    const test = atletas.filter((a) => a.estado === "prueba").map((a) => normalizeCode(a.codigo));
    const paused = atletas.filter((a) => a.estado === "pausado").map((a) => normalizeCode(a.codigo));
    const inPublic = athletePromos(false).map((p) => p.code);
    const inPreview = athletePromos(true).map((p) => p.code);
    for (const code of test) {
      expect(inPreview).toContain(code);
      expect(inPublic).not.toContain(code);
    }
    for (const code of paused) expect(inPreview).not.toContain(code);
  });

  it("se reconoce aunque se escriba con acentos, espacios o minúsculas", () => {
    expect(findPromo(" dalí 10 ")?.code).toBe("DALI10");
    expect(findPromo("DALI10")?.athlete?.name).toBe("Dalí");
    expect(findPromo("viento15")?.athlete).toBeUndefined();
    expect(findPromo("no-existe")).toBeNull();
    expect(findPromo("")).toBeNull();
  });
});
