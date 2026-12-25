import type { LookbookLook } from "@/lib/catalog/types";

/**
 * /lookbook: fotos con modelo y las prendas que trae puestas. Los enlaces solo aparecen si
 * la prenda resuelve a una ficha publicada.
 */
const hoodie = (colorId: string) => ({ productId: "prd_hoodie_estructura_01", colorId });
const pants = (colorId: string) => ({ productId: "prd_pants_estructura_01", colorId });

export const lookbook: LookbookLook[] = [
  { id: "look-01", image: "look-negro-completo", products: [hoodie("negro"), pants("negro")] },
  { id: "look-02", image: "look-gris-completo", products: [hoodie("gris-jaspe"), pants("gris-jaspe")] },
  { id: "look-03", image: "look-calle-negro", products: [hoodie("negro")] },
  { id: "look-04", image: "look-gris-espalda", products: [hoodie("gris-jaspe")] },
  { id: "look-05", image: "hoodie-negro-modelo-espalda", products: [hoodie("negro")] },
  { id: "look-06", image: "pants-negro-modelo", products: [pants("negro")] },
  { id: "look-07", image: "pants-gris-modelo", products: [pants("gris-jaspe")] },
];
