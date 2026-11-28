import type { HeroVariant } from "@/components/hero/Hero";

/**
 * Composición de la portada.
 * - heroVariant: "jardin" (foto de campaña al atardecer, recorte vertical propio en
 *   móvil) o "blanco" (toma grupal sobre blanco). Elegida tras compararlas en 390 px
 *   y 1440 px; ver docs/DIRECCION-DE-ARTE.md.
 * - pause: foto de la pausa a sangre entre colección y drops.
 */
export const homeConfig: { heroVariant: HeroVariant; pause: { image: string; label: string } } = {
  heroVariant: (process.env.NEXT_PUBLIC_HERO_VARIANT as HeroVariant | undefined) ?? "jardin",
  pause: { image: "campana-campo", label: "DROP 001 · Campaña" },
};
