"use client";

/**
 * Registro único de GSAP y los plugins que usa toda la tienda (solo cliente).
 * Los plugins exclusivos de la intro (MorphSVG, MotionPath) viven en motion-intro.ts
 * para que solo viajen con la portada. SplitText se usa en titulares de toda la tienda.
 */
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, CustomEase, SplitText);
  // Curva propia de ALVENTO: arranque firme, llegada suave (aire que se asienta).
  CustomEase.create("alvento", "M0,0 C0.18,0.7 0.28,1 1,1");
  CustomEase.create("alvento-in-out", "M0,0 C0.62,0 0.18,1 1,1");
  // Ráfaga de la intro: empuje inicial, avance sostenido y llegada a las esquinas.
  CustomEase.create("alvento-burst", "M0,0 C0.07,0.3 0.2,0.38 0.42,0.47 0.62,0.56 0.8,0.74 1,1");
  // Hoja: impulso de la ráfaga, planeo sostenido y frenado cerca del rincón (aún en cuadro).
  CustomEase.create("alvento-leaf", "M0,0 C0.12,0.2 0.3,0.56 0.56,0.8 0.76,0.95 0.88,0.985 1,1");
  // Viento: salida rápida y llegada muy larga (equivale a --ease-wind en CSS).
  CustomEase.create("alvento-wind", "M0,0 C0.16,1 0.3,1 1,1");
  // Giro de una prenda: toma vuelo hacia atrás, se pasa tantito y se asienta.
  CustomEase.create("alvento-giro", "M0,0 C0.08,-0.05 0.16,-0.05 0.24,0.1 0.4,0.62 0.48,1.07 0.7,1.04 0.84,1.02 0.92,1 1,1");
  gsap.defaults({ ease: "alvento", duration: 0.5 });
  // En celular la barra del navegador aparece y se esconde: no es un cambio de tamaño real.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** Para gsap.matchMedia: animaciones solo cuando no se pide movimiento reducido. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
/** Puntero fino con hover real (efectos magnéticos, hover de tarjetas). */
export const FINE_POINTER = "(hover: hover) and (pointer: fine)";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches;
}

/**
 * Los que coinciden y sí se ven. A lo que está escondido (display: none) GSAP lo enseña un instante
 * para medirlo: la página se estira, Chrome lo compensa y la deja en otro lugar. En celular, tocar
 * "10 % en tu primera compra" caía 475 px arriba del registro. Nunca animes algo escondido.
 */
export function visibles(selector: string, root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter((el) => el.getClientRects().length > 0);
}

export { gsap, useGSAP, ScrollTrigger, Flip, CustomEase, SplitText };
