"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import styles from "./TicketPreview.module.css";

/** *negritas* de WhatsApp (en la misma línea). */
const BOLD = /\*([^*\n]+)\*/g;
/** Líneas divisorias del ticket (━━━). */
const RULE = /^━+$/;

/**
 * Una línea del mensaje tal cual: las *negritas* se ven en bold y los asteriscos
 * siguen en el DOM (ocultos), así copiar a mano conserva el formato de WhatsApp.
 */
function TicketLine({ text }: { text: string }) {
  // El <br> hace que copiar a mano (selección) conserve la línea en blanco del mensaje.
  if (!text) {
    return (
      <span className={styles.blank} data-ticket-line aria-hidden="true">
        <br />
      </span>
    );
  }
  if (RULE.test(text)) {
    return (
      <span className={styles.rule} data-ticket-line aria-hidden="true">
        {text}
      </span>
    );
  }
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(BOLD)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    parts.push(
      <strong key={index}>
        <span className={styles.mark} aria-hidden="true">
          *
        </span>
        {match[1]}
        <span className={styles.mark} aria-hidden="true">
          *
        </span>
      </strong>,
    );
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return (
    <span className={styles.line} data-ticket-line>
      {parts}
    </span>
  );
}

interface Props {
  /** Exactamente el texto que viaja a WhatsApp (useCheckout().message). */
  message: string;
  /** Selecciona el texto al abrir (respaldo cuando no se pudo copiar). */
  autoSelect?: boolean;
}

/**
 * Vista previa del ticket: papel de recibo con bordes dentados (máscara CSS), fuente
 * monoespaciada y el mensaje de WhatsApp sin cambios. Al montarse se "imprime" de arriba
 * abajo, renglón por renglón.
 */
export function TicketPreview({ message, autoSelect = false }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => message.split("\n"), [message]);

  useGSAP(
    () => {
      if (!rootRef.current || prefersReducedMotion()) return;
      gsap
        .timeline()
        .fromTo(
          "[data-paper]",
          { clipPath: "inset(0% 0% 100% 0%)", y: -14 },
          { clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 1.25, ease: "steps(14)", clearProps: "clipPath,transform" },
          0.1,
        );
    },
    { scope: rootRef },
  );

  useEffect(() => {
    if (!autoSelect) return;
    const timer = window.setTimeout(
      () => {
        const paper = paperRef.current;
        const selection = window.getSelection();
        if (paper && selection) selection.selectAllChildren(paper);
      },
      prefersReducedMotion() ? 0 : 900,
    );
    return () => window.clearTimeout(timer);
  }, [autoSelect]);

  return (
    <div ref={rootRef} className={`${styles.root} en-papel`} data-testid="ticket-preview">
      <div className={styles.tray}>
        <div className={styles.paperWrap}>
          <div ref={paperRef} className={styles.paper} data-paper role="group" aria-label="Ticket de tu pedido">
            {lines.map((line, i) => (
              <TicketLine key={i} text={line} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
