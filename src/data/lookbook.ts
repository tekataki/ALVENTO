import type { LookbookLook } from "@/lib/catalog/types";

/**
 * Lookbook editorial. "Ver prendas" solo aparece cuando las prendas resuelven a
 * fichas publicadas en la fuente de datos activa.
 */
export const lookbook: LookbookLook[] = [
  {
    id: "look-01",
    title: "Look 01",
    caption: "Cantera y felpa negra. La espalda lleva el wordmark en relieve.",
    image: "look-calle-negro",
    products: [{ productId: "prd_hoodie_estructura_01", colorId: "negro" }],
  },
  {
    id: "look-02",
    title: "Look 02",
    caption: "Negro completo, del hombro caído a la bota amplia.",
    image: "look-negro-completo",
    products: [
      { productId: "prd_hoodie_estructura_01", colorId: "negro" },
      { productId: "prd_pants_estructura_01", colorId: "negro" },
    ],
  },
  {
    id: "look-03",
    title: "Look 03",
    caption: "Gris jaspe de pies a cabeza. La felpa marca la caída.",
    image: "look-gris-completo",
    products: [
      { productId: "prd_hoodie_estructura_01", colorId: "gris-jaspe" },
      { productId: "prd_pants_estructura_01", colorId: "gris-jaspe" },
    ],
  },
];

/** Detalles de textura para el bloque asimétrico. */
export const lookbookDetails = ["detalle-puff-gris", "look-gris-perfil", "detalle-puff-negro"] as const;
