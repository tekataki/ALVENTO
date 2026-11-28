import { visibleDrops } from "@/lib/catalog/queries";
import type { Catalog, Drop } from "@/lib/catalog/types";

/** Drop en curso (live) y el siguiente anunciado/programado, según el catálogo visible. */
export function pickDrops(catalog: Catalog): { current: Drop | null; next: Drop | null } {
  const drops = visibleDrops(catalog);
  const current = drops.find((d) => d.status === "live") ?? null;
  const next =
    drops.find((d) => d.id !== current?.id && (d.status === "announced" || d.status === "scheduled")) ??
    (catalog.settings.nextDropId ? (drops.find((d) => d.id === catalog.settings.nextDropId && d.id !== current?.id) ?? null) : null);
  return { current, next };
}
