import type { LookbookLook } from "@/lib/catalog/types";

/**
 * Shop the look: fotos de look y las prendas que aparecen en cada una.
 *
 * Cada prenda lleva la posición de su punto (hotspot) en porcentaje de la foto
 * completa (x desde la izquierda, y desde arriba). La foto se muestra sin recorte
 * (con su proporción original), así el punto cae siempre sobre la prenda.
 * Los puntos y los enlaces solo aparecen si la prenda resuelve a una ficha publicada.
 */
export interface LookSpot {
  productId: string;
  colorId: string;
  /** Posición del punto en % del ancho de la foto. */
  x: number;
  /** Posición del punto en % del alto de la foto. */
  y: number;
}

interface LookEntry {
  id: string;
  title: string;
  caption: string;
  image: string;
  spots: LookSpot[];
}

const HOODIE = "prd_hoodie_estructura_01";
const PANTS = "prd_pants_estructura_01";

const entries: LookEntry[] = [
  {
    id: "look-01",
    title: "Look 01",
    caption: "Negro completo, del hombro caído a la bota amplia.",
    image: "look-negro-completo",
    spots: [
      { productId: HOODIE, colorId: "negro", x: 60, y: 42 },
      { productId: PANTS, colorId: "negro", x: 43, y: 70 },
    ],
  },
  {
    id: "look-02",
    title: "Look 02",
    caption: "Gris jaspe de pies a cabeza. La felpa marca la caída.",
    image: "look-gris-completo",
    spots: [
      { productId: HOODIE, colorId: "gris-jaspe", x: 59, y: 40 },
      { productId: PANTS, colorId: "gris-jaspe", x: 42, y: 68 },
    ],
  },
  {
    id: "look-03",
    title: "Look 03",
    caption: "Cantera y felpa negra. La espalda lleva el wordmark en relieve.",
    image: "look-calle-negro",
    spots: [{ productId: HOODIE, colorId: "negro", x: 58, y: 68 }],
  },
  {
    id: "look-04",
    title: "Look 04",
    caption: "Hombro caído y manga amplia. El gris jaspe se mueve con la luz.",
    image: "look-gris-espalda",
    spots: [{ productId: HOODIE, colorId: "gris-jaspe", x: 46, y: 74 }],
  },
  {
    id: "look-05",
    title: "Look 05",
    caption: "Negro sobre negro: el wordmark aparece con el movimiento.",
    image: "hoodie-negro-modelo-espalda",
    spots: [{ productId: HOODIE, colorId: "negro", x: 66, y: 68 }],
  },
  {
    id: "look-06",
    title: "Look 06",
    caption: "Pierna amplia y vivos laterales en flatlock.",
    image: "pants-negro-modelo",
    spots: [{ productId: PANTS, colorId: "negro", x: 40, y: 66 }],
  },
  {
    id: "look-07",
    title: "Look 07",
    caption: "Gris jaspe con vivos blancos. La caída habla sola.",
    image: "pants-gris-modelo",
    spots: [{ productId: PANTS, colorId: "gris-jaspe", x: 40, y: 64 }],
  },
];

/** Looks del catálogo (mismo formato en la fuente estática y en Supabase). */
export const lookbook: LookbookLook[] = entries.map(({ spots, ...look }) => ({
  ...look,
  products: spots.map(({ productId, colorId }) => ({ productId, colorId })),
}));

/** Puntos de cada look, por id. */
export const lookSpots: Record<string, LookSpot[]> = Object.fromEntries(entries.map((e) => [e.id, e.spots]));

/** Looks que salen en la portada (1–2 fotos grandes). */
export const homeLookIds: readonly string[] = ["look-01", "look-02"];
