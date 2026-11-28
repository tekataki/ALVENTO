/**
 * Textos de estado de los drops para servidor y cliente (sin reloj: el estado lo
 * decide la tienda, nunca la hora del navegador).
 */
import { productById } from "@/lib/catalog/queries";
import type { Catalog, Drop, DropStatus } from "@/lib/catalog/types";
import { formatLaunch } from "@/lib/drops/countdown";

export const dropStatusLabel: Record<DropStatus, string> = {
  draft: "En preparación",
  announced: "Anunciado",
  scheduled: "Programado",
  live: "Disponible",
  closed: "Cerrado",
};

const capitalize = (text: string) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);

/** Fecha de lanzamiento en hora del centro de México ("Sábado 12 de diciembre de 2026 · 19:00 h"). */
export function dropLaunchText(drop: Drop): string | null {
  if (!drop.launchAt) return null;
  const { date, time } = formatLaunch(drop.launchAt, drop.launchTimeZone);
  return `${capitalize(date)} · ${time}`;
}

/** Frase corta del estado: "Disponible ahora", "Fecha por anunciar", la fecha programada… */
export function dropStateText(drop: Drop): string {
  if (drop.status === "live") return "Disponible ahora";
  if (drop.status === "closed") return "Drop cerrado";
  if (drop.launchAt) return capitalize(formatLaunch(drop.launchAt, drop.launchTimeZone).date);
  return "Fecha por anunciar";
}

/** Valor para `.status[data-state]` (punto lleno, medio o vacío). */
export function dropDotState(drop: Drop): "available" | "unknown" | "unavailable" {
  if (drop.status === "live") return "available";
  if (drop.status === "closed") return "unavailable";
  return "unknown";
}

/** Número del drop sin prefijo ("DROP 001" → "001"). */
export function dropNumber(drop: Drop): string {
  return drop.code.replace(/^drop\s*/i, "") || String(drop.sequence).padStart(3, "0");
}

/** Piezas del drop por categoría ("Hoodie y pants"), según la identidad de las prendas. */
export function dropPieces(catalog: Pick<Catalog, "products" | "categories">, drop: Drop): string | null {
  const labels: string[] = [];
  for (const id of drop.productIds) {
    const product = productById(catalog, id);
    if (!product) continue;
    const category = catalog.categories.find((c) => c.id === product.category);
    const label = (category?.singular ?? product.category).toLowerCase();
    if (!labels.includes(label)) labels.push(label);
  }
  if (!labels.length) return null;
  const text = labels.length === 1 ? labels[0]! : `${labels.slice(0, -1).join(", ")} y ${labels[labels.length - 1]}`;
  return capitalize(text);
}
