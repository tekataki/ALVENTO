"use client";

import { useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { BASE_PATH } from "@/lib/site";
import styles from "./PreviewBanner.module.css";

const DROP_STATES = [
  ["tba", "Sin fecha"],
  ["scheduled", "Programado"],
  ["zero", "Llega a cero"],
  ["live-at-zero", "Cero → publicado"],
  ["live", "Activo"],
] as const;

/**
 * Barra de vista previa: señala los datos de muestra y reúne herramientas de
 * revisión (estados del contador, repetir la intro). No existe en producción.
 */
export function PreviewBanner() {
  const { catalog } = useStore();
  const [open, setOpen] = useState(false);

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
    <aside className={styles.bar} aria-label="Vista previa" data-testid="preview-banner">
      <p className={styles.text}>
        <strong>Vista previa</strong>
        <span className={styles.detail}>
          {catalog.isSample ? " · Datos de muestra: precios de referencia y existencias de prueba" : ` · Fuente: ${catalog.source}`}
        </span>
        <span className={styles.short}>{catalog.isSample ? " · Datos de muestra" : ` · ${catalog.source}`}</span>
      </p>
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls="preview-tools" onClick={() => setOpen((v) => !v)}>
        Herramientas
      </button>
      {open ? (
        <div id="preview-tools" className={styles.panel}>
          <p className={styles.group}>Contador del próximo drop</p>
          <ul className={styles.links}>
            {DROP_STATES.map(([id, label]) => (
              <li key={id}>
                <a href={`${BASE_PATH}/drops/?drop=${id}`}>{label}</a>
              </li>
            ))}
          </ul>
          <p className={styles.group}>Portada</p>
          <ul className={styles.links}>
            <li>
              <button type="button" onClick={replayIntro}>
                Repetir intro
              </button>
            </li>
          </ul>
          <p className={styles.note}>La tienda pública solo muestra datos confirmados y no lleva esta barra.</p>
        </div>
      ) : null}
    </aside>
  );
}
