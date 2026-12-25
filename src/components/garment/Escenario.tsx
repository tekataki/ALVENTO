"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { Garment, type GarmentHandle, type Side } from "./Garment";
import styles from "./Escenario.module.css";

/**
 * La órbita del piso: rodea la prenda y termina en flecha junto a "Ver espalda". Se vuelve
 * a dibujar en cada giro (cambia su key), siguiendo a la prenda. En las tarjetas de celular
 * se abre más, para que quepa la palabra.
 */
export function Orbita({ className }: { className?: string }) {
  return (
    <svg className={`${styles.ring} ${className ?? ""}`} viewBox="0 0 240 64" fill="none" aria-hidden="true" focusable="false">
      <g className={styles.ancha}>
        <path className={styles.trazo} pathLength={1} d="M178 52.8C213 48.2 237 40.3 237 30.5C237 15.5 185 4 120 4C55 4 3 15.5 3 30.5C3 39.6 25 47.8 59 52.4" />
        <path className={styles.punta} d="M51 45.8L60.5 52.6L49.5 57.2" />
      </g>
      <g className={styles.angosta}>
        <path className={styles.trazo} pathLength={1} d="M207 45.8A117 25 0 1 0 34 45.9" />
        <path className={styles.punta} d="M26.4 38.4L35 46.2L24.2 50.4" />
      </g>
    </svg>
  );
}

interface Props {
  front: string;
  back: string;
  home: Side;
  alt: string;
  label: string;
  sizes: string;
  /** Número pintado en la pared, atrás de la prenda ("001"). */
  wall?: string | null;
  priority?: boolean;
  className?: string;
}

/**
 * Una sola prenda, en grande, sobre la pared del estudio. Se toca (o se arrastra tantito) y
 * da la vuelta. Es la primera imagen de la ficha y de la vista rápida.
 */
export const Escenario = forwardRef<GarmentHandle, Props>(function Escenario({ front, back, home, alt, label, sizes, wall, priority = false, className }, ref) {
  const garment = useRef<GarmentHandle>(null);
  const [side, setSide] = useState<Side>(home);
  const [turns, setTurns] = useState(0);
  const start = useRef<number | null>(null);

  const turn = (to?: Side) => {
    const next = garment.current?.turn(to) ?? side;
    setSide(next);
    setTurns((n) => n + 1);
    return next;
  };

  useImperativeHandle(ref, () => ({ turn, visible: () => garment.current?.visible() ?? null }));

  return (
    <div
      className={`${styles.stage} ${className ?? ""}`}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") start.current = e.clientX;
      }}
      onPointerUp={(e) => {
        const from = start.current;
        start.current = null;
        if (from !== null && Math.abs(e.clientX - from) > 36) turn();
      }}
      onPointerLeave={() => {
        start.current = null;
      }}
      data-testid="escenario"
      data-side={side}
    >
      {wall ? (
        <span className={styles.wall} aria-hidden="true">
          {wall}
        </span>
      ) : null}
      <div className={styles.piece}>
        <div className={styles.square}>
          <Orbita key={turns} />
          <Garment ref={garment} front={front} back={back} alt={alt} sizes={sizes} priority={priority} initial={home} />
          <button type="button" className={styles.turn} onClick={() => turn()} aria-label={side === "front" ? `Ver espalda: ${label}` : `Ver frente: ${label}`} data-testid="turn-btn">
            <span>{side === "front" ? "Ver espalda" : "Ver frente"}</span>
          </button>
        </div>
      </div>
    </div>
  );
});
