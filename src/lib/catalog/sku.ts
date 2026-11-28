import type { SizeCode } from "./types";

/**
 * Misma normalización que usa el módulo ALVENTO del CRM (skuPlan):
 * quita acentos, mayúsculas, solo A-Z0-9 y recorta a `n` caracteres.
 */
export function skuSlug(value: string, n: number): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, n);
}

/**
 * SKU con la convención del CRM: D{secuencia}-{NOMBRE8}-{COLOR3}-{TALLA}.
 * Ej.: buildSku(1, "Hoodie Estructura 01", "Negro", "M") → "D1-HOODIEES-NEG-M".
 */
export function buildSku(dropSequence: number, productName: string, colorName: string, size: SizeCode): string {
  const seq = Math.min(Math.max(Math.trunc(dropSequence) || 1, 1), 9999);
  return [`D${seq}`, skuSlug(productName, 8) || "PZA", skuSlug(colorName, 3), size].filter(Boolean).join("-");
}
