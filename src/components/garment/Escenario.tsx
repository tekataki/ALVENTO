"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { Giro, type GiroHandle } from "@/components/giro/Giro";
import type { Drop } from "@/lib/catalog/types";
import { asset } from "@/lib/site";
import type { GarmentHandle, Side } from "./Garment";
import styles from "./Escenario.module.css";

/**
 * La órbita del piso: una línea fina que rodea la prenda y termina en flecha. Es la pista de
 * que se gira. Se dibuja sola al aparecer.
 */
export function Orbita({ className }: { className?: string }) {
  return (
    <svg className={`${styles.ring} ${className ?? ""}`} viewBox="0 0 240 64" fill="none" aria-hidden="true" focusable="false">
      <path className={styles.trazo} pathLength={1} d="M178 52.8C213 48.2 237 40.3 237 30.5C237 15.5 185 4 120 4C55 4 3 15.5 3 30.5C3 39.6 25 47.8 59 52.4" />
      <path className={styles.punta} d="M51 45.8L60.5 52.6L49.5 57.2" />
    </svg>
  );
}

export type Tono = "pared" | "tarde";

/** Cada drop tiene su luz, la misma de la portada: el 001 la del estudio y el 002 la de la tarde. */
export const luzDe = (drop: Pick<Drop, "sequence"> | null): Tono => (drop && drop.sequence % 2 === 0 ? "tarde" : "pared");

/** La pared alumbrada detrás de la prenda (scripts/build-luz.mjs). Se apaga sola por los cuatro lados. */
export function Luz({ tono, priority = false }: { tono: Tono; priority?: boolean }) {
  return (
    <picture className={styles.luz}>
      <source type="image/avif" srcSet={asset(`/media/luz/${tono}-alta-900.avif`)} />
      <img src={asset(`/media/luz/${tono}-alta-600.webp`)} alt="" width={900} height={1240} loading={priority ? "eager" : "lazy"} decoding="async" draggable={false} />
    </picture>
  );
}

interface Props {
  front: string;
  back: string;
  home: Side;
  alt: string;
  label: string;
  sizes: string;
  /** Número escrito con luz detrás de la prenda ("001"). */
  wall?: string | null;
  luz?: Tono;
  priority?: boolean;
  className?: string;
}

/**
 * Una sola prenda, en grande, en medio de la noche. Se gira con el dedo o con el mouse, y un
 * toque la voltea. Es la primera imagen de la ficha y de la vista rápida.
 */
export const Escenario = forwardRef<GarmentHandle, Props>(function Escenario({ front, back, home, alt, label, sizes, wall, luz = "pared", priority = false, className }, ref) {
  const garment = useRef<GiroHandle>(null);
  const [side, setSide] = useState<Side>(home);
  const [used, setUsed] = useState(false);

  useImperativeHandle(ref, () => ({
    turn: (to) => garment.current?.turn(to) ?? side,
    visible: () => garment.current?.visible() ?? null,
  }));

  return (
    <div className={`${styles.stage} ${className ?? ""}`} data-testid="escenario" data-side={side}>
      <Luz tono={luz} priority={priority} />
      {wall ? (
        <span className={styles.wall} aria-hidden="true">
          {wall}
        </span>
      ) : null}
      <div className={styles.piece}>
        <div className={styles.square}>
          <Orbita key={side} />
          <Giro
            ref={garment}
            className={styles.giro}
            front={front}
            back={back}
            alt={alt}
            label={label}
            sizes={sizes}
            priority={priority}
            initial={home}
            demo
            onSide={setSide}
            onUse={() => setUsed(true)}
          />
        </div>
      </div>
      <p className={styles.hint} data-used={used ? "" : undefined} aria-hidden="true">
        Gírala
      </p>
    </div>
  );
});
