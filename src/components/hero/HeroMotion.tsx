"use client";

import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";

/**
 * Cuando la intro no se reproduce (visita repetida, ancla o navegación interna),
 * la foto se asienta con una escala mínima. No oculta texto: no hay parpadeo.
 * Con intro, el reveal lo dirige la timeline de la intro.
 */
export function HeroMotion() {
  useGSAP(() => {
    const mode = document.documentElement.getAttribute("data-intro");
    if (mode === "play" || mode === "reduced") return;
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const photo = document.querySelector("[data-hero-photo]");
      if (photo) gsap.fromTo(photo, { scale: 1.04 }, { scale: 1, duration: 1.4, ease: "alvento", clearProps: "transform" });
    });
    return () => mm.revert();
  });
  return null;
}
