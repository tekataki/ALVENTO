/**
 * Punto único de lectura del catálogo para las páginas (se ejecuta en el build).
 *
 * Selección de fuente:
 *   1. ALVENTO_CATALOG_SOURCE fuerza una fuente ("sample" | "static" | "supabase").
 *   2. Con NEXT_PUBLIC_SUPABASE_URL + llave pública → Supabase.
 *   3. Vista previa → muestra de desarrollo señalada.
 *   4. Producción sin Supabase → datos confirmados de src/data/commercial.ts.
 * La muestra nunca se usa en producción.
 */
import { SITE_ENV } from "@/lib/site";
import { buildStaticCatalog } from "./static-source";
import { loadSupabaseCatalog, readSupabaseEnv } from "./supabase-source";
import type { Catalog, CatalogSourceName } from "./types";

export function resolveSourceName(): CatalogSourceName {
  const forced = process.env.ALVENTO_CATALOG_SOURCE?.trim() as CatalogSourceName | undefined;
  if (forced === "sample" && SITE_ENV === "production") {
    throw new Error("La muestra de desarrollo no puede publicarse en producción (ALVENTO_CATALOG_SOURCE=sample).");
  }
  if (forced === "sample" || forced === "static") return forced;
  if (forced === "supabase" || readSupabaseEnv()) return "supabase";
  return SITE_ENV === "preview" ? "sample" : "static";
}

let cached: Promise<Catalog> | null = null;

export function getCatalog(): Promise<Catalog> {
  if (!cached) {
    cached = (async () => {
      const source = resolveSourceName();
      if (source === "supabase") {
        const env = readSupabaseEnv();
        if (!env) throw new Error("Falta NEXT_PUBLIC_SUPABASE_URL o la llave pública de Supabase.");
        return loadSupabaseCatalog(env);
      }
      return buildStaticCatalog(source);
    })();
  }
  return cached;
}
