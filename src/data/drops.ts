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
    code: "Drop 001",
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
    code: "Drop 002",
    name: null,
    sequence: 2,
    launchTimeZone: "America/Mexico_City",
    summary: "Sudadera Órbita, Chaqueta Piloto, Playera Hierro y Hoodie Norte. Siguen en diseño y las fotos están hechas con IA.",
    heroImage: "campana-noche-h",
    productIds: ["prd_sudadera_orbita", "prd_chaqueta_piloto", "prd_playera_hierro", "prd_hoodie_norte"],
  },
];
