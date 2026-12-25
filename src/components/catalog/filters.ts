/**
 * Filtro de la tienda por tipo de prenda. Cabe en la URL, así un enlace como
 * /tienda/?categoria=pants se puede compartir.
 */
import type { Category, CategoryId, Product, ProductColor } from "@/lib/catalog/types";

export type CategoryFilter = "todo" | CategoryId;

export interface CatalogItem {
  key: string;
  product: Product;
  color: ProductColor;
}

/** Una tarjeta por prenda y color, en el orden del catálogo. */
export function catalogItems(products: Product[]): CatalogItem[] {
  return products.flatMap((product) => product.colors.map((color) => ({ key: `${product.id}-${color.id}`, product, color })));
}

export function matchesCategory(item: CatalogItem, category: CategoryFilter): boolean {
  return category === "todo" || item.product.category === category;
}

/** Lee ?categoria= (un valor desconocido se ignora). */
export function parseCategory(search: string | URLSearchParams, categories: Category[]): CategoryFilter {
  const raw = (typeof search === "string" ? new URLSearchParams(search) : search).get("categoria");
  return categories.find((c) => c.id === raw)?.id ?? "todo";
}

/** Escribe el filtro en una URL (sin tocar otros parámetros). */
export function writeCategory(url: URL, category: CategoryFilter): URL {
  if (category === "todo") url.searchParams.delete("categoria");
  else url.searchParams.set("categoria", category);
  return url;
}

export function piecesLabel(count: number): string {
  return `${count} ${count === 1 ? "pieza" : "piezas"}`;
}
