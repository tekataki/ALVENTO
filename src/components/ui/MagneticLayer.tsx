"use client";

import { useEffect } from "react";
import { FINE_POINTER, gsap, prefersReducedMotion } from "@/lib/motion";

/**
 * Botones magnéticos: cualquier elemento con [data-magnetic] sigue un poco al
 * puntero y regresa con un rebote suave. Un solo listener delegado para toda la
 * tienda; solo con puntero fino y sin movimiento reducido.
 * [data-magnetic="0.4"] ajusta la fuerza (por defecto 0.28).
 */
export function MagneticLayer() {
  useEffect(() => {
    if (!window.matchMedia(FINE_POINTER).matches || prefersReducedMotion()) return;

    let active: HTMLElement | null = null;
    let xTo: ((v: number) => void) | null = null;
    let yTo: ((v: number) => void) | null = null;

    const release = () => {
      if (!active) return;
      gsap.to(active, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
      active = null;
      xTo = yTo = null;
    };

    const onMove = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (el !== active) {
        release();
        if (el) {
          active = el;
          xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
          yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });
        }
      }
      if (!active || !xTo || !yTo) return;
      const r = active.getBoundingClientRect();
      const strength = Number(active.dataset.magnetic) || 0.28;
      xTo((event.clientX - (r.left + r.width / 2)) * strength);
      yTo((event.clientY - (r.top + r.height / 2)) * strength * 1.2);
    };

    const onLeaveWindow = () => release();

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    window.addEventListener("blur", onLeaveWindow);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      window.removeEventListener("blur", onLeaveWindow);
      release();
    };
  }, []);

  return null;
}
