/**
 * Drops de ALVENTO (identidad). El estado y la fecha vienen de la capa comercial
 * (src/data/commercial.ts):
 *   - publicLayer  → tienda pública (solo datos confirmados)
 *   - previewLayer → vista previa (muestra señalada)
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

/**
 * Capítulo editorial de cada drop: fotos con su etiqueta (chip) y los colores
 * confirmados. Solo se muestra si el catálogo publica el drop (no borrador).
 */
export interface DropShot {
  image: string;
  chip: string;
  /** Punto focal opcional para el recorte (en % de la foto). */
  focal?: [number, number];
}

export interface DropChapter {
  shots: DropShot[];
  colors: string;
}

export const dropChapters: Record<string, DropChapter> = {
  drp_001: {
    shots: [
      { image: "look-calle-negro", chip: "En la calle", focal: [56, 42] },
      { image: "hoodie-negro-modelo-espalda", chip: "Hoodie · Negro", focal: [50, 45] },
      { image: "pants-gris-modelo", chip: "Pants · Gris jaspe", focal: [48, 60] },
    ],
    colors: "Negro y gris jaspe",
  },
};
