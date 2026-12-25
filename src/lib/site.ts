/**
 * Ajustes centrales del sitio. Dominio, ruta base, entorno y metadatos de producción
 * se cambian aquí o con variables de entorno (ver .env.example).
 */

export type SiteEnv = "preview" | "production";

/** `preview` permite datos de muestra señalados y bloquea indexación. */
export const SITE_ENV: SiteEnv =
  process.env.NEXT_PUBLIC_SITE_ENV === "production" ? "production" : "preview";

/** Ruta base del sitio estático ("/ALVENTO" en GitHub Pages, vacío con dominio propio). */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

/** URL pública canónica (sin barra final). Cámbiala al conectar el dominio propio. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://tekataki.github.io/ALVENTO").replace(
  /\/+$/,
  "",
);

export const SITE = {
  name: "ALVENTO",
  tagline: "Streetwear mexicano",
  description:
    "Streetwear mexicano de corte amplio y felpa pesada. Hoodies y pants en negro y gris jaspe: toca tu talla y pídelo por WhatsApp.",
  locale: "es_MX",
  lang: "es-MX",
  timeZone: "America/Mexico_City",
  signature: "Hecho por Alejandro Dalí",
} as const;

export const isPreview = SITE_ENV === "preview";

/** Prefija rutas de archivos estáticos de /public con la ruta base. */
export function asset(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}

/** URL absoluta (para metadatos, Open Graph y sitemap). */
export function absoluteUrl(path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${clean}`;
}
