import type { HeroVariant } from "@/components/hero/Hero";

/**
 * Composición de la portada.
 * - heroVariant: "jardin" (foto de campaña al atardecer a sangre con el eslogan encima,
 *   recorte vertical propio en celular y tableta vertical; el header va transparente
 *   sobre ella) o "blanco" (toma grupal contenida sobre blanco, texto en tinta debajo y
 *   header sólido). Se cambia con NEXT_PUBLIC_HERO_VARIANT; ver docs/DIRECCION-DE-ARTE.md.
 * - pause: foto de la pausa a sangre (componente editorial Pause).
 */
export const homeConfig: { heroVariant: HeroVariant; pause: { image: string; label: string } } = {
  heroVariant: process.env.NEXT_PUBLIC_HERO_VARIANT === "blanco" ? "blanco" : "jardin",
  pause: { image: "campana-campo", label: "DROP 001 · Campaña" },
};
