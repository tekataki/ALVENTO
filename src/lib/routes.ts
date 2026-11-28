/** Rutas compartibles de la tienda (con barra final, compatibles con hosting estático). */

/** Ficha de producto; con color abre esa variante (URL compartible). */
export function productHref(slug: string, colorId?: string | null): string {
  return colorId ? `/tienda/${slug}/${colorId}/` : `/tienda/${slug}/`;
}

export function dropHref(slug: string): string {
  return `/drops/${slug}/`;
}

export const CATALOG_HREF = "/tienda/";
export const HOME_CATALOG_ANCHOR = "/#coleccion";
