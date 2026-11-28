"use client";

import type { MouseEvent } from "react";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon } from "@/components/ui/icons";
import { prefersReducedMotion } from "@/lib/motion";
import styles from "./BackToTop.module.css";

/**
 * "Volver arriba": sube al inicio de la página (suave, salvo movimiento reducido).
 * Con teclado, el foco aterriza en "Saltar al contenido" para seguir desde arriba.
 */
export function BackToTop({ className }: { className?: string }) {
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    const fromKeyboard = event.detail === 0;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    if (fromKeyboard) document.querySelector<HTMLElement>(".skip-link")?.focus({ preventScroll: true });
  };

  return (
    <button type="button" className={`btn btn--outline-light ${styles.button} ${className ?? ""}`} onClick={onClick} data-testid="back-to-top">
      <RollLabel>Volver arriba</RollLabel>
      <span className={styles.ring} aria-hidden="true">
        <ArrowIcon className={styles.arrow} size={16} />
      </span>
    </button>
  );
}
