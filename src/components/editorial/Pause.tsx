"use client";

import { useRef } from "react";
import { Photo } from "@/components/Photo";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import styles from "./Pause.module.css";

/**
 * Pausa de imagen a sangre. En escritorio el encuadre se abre con el scroll
 * (recorte + escala, distancia moderada, scroll nativo). En táctil entra una sola
 * vez. Con movimiento reducido es una foto fija.
 */
export function Pause({ image, label }: { image: string; label: string }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const frame = el.querySelector<HTMLElement>("[data-pause-frame]");
      const img = el.querySelector<HTMLElement>("img");
      const mm = gsap.matchMedia();

      mm.add(`(min-width: 900px) and (pointer: fine) and ${MOTION_OK}`, () => {
        gsap.fromTo(
          frame,
          { clipPath: "inset(9% 7% 9% 7% round 28px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            ease: "none",
            scrollTrigger: { trigger: el, start: "top 85%", end: "top 15%", scrub: 0.6 },
          },
        );
        gsap.fromTo(
          img,
          { scale: 1.16, yPercent: -4 },
          { scale: 1, yPercent: 4, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } },
        );
      });

      mm.add(`(max-width: 899px) and ${MOTION_OK}, (pointer: coarse) and ${MOTION_OK}`, () => {
        gsap.fromTo(
          img,
          { scale: 1.1, opacity: 0.6 },
          { scale: 1, opacity: 1, duration: 1.2, ease: "alvento", scrollTrigger: { trigger: el, start: "top 80%", once: true } },
        );
      });

      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className={styles.pause} aria-label={label}>
      <div className={styles.frame} data-pause-frame>
        <Photo id={image} sizes="100vw" imgClassName={styles.img} />
      </div>
      <p className={`label ${styles.caption}`}>{label}</p>
    </section>
  );
}
