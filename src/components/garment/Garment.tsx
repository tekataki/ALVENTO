"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { Recorte } from "./Recorte";
import styles from "./Garment.module.css";

export type Side = "front" | "back";

export interface GarmentHandle {
  /** Da la vuelta a la prenda. Devuelve el lado que queda a la vista. */
  turn: (to?: Side) => Side;
  /** Imagen que se ve ahora (para el vuelo al carrito). */
  visible: () => HTMLImageElement | null;
}

interface Props {
  front: string;
  back: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Lado con el que se pinta (el HTML del servidor también). */
  initial?: Side;
  /** Desfase del vaivén, para que no floten todas al mismo tiempo. */
  phase?: number;
  /** Sin sombra en el piso (sobre fondos oscuros o miniaturas). */
  noShadow?: boolean;
}

/**
 * Prenda recortada que flota y se da la vuelta: el gesto de la marca.
 *
 * Los diseños de ALVENTO viven en la espalda, así que girar no es adorno: enseña la prenda.
 * Las dos caras comparten lienzo y escala, y solo una existe a la vez: se relevan justo cuando
 * la prenda está de canto. (Sin preserve-3d ni backface-visibility: en Safari la cara de atrás
 * se asomaba al revés.) Con movimiento reducido el cambio es inmediato.
 */
export const Garment = forwardRef<GarmentHandle, Props>(function Garment(
  { front, back, alt, sizes, priority = false, className, initial = "front", phase = 0, noShadow = false },
  ref,
) {
  const rootRef = useRef<HTMLDivElement>(null);
  const turnRef = useRef<HTMLDivElement>(null);
  const side = useRef<Side>(initial);
  /** Grados acumulados: siempre gira hacia el mismo lado, como si la llevara el viento. */
  const angle = useRef(initial === "front" ? 0 : 180);
  const tween = useRef<gsap.core.Timeline | null>(null);

  /** Deja a la vista la cara que mira al frente según los grados que lleva. */
  const show = (degrees: number) => {
    const a = ((degrees % 360) + 360) % 360;
    const face: Side = a > 90 && a < 270 ? "back" : "front";
    const el = turnRef.current;
    if (!el || el.dataset.cara === face) return;
    el.dataset.cara = face;
  };

  useImperativeHandle(ref, () => ({
    turn(to) {
      const next: Side = to ?? (side.current === "front" ? "back" : "front");
      const root = rootRef.current;
      const el = turnRef.current;
      if (!root || !el || next === side.current) return side.current;
      side.current = next;
      root.dataset.side = next;
      angle.current += 180;
      tween.current?.kill();
      if (prefersReducedMotion()) {
        gsap.set(el, { rotationY: angle.current });
        show(angle.current);
        return next;
      }
      const shadow = root.querySelector("[data-sombra]");
      const tl = gsap.timeline({ defaults: { overwrite: "auto" } });
      tl.to(el, { rotationY: angle.current, duration: 0.95, ease: "alvento-giro", onUpdate: () => show(Number(gsap.getProperty(el, "rotationY"))) }, 0)
        .to(el, { y: "-2.5%", rotationZ: -1.6, duration: 0.34, ease: "power2.out" }, 0)
        .to(el, { y: "0%", rotationZ: 0, duration: 0.72, ease: "power2.inOut" }, 0.3);
      if (shadow) tl.to(shadow, { scaleX: 0.42, duration: 0.3, ease: "power2.in" }, 0).to(shadow, { scaleX: 1, duration: 0.6, ease: "power2.out" }, 0.32);
      tween.current = tl;
      return next;
    },
    visible() {
      return rootRef.current?.querySelector<HTMLImageElement>(side.current === "front" ? "[data-lado='front'] img" : "[data-lado='back'] img") ?? null;
    },
  }));

  useEffect(() => () => void tween.current?.kill(), []);

  // Fuera de la pantalla no flota: menos trabajo y menos batería.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const watcher = new IntersectionObserver(([entry]) => root.toggleAttribute("data-quieta", !entry?.isIntersecting), { rootMargin: "80px" });
    watcher.observe(root);
    return () => watcher.disconnect();
  }, []);

  return (
    <div ref={rootRef} className={`${styles.garment} ${className ?? ""}`} data-side={initial} style={{ "--fase": `${phase}s` } as CSSProperties}>
      {noShadow ? null : <span className={styles.shadow} data-sombra="" aria-hidden="true" />}
      <div className={styles.float}>
        <div ref={turnRef} className={styles.turn} style={{ transform: `rotateY(${initial === "front" ? 0 : 180}deg)` }} data-giro="" data-cara={initial}>
          <div className={styles.face} data-lado="front">
            <Recorte id={front} sizes={sizes} alt={alt} priority={priority} className={styles.picture} imgClassName={styles.img} />
          </div>
          <div className={`${styles.face} ${styles.back}`} data-lado="back">
            <Recorte id={back} sizes={sizes} alt="" priority={priority && initial === "back"} className={styles.picture} imgClassName={styles.img} />
          </div>
        </div>
      </div>
    </div>
  );
});
