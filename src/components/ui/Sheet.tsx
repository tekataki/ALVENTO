"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import styles from "./Sheet.module.css";

export type SheetPlacement = "side" | "center" | "menu";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** id del título visible del panel. */
  labelledBy: string;
  placement: SheetPlacement;
  children: ReactNode;
  className?: string;
  /** Se ejecuta tras abrir (para transiciones internas, p. ej. Flip). */
  onOpened?: (panel: HTMLElement) => void;
  testId?: string;
}

/**
 * Panel modal sobre <dialog> nativo: atrapa el foco, Escape cierra, el fondo queda
 * inerte y el scroll se contiene. Lateral en escritorio y hoja inferior en móvil.
 * Apertura y cierre con GSAP; con movimiento reducido solo cambia la opacidad.
 */
export function Sheet({ open, onClose, labelledBy, placement, children, className, onOpened, testId }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const onCloseRef = useRef(onClose);
  const onOpenedRef = useRef(onOpened);

  useEffect(() => {
    onCloseRef.current = onClose;
    onOpenedRef.current = onOpened;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    const scrim = scrimRef.current;
    if (!dialog || !panel || !scrim) return;

    const reduced = prefersReducedMotion();
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    tlRef.current?.kill();

    const from: gsap.TweenVars =
      placement === "center"
        ? mobile
          ? { yPercent: 100 }
          : { y: 24, scale: 0.97, opacity: 0 }
        : placement === "menu"
          ? { yPercent: -6, opacity: 0 }
          : mobile
            ? { yPercent: 100 }
            : { xPercent: 104 };

    if (open) {
      if (!dialog.open) dialog.showModal();
      const focusTarget = panel.querySelector<HTMLElement>("[data-autofocus]") ?? panel.querySelector<HTMLElement>("button, a[href]");
      focusTarget?.focus({ preventScroll: true });
      const tl = gsap.timeline({ onComplete: () => onOpenedRef.current?.(panel) });
      if (reduced) {
        tl.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.15 }).fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0);
      } else {
        tl.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }).fromTo(
          panel,
          from,
          { xPercent: 0, yPercent: 0, y: 0, scale: 1, opacity: 1, duration: mobile ? 0.48 : 0.56, ease: "alvento" },
          0,
        );
      }
      tlRef.current = tl;
    } else if (dialog.open) {
      const tl = gsap.timeline({
        onComplete: () => {
          if (dialog.open) dialog.close();
          gsap.set([panel, scrim], { clearProps: "all" });
        },
      });
      if (reduced) {
        tl.to([panel, scrim], { opacity: 0, duration: 0.12 });
      } else {
        tl.to(panel, { ...from, duration: 0.32, ease: "power3.in" }).to(scrim, { opacity: 0, duration: 0.28, ease: "power2.in" }, 0.04);
      }
      tlRef.current = tl;
    }
  }, [open, placement]);

  // Cierre seguro si el componente se desmonta (navegación) con el panel abierto.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      tlRef.current?.kill();
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={labelledBy}
      data-placement={placement}
      data-testid={testId}
      onCancel={(event) => {
        event.preventDefault();
        onCloseRef.current();
      }}
    >
      <div ref={scrimRef} className={styles.scrim} onClick={() => onCloseRef.current()} aria-hidden="true" />
      <div ref={panelRef} className={`${styles.panel} ${className ?? ""}`} data-placement={placement}>
        {children}
      </div>
    </dialog>
  );
}
