"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { WhatsAppIcon } from "@/components/ui/icons";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import styles from "./TicketPreview.module.css";

/** *negritas* de WhatsApp (en la misma línea). */
const BOLD = /\*([^*\n]+)\*/g;
/** Líneas divisorias del ticket (━━━). */
const RULE = /^━+$/;

/**
 * El contenedor que de verdad se desplaza: el cuerpo del panel o, en pantallas bajas
 * (teléfono en horizontal), el panel entero.
 */
function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = window.getComputedStyle(node);
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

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
 * monoespaciada y el mensaje de WhatsApp sin cambios. Al montarse se "imprime":
 * el papel se revela de arriba abajo y el panel se desplaza hasta él.
 */
export function TicketPreview({ message, autoSelect = false }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => message.split("\n"), [message]);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const scroller = scrollParent(root);
      // Posición final: el inicio del ticket arriba del área visible (o lo más cerca posible).
      let target: number | null = null;
      if (scroller) {
        const top = root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
        const max = scroller.scrollHeight - scroller.clientHeight;
        target = Math.max(0, Math.min(top - 12, max));
      }
      if (prefersReducedMotion()) {
        if (scroller && target !== null) scroller.scrollTop = target;
        return;
      }
      const height = root.offsetHeight;
      const tl = gsap.timeline();
      tl.fromTo(root, { height: 0, overflow: "hidden" }, { height, duration: 0.55, ease: "alvento", clearProps: "height,overflow" }, 0);
      if (scroller && target !== null && target > scroller.scrollTop) {
        tl.to(scroller, { scrollTop: target, duration: 0.65, ease: "alvento" }, 0);
      }
      tl.fromTo(
        "[data-paper]",
        { clipPath: "inset(0% 0% 100% 0%)", y: -10 },
        { clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 0.95, ease: "power2.out", clearProps: "clipPath,transform" },
        0.06,
      );
      tl.fromTo(
        "[data-ticket-line]",
        { opacity: 0, y: 5 },
        { opacity: 1, y: 0, duration: 0.3, stagger: 0.022, ease: "alvento", clearProps: "opacity,transform" },
        0.16,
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
    <div ref={rootRef} className={styles.root} data-testid="ticket-preview">
      <div className={styles.tray}>
        <p className={styles.caption}>
          <WhatsAppIcon size={16} />
          Así llega tu ticket a WhatsApp
        </p>
        <div className={styles.paperWrap}>
          <div ref={paperRef} className={styles.paper} data-paper role="group" aria-label="Ticket de tu pedido">
            {lines.map((line, i) => (
              <TicketLine key={i} text={line} />
            ))}
          </div>
        </div>
        <p className={styles.fine}>Tú lo envías desde tu WhatsApp. ALVENTO te responde por ahí.</p>
      </div>
    </div>
  );
}
