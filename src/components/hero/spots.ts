/**
 * Prendas que se pueden tocar en la foto del hero. Posición en % de la foto completa
 * (no de la pantalla), por eso siempre caen sobre la prenda sin importar el recorte.
 */
export interface HeroSpot {
  productId: string;
  colorId: string;
  label: string;
  /** Foto horizontal (compu). `null` = no se muestra ahí. */
  h: { x: number; y: number } | null;
  /** Foto vertical (celular). */
  v: { x: number; y: number } | null;
}

export const HERO_SPOTS: HeroSpot[] = [
  { productId: "prd_hoodie_estructura_01", colorId: "gris-jaspe", label: "Hoodie gris jaspe", h: { x: 58.5, y: 37 }, v: { x: 66, y: 40.5 } },
  { productId: "prd_hoodie_estructura_01", colorId: "negro", label: "Hoodie negro", h: { x: 74.5, y: 51 }, v: { x: 14, y: 45.5 } },
  { productId: "prd_pants_estructura_01", colorId: "gris-jaspe", label: "Pants gris jaspe", h: { x: 61.5, y: 86 }, v: null },
];
