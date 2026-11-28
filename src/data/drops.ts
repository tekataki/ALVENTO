/**
 * Drops de ALVENTO (identidad). El estado y la fecha vienen de la capa comercial:
 *   - src/data/commercial.public.ts  → tienda pública (solo datos confirmados)
 *   - src/data/commercial.preview.ts → vista previa (muestra señalada)
 */
import type { Drop } from "@/lib/catalog/types";

export type BaseDrop = Omit<Drop, "status" | "launchAt">;

export const baseDrops: BaseDrop[] = [
  {
    id: "drp_001",
    slug: "drop-001",
    code: "DROP 001",
    name: null,
    sequence: 1,
    launchTimeZone: "America/Mexico_City",
    summary: "Hoodie y pants en felpa de 400 g/m², en negro y gris jaspe. Tallas previstas de S a XL.",
    heroImage: "campana-jardin-h",
    productIds: ["prd_hoodie_estructura_01", "prd_pants_estructura_01"],
  },
  {
    id: "drp_002",
    slug: "drop-002",
    code: "DROP 002",
    name: null,
    sequence: 2,
    launchTimeZone: "America/Mexico_City",
    summary: "El siguiente drop está en preparación.",
    heroImage: null,
    productIds: [],
  },
];
