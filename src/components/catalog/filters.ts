/**
 * Filtros del catálogo (portada y /tienda): categoría + edición "Para ella" / "Para él".
 *
 * La edición no cambia las prendas: son las mismas piezas con la foto de ese edit
 * (`ProductColor.edits`). Si un color no tiene foto de ese edit, la portada es su foto
 * de producto y nunca se usa la foto del otro edit.
 */
import type { Category, CategoryId, Edit, Product, ProductColor } from "@/lib/catalog/types";

export type CategoryFilter = "todo" | CategoryId;

export interface CatalogFilter {
  category: CategoryFilter;
  edit: Edit | null;
}

export const DEFAULT_FILTER: CatalogFilter = { category: "todo", edit: null };

export const EDITS: readonly Edit[] = ["ella", "el"];

export const EDIT_LABEL: Record<Edit, string> = { ella: "Para ella", el: "Para él" };

/** Copy de la edición (no decimos "unisex": son las mismas piezas). */
export const EDIT_NOTE: Record<Edit, string> = {
  ella: "Las mismas piezas, vistas en ella.",
  el: "Las mismas piezas, vistas en él.",
};

export interface CatalogItem {
  key: string;
  product: Product;
  color: ProductColor;
  /** Fotos en el orden de la tarjeta (la primera es la portada). */
  images: string[];
  /** true si la portada es una foto real del edit pedido. */
  editPhoto: boolean;
}

export function sameFilter(a: CatalogFilter, b: CatalogFilter): boolean {
  return a.category === b.category && a.edit === b.edit;
}

/** Fotos de un color para la tarjeta según el edit activo. */
export function cardImages(color: ProductColor, edit: Edit | null): { images: string[]; editPhoto: boolean } {
  const base = color.images;
  if (!edit) return { images: base, editPhoto: false };
  // Fotos marcadas para el otro edit: fuera de esta vista.
  const others = EDITS.filter((e) => e !== edit)
    .map((e) => color.edits?.[e])
    .filter((id): id is string => Boolean(id));
  const pool = base.filter((id) => !others.includes(id));
  const own = color.edits?.[edit];
  if (own) return { images: [own, ...pool.filter((id) => id !== own)], editPhoto: true };
  return { images: pool.length ? pool : base, editPhoto: false };
}

/** Todas las tarjetas (producto × color) en el orden de la vista; las ocultas por categoría incluidas. */
export function catalogItems(products: Product[], edit: Edit | null): CatalogItem[] {
  const items = products.flatMap((product) =>
    product.colors.map((color) => {
      const { images, editPhoto } = cardImages(color, edit);
      return { key: `${product.id}-${color.id}`, product, color, images, editPhoto };
    }),
  );
  // En una edición, primero las piezas que tienen foto de ese edit (orden estable).
  if (!edit) return items;
  return items.map((item, index) => ({ item, index })).sort((a, b) => Number(b.item.editPhoto) - Number(a.item.editPhoto) || a.index - b.index).map(({ item }) => item);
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
