"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePendulo } from "@/components/brand/Colgante.pendulo";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { findPromo, SIGNUP_PROMO } from "@/lib/checkout/promo";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import styles from "./CartEmpty.module.css";

/**
 * Espesor de la madera: la misma silueta, una detrás de otra. Van de atrás hacia adelante, así se
 * ve bien hasta en los navegadores que no acomodan las capas por su profundidad.
 */
const CAPAS = [-4, -2, 0, 2, 4];
/** Motas de polvo que cruzan la luz: altura (%) y tamaño (px). */
const MOTAS = [
  [14, 2.5],
  [27, 3.5],
  [38, 2],
  [52, 3],
  [61, 2],
  [74, 3.5],
  [86, 2.5],
] as const;

/**
 * Carrito vacío: un gancho sin nada, colgado de su clavo. El viento lo mece, y si lo empujas o lo
 * tocas da la vuelta. No enseña prendas, para que no parezca que ya hay algo adentro.
 */
export function CartEmpty({ onNavigate }: { onNavigate: () => void }) {
  const { promoCode } = useStore();
  const promo = findPromo(promoCode);

  return (
    <div className={styles.empty} data-testid="cart-empty">
      <Gancho />

      <div className={styles.textos}>
        <p className={styles.title}>Aquí todavía no hay nada.</p>
        <p className={styles.lead}>Toca tu talla en cualquier prenda y aquí se cuelga.</p>
      </div>

      {promo ? (
        <p className={styles.promo}>
          Tu código <strong>{promo.code}</strong> ya está listo: {promo.percent} % menos{promo.athlete ? ` y apoyas a ${promo.athlete.name}` : ""}.
        </p>
      ) : null}

      <div className={styles.actions}>
        <Link href="/#prendas" className="btn btn--lg btn--block" onClick={onNavigate} data-testid="cart-explore">
          Ver las prendas
          <ArrowIcon className="btn__arrow" />
        </Link>
        {promo ? null : (
          <Link href="/#registro" className={styles.invite} onClick={onNavigate} data-testid="cart-empty-signup">
            Quiero {SIGNUP_PROMO.percent} % en mi primera compra
          </Link>
        )}
      </div>
    </div>
  );
}

/** El gancho y su viento. Solo se mueve mientras el carrito está abierto. */
function Gancho() {
  const escenaRef = useRef<HTMLDivElement>(null);
  const cuelgaRef = useRef<HTMLDivElement>(null);
  const ganchoRef = useRef<HTMLDivElement>(null);
  const sombraRef = useRef<HTMLSpanElement>(null);

  const pendulo = usePendulo(cuelgaRef, ganchoRef, {
    onToque: (mitad) => pendulo.current.girar(2 * mitad),
    // Al girar se ve más angosto; su sombra en la pared, también.
    onCuadro: (_, giro) => {
      if (sombraRef.current) sombraRef.current.style.transform = `scaleX(${Math.max(0.06, Math.abs(Math.cos((giro * Math.PI) / 180))).toFixed(3)})`;
    },
  });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const escena = escenaRef.current;
        if (!escena) return;
        const rayas = gsap.utils.toArray<SVGPathElement>("[data-soplo]", escena);
        const motas = gsap.utils.toArray<HTMLElement>("[data-mota]", escena);
        let soplo: gsap.core.Timeline | null = null;
        let espera: gsap.core.Tween | null = null;

        /** Una ráfaga: cruzan las líneas, se lleva el polvo y empuja el gancho al pasar por él. */
        const rafaga = () => {
          const ancho = escena.clientWidth;
          soplo = gsap
            .timeline({ onComplete: () => void (espera = gsap.delayedCall(gsap.utils.random(2.6, 4.4), rafaga)) })
            .fromTo(rayas, { strokeDashoffset: 0.42 }, { strokeDashoffset: -1.02, autoRound: false, duration: 1.35, ease: "sine.inOut", stagger: 0.14 }, 0)
            .fromTo(rayas, { opacity: 0 }, { keyframes: { opacity: [0, 0.6, 0.6, 0] }, duration: 1.35, ease: "none", stagger: 0.14 }, 0)
            .add(() => pendulo.current.empujar(-gsap.utils.random(46, 74)), 0.5);
          for (const mota of motas) {
            const dura = gsap.utils.random(1.5, 2.5);
            const sale = gsap.utils.random(0, 0.6);
            soplo
              .fromTo(mota, { x: -12 }, { x: ancho + 12, duration: dura, ease: "sine.inOut" }, sale)
              .fromTo(mota, { y: gsap.utils.random(-10, 10) }, { y: gsap.utils.random(-34, 34), duration: dura, ease: "sine.inOut" }, sale)
              .fromTo(mota, { opacity: 0 }, { keyframes: { opacity: [0, 0.9, 0.7, 0] }, duration: dura, ease: "none" }, sale);
          }
        };
        const calma = () => {
          soplo?.kill();
          espera?.kill();
          soplo = espera = null;
          gsap.set([...rayas, ...motas], { opacity: 0 });
        };
        const vigia = new IntersectionObserver(([e]) => {
          calma();
          if (e?.isIntersecting) espera = gsap.delayedCall(0.45, rafaga);
        });
        vigia.observe(escena);
        return () => {
          vigia.disconnect();
          calma();
        };
      });
      return () => mm.revert();
    },
    { scope: escenaRef },
  );

  return (
    <div ref={escenaRef} className={styles.escena} aria-hidden="true">
      <span className={styles.luz} />
      <svg className={styles.viento} viewBox="0 0 480 280" preserveAspectRatio="none" focusable="false">
        <path data-soplo="" pathLength={1} d="M-10 92C90 66 150 116 232 96S352 40 388 70S372 122 344 104" />
        <path data-soplo="" pathLength={1} d="M-10 158C80 138 168 178 262 154S400 122 490 142" />
        <path data-soplo="" pathLength={1} d="M-10 224C110 204 184 240 276 220S400 184 430 210S412 252 388 234" />
      </svg>
      <div ref={cuelgaRef} className={styles.cuelga}>
        <span ref={sombraRef} className={styles.sombra} />
        <div ref={ganchoRef} className={styles.gancho}>
          {CAPAS.map((z) => (
            <i key={z} style={{ transform: `translateZ(${z}px)` }} />
          ))}
        </div>
        <span className={styles.clavo} data-clavo="" />
      </div>
      {MOTAS.map(([alto, lado], i) => (
        <span key={i} className={styles.mota} data-mota="" style={{ top: `${alto}%`, width: lado, height: lado }} />
      ))}
    </div>
  );
}
