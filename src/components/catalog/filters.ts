/**
 * Filtros de la tienda: categoría y cómo se ven las prendas (solas, en ella o en él).
 * Todo cabe en la URL, así un enlace como /tienda/?categoria=pants se puede compartir.
 */
import type { Category, CategoryId, Edit, Product, ProductColor } from "@/lib/catalog/types";

export type CategoryFilter = "todo" | CategoryId;

export interface CatalogFilter {
  category: CategoryFilter;
  /** `null` = la prenda sola. */
  edit: Edit | null;
}

export const DEFAULT_FILTER: CatalogFilter = { category: "todo", edit: null };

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

/** Lee ?categoria= y ?para= (valores desconocidos se ignoran). */
export function parseFilter(search: string | URLSearchParams, categories: Category[]): CatalogFilter {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const rawCategory = params.get("categoria");
  const rawEdit = params.get("para");
  const category = rawCategory && categories.some((c) => c.id === rawCategory) ? (rawCategory as CategoryId) : "todo";
  const edit = rawEdit === "ella" || rawEdit === "el" ? rawEdit : null;
  return { category, edit };
}

/** Escribe el filtro en una URL (sin tocar otros parámetros). */
export function writeFilter(url: URL, filter: CatalogFilter): URL {
  if (filter.category === "todo") url.searchParams.delete("categoria");
  else url.searchParams.set("categoria", filter.category);
  if (filter.edit) url.searchParams.set("para", filter.edit);
  else url.searchParams.delete("para");
  return url;
}

export function piecesLabel(count: number): string {
  return `${count} ${count === 1 ? "pieza" : "piezas"}`;
}
