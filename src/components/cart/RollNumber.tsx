"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import styles from "./RollNumber.module.css";

interface Props {
  value: string | number;
  className?: string;
  /** data-testid del valor actual (su texto es siempre exactamente `value`). */
  testId?: string;
  /**
   * Número para decidir la dirección cuando `value` es texto (p. ej. centavos de un
   * importe formateado): si baja, el valor nuevo entra desde arriba.
   */
  compare?: number;
}

/**
 * Valor que rueda al cambiar (cantidades, conteos e importes del carrito).
 * El valor nuevo entra en la dirección del cambio y el anterior sale por el lado
 * contrario. La copia que sale es aria-hidden y se vacía al terminar, así el texto
 * accesible y el de las pruebas es siempre el valor actual. Sin animación con
 * movimiento reducido.
 */
export function RollNumber({ value, className, testId, compare }: Props) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const currentRef = useRef<HTMLSpanElement>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const previous = useRef<{ value: string | number; compare: number | undefined }>({ value, compare });

  useGSAP(
    () => {
      const prev = previous.current;
      previous.current = { value, compare };
      const current = currentRef.current;
      const ghost = ghostRef.current;
      if (prev.value === value || !current || !ghost || prefersReducedMotion()) return;

      const next = compare ?? (typeof value === "number" ? value : undefined);
      const before = prev.compare ?? (typeof prev.value === "number" ? prev.value : undefined);
      const dir = next !== undefined && before !== undefined && next < before ? -1 : 1;

      gsap.killTweensOf([current, ghost]);
      ghost.textContent = String(prev.value);
      gsap.fromTo(
        current,
        { yPercent: 80 * dir, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.46, ease: "alvento", clearProps: "transform,opacity" },
      );
      gsap.fromTo(
        ghost,
        { yPercent: 0, opacity: 1 },
        {
          yPercent: -80 * dir,
          opacity: 0,
          duration: 0.34,
          ease: "power2.in",
          onComplete: () => {
            ghost.textContent = "";
          },
        },
      );
    },
    { dependencies: [value, compare], scope: rootRef },
  );

  return (
    <span ref={rootRef} className={`${styles.roll} ${className ?? ""}`}>
      <span ref={currentRef} className={styles.current} data-testid={testId}>
        {value}
      </span>
      <span ref={ghostRef} className={styles.ghost} aria-hidden="true" />
    </span>
  );
}
