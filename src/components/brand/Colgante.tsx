import styles from "./Colgante.module.css";

/**
 * Cómo cuelga una etiqueta: un clavo en la pared y un cordón en lazo. Una hebra baja por
 * enfrente y entra al ojillo; la otra regresa por detrás de la etiqueta.
 *
 * El contenedor (position: relative) define `--clavo` (altura del clavo) y `--largo` (del
 * clavo al centro del ojillo), y gira con `transform-origin: 50% var(--clavo)`. El movimiento
 * vive en Colgante.pendulo.ts.
 */
export function Colgante() {
  return (
    <>
      <svg className={`${styles.hebra} ${styles.atras}`} viewBox="0 0 24 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className={styles.hilo} d="M17 0L12 100" />
      </svg>
      <svg className={`${styles.hebra} ${styles.frente}`} viewBox="0 0 24 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className={styles.hilo} d="M7 0L12 100" />
        <path className={styles.trenza} d="M7 0L12 100" />
      </svg>
      <span className={styles.clavo} data-clavo="" aria-hidden="true" />
    </>
  );
}

/** Ojillo de metal, pegado a la orilla de arriba de la etiqueta. */
export function Ojillo({ className }: { className?: string }) {
  return <span className={`${styles.ojillo} ${className ?? ""}`} aria-hidden="true" />;
}
