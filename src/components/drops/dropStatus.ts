"use client";

import type { Catalog, Drop, DropStatus } from "@/lib/catalog/types";
import { isPreview } from "@/lib/site";

/**
 * Simulación de estados para revisar el contador en la vista previa:
 *   ?drop=tba | scheduled | zero | live-at-zero | live
 * Solo existe en vista previa; en producción se ignora.
 */
export type DropSimulation = "tba" | "scheduled" | "zero" | "live-at-zero" | "live";

const SIMULATIONS: DropSimulation[] = ["tba", "scheduled", "zero", "live-at-zero", "live"];

export function readSimulation(): DropSimulation | null {
  if (!isPreview || typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("drop");
  return SIMULATIONS.includes(value as DropSimulation) ? (value as DropSimulation) : null;
}

/** Aplica la simulación al drop (instante calculado una sola vez al montar). */
export function simulateDrop(drop: Drop, sim: DropSimulation | null, nowMs: number): Drop {
  if (!sim) return drop;
  const inSeconds = (s: number) => new Date(nowMs + s * 1000).toISOString();
  switch (sim) {
    case "tba":
      return { ...drop, status: "announced", launchAt: null };
    case "scheduled":
      return { ...drop, status: "scheduled", launchAt: inSeconds(2 * 86400 + 5 * 3600 + 12 * 60 + 9) };
    case "zero":
    case "live-at-zero":
      return { ...drop, status: "scheduled", launchAt: inSeconds(8) };
    case "live":
      return { ...drop, status: "live" };
  }
}

/**
 * Estado vigente del drop al llegar a cero. Con Supabase consulta la base; sin
 * backend usa el estado publicado en el build (o la simulación de vista previa).
 */
export async function fetchCurrentDropStatus(catalog: Catalog, drop: Drop, sim: DropSimulation | null): Promise<DropStatus | null> {
  if (sim === "live-at-zero") return "live";
  if (sim === "zero") return "scheduled";
  if (catalog.source === "supabase") {
    const { readSupabaseEnv, fetchDropStatus } = await import("@/lib/catalog/supabase-source");
    const env = readSupabaseEnv();
    if (env) return fetchDropStatus(env, drop.id);
  }
  return catalog.drops.find((d) => d.id === drop.id)?.status ?? null;
}
