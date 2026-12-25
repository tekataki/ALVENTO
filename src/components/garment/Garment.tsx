/**
 * Lo que la tienda le puede pedir a una prenda que gira, sin importar cómo gire por dentro
 * (hoy la mueve src/components/giro/Giro.tsx).
 */
export type Side = "front" | "back";

export interface GarmentHandle {
  /** Da la vuelta a la prenda. Devuelve el lado que queda a la vista. */
  turn: (to?: Side) => Side;
  /** Imagen que se ve ahora (para el vuelo al carrito). */
  visible: () => HTMLImageElement | null;
}
