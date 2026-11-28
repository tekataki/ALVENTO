"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";

/**
 * Movimiento de Contacto (solo sin movimiento reducido): el encabezado y las tarjetas
 * entran escalonados una vez, el trazo de viento se dibuja sobre la tarjeta de
 * WhatsApp y su icono de fondo gira apenas con el scroll. Sin JS todo se ve.
 */
export function ContactStage({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia(root);
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);

        const head = q("[data-ct-reveal]");
        if (head.length) {
          gsap.from(head, {
            y: 28,
            opacity: 0,
            duration: 0.9,
            stagger: 0.08,
            ease: "alvento",
            scrollTrigger: { trigger: head[0], start: "top 86%", once: true, refreshPriority: -1 },
          });
        }

        const cards = q("[data-ct-card]");
        if (cards.length) {
          gsap.from(cards, {
            y: 56,
            opacity: 0,
            scale: 0.97,
            duration: 1,
            stagger: 0.1,
            ease: "alvento",
            clearProps: "transform",
            scrollTrigger: { trigger: cards[0], start: "top 88%", once: true, refreshPriority: -1 },
          });
        }

        const wind = q<SVGPathElement>("[data-ct-wind]");
        if (wind.length) {
          wind.forEach((path) => {
            const length = path.getTotalLength();
            gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
          });
          gsap.to(wind, {
            strokeDashoffset: 0,
            duration: 1.6,
            stagger: 0.18,
            ease: "power2.inOut",
            scrollTrigger: { trigger: wind[0], start: "top 85%", once: true, refreshPriority: -1 },
          });
        }

        const ghost = q("[data-ct-ghost]");
        if (ghost.length) {
          gsap.fromTo(
            ghost,
            { rotation: -22, yPercent: 8 },
            {
              rotation: -4,
              yPercent: -4,
              ease: "none",
              scrollTrigger: { trigger: ghost[0], start: "top bottom", end: "bottom top", scrub: 0.8, refreshPriority: -1 },
            },
          );
        }
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
