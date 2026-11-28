import styles from "./WindLines.module.css";

/**
 * Trazos de viento decorativos (aria-hidden).
 * - `animate="load"`: se dibujan al aparecer con CSS (también sin JavaScript;
 *   con movimiento reducido quedan dibujados).
 * - `animate="scroll"`: se dibujan con el scroll dentro de un <ScrollScene>.
 */
export function WindLines({ className, animate = "load" }: { className?: string; animate?: "load" | "scroll" }) {
  return (
    <svg
      className={`${styles.wind} ${className ?? ""}`}
      viewBox="0 0 640 180"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-animate={animate}
      data-draw={animate === "scroll" ? "" : undefined}
    >
      <path pathLength={1} className={styles.main} d="M4 118 C 120 118, 172 40, 300 52 S 468 148, 560 92 C 596 70, 628 74, 624 98 C 620 118, 592 118, 590 100" />
      <path pathLength={1} className={styles.soft} d="M64 150 C 164 148, 222 108, 330 114 S 482 160, 592 130" />
      <path pathLength={1} className={styles.faint} d="M128 84 C 198 80, 238 48, 336 52" />
    </svg>
  );
}
