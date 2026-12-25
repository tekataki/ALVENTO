"use client";

import { ScrollTrigger } from "@/lib/motion";

/**
 * Corre una animación (creada en pausa) una sola vez, cuando `trigger` llega a `start`. No queda
 * ligada al scroll: si la ventana cambia de tamaño después, lo que ya entró no se vuelve a esconder.
 */
export function alEntrar(trigger: Element | null, start: string, animacion: gsap.core.Animation): void {
  if (!trigger) {
    animacion.progress(1);
    return;
  }
  ScrollTrigger.create({ trigger, start, once: true, onEnter: () => void animacion.play() });
}
