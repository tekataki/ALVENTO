/**
 * Contador de lanzamiento.
 *
 * El lanzamiento se guarda como instante inequívoco (ISO 8601 con zona). La hora
 * se muestra en America/Mexico_City y la diferencia se calcula contra ese instante,
 * así no depende de la zona del navegador. El reloj nunca abre ventas: al llegar a
 * cero se consulta el estado vigente del drop.
 */
import type { Drop } from "@/lib/catalog/types";

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  done: boolean;
}

export function countdownParts(targetMs: number, nowMs: number): CountdownParts {
  const totalMs = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(totalMs / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    totalMs,
    done: totalMs === 0,
  };
}

/** Acepta solo instantes con zona explícita (Z u offset) para evitar ambigüedad. */
export function parseLaunchInstant(iso: string | null): number | null {
  if (!iso || !/(Z|[+-]\d{2}:?\d{2})$/.test(iso.trim())) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Fase visible del drop:
 * - `live`: publicado (manda el estado, no el reloj).
 * - `closed`: terminó.
 * - `tba`: sin fecha confirmada.
 * - `scheduled`: fecha futura.
 * - `pending`: la fecha pasó pero el drop sigue sin publicarse → "Lanzamiento por confirmar".
 */
export type DropPhase = "live" | "closed" | "tba" | "scheduled" | "pending";

export function dropPhase(drop: Pick<Drop, "status" | "launchAt">, nowMs: number): DropPhase {
  if (drop.status === "live") return "live";
  if (drop.status === "closed") return "closed";
  const target = parseLaunchInstant(drop.launchAt);
  if (target === null) return "tba";
  return target > nowMs ? "scheduled" : "pending";
}

const dateFmt = (timeZone: string) =>
  new Intl.DateTimeFormat("es-MX", { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeFmt = (timeZone: string) =>
  new Intl.DateTimeFormat("es-MX", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false });

/** "sábado 12 de diciembre de 2026 · 19:00 h (hora del centro de México)". */
export function formatLaunch(iso: string, timeZone = "America/Mexico_City"): { date: string; time: string; zoneLabel: string } {
  const d = new Date(iso);
  return {
    date: dateFmt(timeZone).format(d),
    time: `${timeFmt(timeZone).format(d)} h`,
    zoneLabel: timeZone === "America/Mexico_City" ? "hora del centro de México" : timeZone,
  };
}

export const pad2 = (n: number) => String(n).padStart(2, "0");
