"use client";

import { useRef } from "react";
import { CubeIcon, LayersIcon, SnowIcon, SunIcon } from "@/components/ui/icons";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import styles from "./MaterialsBlock.module.css";

/**
 * Composición confirmada por ALVENTO: 80 % algodón / 20 % poliéster, felpa de 400 g/m².
 * La barra se llena al entrar en pantalla (solo si estaba bajo el pliegue).
 */
export function MaterialsBlock({ compact = false }: { compact?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        if (!root || root.getBoundingClientRect().top < window.innerHeight * 0.95) return;
        const fills = root.querySelectorAll("[data-mat-fill]");
        const tween = gsap.from(fills, {
          scaleX: 0,
          duration: 1.2,
          stagger: 0.12,
          ease: "alvento-wind",
          scrollTrigger: { trigger: root, start: "top 90%", once: true },
        });
        return () => {
          tween.scrollTrigger?.kill();
          tween.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.block} data-compact={compact ? "" : undefined} role="group" aria-label="Composición" data-testid="materials">
      <div className={styles.bar} aria-hidden="true">
        <span className={styles.cotton} data-mat-fill />
        <span className={styles.poly} data-mat-fill />
      </div>
      <ul className={styles.list}>
        <li className={styles.item}>
          <span className={styles.icons} aria-hidden="true">
            <SunIcon size={18} />
            <SnowIcon size={18} />
          </span>
          <p>
            <strong className={styles.value}>80 % algodón</strong> · se adapta al calor y al frío
          </p>
        </li>
        <li className={styles.item}>
          <span className={styles.icons} aria-hidden="true">
            <CubeIcon size={18} />
          </span>
          <p>
            <strong className={styles.value}>20 % poliéster</strong> · conserva la forma
          </p>
        </li>
        <li className={styles.item}>
          <span className={styles.icons} aria-hidden="true">
            <LayersIcon size={18} />
          </span>
          <p>
            <strong className={styles.value}>Felpa de 400 g/m²</strong>
            {compact ? null : " · se siente sólida sin ser pesada"}
          </p>
        </li>
      </ul>
    </div>
  );
}
