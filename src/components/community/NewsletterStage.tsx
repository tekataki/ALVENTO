"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";

/** U+2007: mismo ancho que una cifra. */
const FIGURE_SPACE = String.fromCharCode(0x2007);

/**
 * Movimiento de la tarjeta del registro (solo sin movimiento reducido):
 * 1. la tarjeta se abre al entrar (clip-path con scrub),
 * 2. la foto respira con un paralaje suave,
 * 3. el "15" cuenta desde 0 mientras el relleno sube sobre el contorno,
 * 4. el texto del panel entra escalonado.
 * El HTML del servidor ya trae el estado final: sin JS todo se ve.
 */
export function NewsletterStage({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const card = ref.current;
      if (!card) return;
      // Con scope: los selectores de texto se resuelven solo dentro de la tarjeta.
      const mm = gsap.matchMedia(card);
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(card);
        const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 24;
        gsap.fromTo(
          card,
          { clipPath: `inset(5% 4% 5% 4% round ${Math.round(radius * 1.8)}px)` },
          {
            clipPath: `inset(0% 0% 0% 0% round ${Math.round(radius)}px)`,
            ease: "none",
            scrollTrigger: { trigger: card, start: "top 96%", end: "top 40%", scrub: 0.6, refreshPriority: -1 },
          },
        );

        const img = card.querySelector("[data-nl-media] img");
        if (img) {
          gsap.fromTo(
            img,
            { yPercent: -5, scale: 1.14 },
            {
              yPercent: 5,
              scale: 1.14,
              ease: "none",
              scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true, refreshPriority: -1 },
            },
          );
        }

        const figure = card.querySelector<HTMLElement>("[data-nl-figure]");
        const counts = q<HTMLElement>("[data-nl-count]");
        const target = Number(figure?.dataset.nlTarget) || 15;
        const digits = String(target).length;
        const state = { value: 0 };
        // Espacio de cifra (U+2007): el ancho no salta mientras cuenta.
        const render = () => {
          const text = String(Math.round(state.value)).padStart(digits, FIGURE_SPACE);
          counts.forEach((el) => {
            el.textContent = text;
          });
        };
        if (figure && counts.length) {
          render();
          gsap
            .timeline({ scrollTrigger: { trigger: figure, start: "top 88%", once: true, refreshPriority: -1 } })
            .to(state, { value: target, duration: 1.6, ease: "power3.out", onUpdate: render }, 0)
            .fromTo(q("[data-nl-fill]"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.9, ease: "alvento-wind" }, 0.1)
            .from(q("[data-nl-pct]"), { xPercent: -40, opacity: 0, duration: 0.9, ease: "alvento" }, 0.35)
            .from(q("[data-nl-caption]"), { y: 14, opacity: 0, duration: 0.9, ease: "alvento" }, 0.6);
        }

        const panel = card.querySelector("[data-nl-panel]");
        const reveal = q("[data-nl-reveal]");
        if (panel && reveal.length) {
          gsap.from(reveal, {
            y: 26,
            opacity: 0,
            duration: 0.9,
            stagger: 0.08,
            ease: "alvento",
            scrollTrigger: { trigger: panel, start: "top 82%", once: true, refreshPriority: -1 },
          });
        }

        // Al revertir (cambio de preferencia, desmontaje) la cifra vuelve a su valor real.
        return () => {
          state.value = target;
          render();
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className} data-tone="dark">
      {children}
    </div>
  );
}
