"use client";

import { useEffect, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/site";
import styles from "./PreviewBanner.module.css";

/**
 * Aviso de vista previa: dice qué datos son de muestra y deja repetir la entrada.
 * No existe en la tienda pública.
 */
export function PreviewBanner() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Se cierra al tocar fuera, con Escape o al bajar (la barra se recoge).
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close);
    };
  }, [open]);

  const replayIntro = () => {
    try {
      sessionStorage.removeItem("alvento:intro");
    } catch {
      /* sin sessionStorage */
    }
    // Carga completa a propósito: el script de arranque decide la intro antes del primer cuadro.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `${BASE_PATH}/`;
  };

  return (
    <div ref={ref} className={styles.note} data-testid="preview-banner">
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls="preview-tools" onClick={() => setOpen((v) => !v)}>
        <span className={styles.long}>Tienda en pruebas</span>
        <span className={styles.short}>En pruebas</span>
      </button>
      {open ? (
        <div id="preview-tools" className={styles.panel}>
          <p>Todavía estamos probando la tienda: los precios y las piezas que quedan son de muestra. Las fotos están hechas con IA a partir de los diseños.</p>
          <button type="button" className={styles.replay} onClick={replayIntro}>
            Repetir la entrada
          </button>
        </div>
      ) : null}
    </div>
  );
}
