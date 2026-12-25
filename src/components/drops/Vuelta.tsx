"use client";

import { useEffect, useRef } from "react";
import { Estrella } from "@/components/brand/Emblema";
import { ArrowIcon } from "@/components/ui/icons";
import { getMedia, srcSet } from "@/lib/media";
import { gsap, useGSAP } from "@/lib/motion";
import { asset } from "@/lib/site";
import { STAR } from "./vuelta/cielo";
import { filma } from "./vuelta/pelicula";
import styles from "./Vuelta.module.css";

/** Celular y tableta parada usan las fotos verticales (igual que el hero). */
const VERTICAL = "(max-width: 767px), (orientation: portrait) and (max-width: 1199px)";
/** La tableta sí aprovecha la foto más grande; al celular le sobra y le pesa. */
const TABLETA = "(min-width: 768px) and (max-width: 1199px) and (orientation: portrait)";

/** `w` es el ancho de la foto completa: las capas recortadas a una franja se eligen igual. */
const lista = (nombre: string, ext: string, anchos: number[]) => anchos.map((w) => `${asset(`/media/vuelta/${nombre}-${w}.${ext}`)} ${w}w`).join(", ");

interface Foto {
  avif: string;
  webp: string;
  src: string;
  sizes: string;
  w: number;
  h: number;
}

/** Foto propia de la escena: AVIF con respaldo WebP, en su versión acostada, parada o de tableta. */
function Capa({ h, v, t, alt = "", className = "" }: { h: Foto; v: Foto; t?: Foto; alt?: string; className?: string }) {
  return (
    <picture className={`${styles.foto} ${className}`}>
      {t ? <source type="image/avif" media={TABLETA} srcSet={t.avif} sizes={t.sizes} /> : null}
      <source type="image/avif" media={VERTICAL} srcSet={v.avif} sizes={v.sizes} />
      <source type="image/webp" media={VERTICAL} srcSet={v.webp} sizes={v.sizes} />
      <source type="image/avif" srcSet={h.avif} sizes={h.sizes} />
      <img src={h.src} srcSet={h.webp} sizes={h.sizes} alt={alt} width={h.w} height={h.h} loading="lazy" decoding="async" data-capa="" />
    </picture>
  );
}

const TARDE_H = "(min-aspect-ratio: 1413/1000) 108vw, 152vh";
const TARDE_V = "150vw";
const NOCHE_H = "(min-aspect-ratio: 16/9) 100vw, 178vh";
const NOCHE_V = "112vw";

const foto = (nombre: string, anchos: number[], sizes: string, w: number, h: number): Foto => ({
  avif: lista(nombre, "avif", anchos),
  webp: lista(nombre, "webp", anchos),
  src: asset(`/media/vuelta/${nombre}-${anchos[0]}.webp`),
  sizes,
  w,
  h,
});

const delCatalogo = (id: string, ancho: number, sizes: string, w: number, h: number): Foto => {
  const m = getMedia(id);
  return { avif: srcSet(m?.avif ?? []), webp: srcSet(m?.webp ?? []), src: asset(`/media/${id}-${ancho}.webp`), sizes, w, h };
};

const FOTOS = {
  tarde: {
    h: delCatalogo("campana-jardin-cerca", 1080, TARDE_H, 1491, 1055),
    v: delCatalogo("campana-jardin-v", 768, TARDE_V, 941, 1672),
  },
  tardeGente: {
    h: foto("gente-ocaso-h", [900, 1491], TARDE_H, 1491, 538),
    v: foto("gente-ocaso-v", [640, 941], TARDE_V, 941, 552),
  },
  ocaso: {
    h: foto("ocaso-h", [900, 1491], TARDE_H, 1491, 1055),
    v: foto("ocaso-v", [640, 941], TARDE_V, 941, 1672),
  },
  noche: {
    h: foto("noche-h", [1200, 1920, 2400], NOCHE_H, 2400, 1350),
    v: foto("noche-v", [720, 1080], NOCHE_V, 1080, 1920),
    t: foto("noche-v", [1080, 1440], NOCHE_V, 1440, 2560),
  },
  nocheGente: {
    h: foto("gente-noche-h", [1200, 1920, 2400], NOCHE_H, 1512, 702),
    v: foto("gente-noche-v", [720, 1080], NOCHE_V, 1080, 442),
    t: foto("gente-noche-v", [1080, 1440], NOCHE_V, 1440, 589),
  },
};

/**
 * Drop 002 · una película corta que se mueve con el dedo.
 *
 *  1. Atardecer, de cerca: llega la frase palabra por palabra y pasa por detrás de los cuatro.
 *  2. Se va la luz y la frase también se da la vuelta.
 *  3. En lo oscuro se prende una estrella; se dibuja su órbita y el emblema da un giro completo.
 *  4. Su estrella se vuelve ventana: era la que está bordada en la Sudadera Órbita.
 *  5. Entra el reflector y ya están de frente, con el 002 gigante atrás.
 *  6. «En el 002 nos volteamos.» se voltea hacia ti y aparece el botón.
 *
 * El guion (tiempos) está en vuelta/pelicula.ts y el cielo en vuelta/cielo.ts. Sin JavaScript
 * o con movimiento reducido se ve la foto de noche quieta, con las dos frases y el botón.
 */
export function Vuelta() {
  const rootRef = useRef<HTMLElement>(null);

  // La escena crece al arrancar. Si se llegó con un enlace directo a algo de más abajo (#dudas,
  // #registro), se vuelve a acomodar: Safari no lo hace solo.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const destino = id && performance.now() < 10_000 ? document.getElementById(decodeURIComponent(id)) : null;
    const root = rootRef.current;
    if (!destino || !root || !(root.compareDocumentPosition(destino) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    const cuadro = window.requestAnimationFrame(() => destino.scrollIntoView());
    return () => window.cancelAnimationFrame(cuadro);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ ok: "(prefers-reduced-motion: no-preference)", vertical: VERTICAL }, (ctx) => {
        const { ok, vertical } = ctx.conditions as { ok: boolean; vertical: boolean };
        const root = rootRef.current;
        if (!ok || !root) return;
        return filma(root, vertical);
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.scene} aria-labelledby="drop-002-title">
      <div className={styles.frame} data-marco data-header-overlay="">
        {/* 1 y 2 · Atardecer */}
        <div className={styles.tarde} data-tarde aria-hidden="true">
          <div className={styles.cajaTarde} data-caja-tarde>
            <div className={styles.capa} data-tarde-fondo>
              <Capa {...FOTOS.tarde} />
            </div>
          </div>
          <div className={styles.sol} data-sol />
          <span className={`${styles.palabra} ${styles.enEl}`} data-atras="enel">
            En el
          </span>
          <span className={`${styles.palabra} ${styles.drop}`} data-atras="drop">
            Drop
          </span>
          <span className={`${styles.palabra} ${styles.uno}`} data-atras="uno">
            001
          </span>
          <div className={styles.cajaTarde}>
            <div className={styles.capa} data-tarde-gente>
              <Capa {...FOTOS.tardeGente} className={styles.franjaTarde} />
            </div>
          </div>
          <div className={styles.cajaTarde}>
            <div className={`${styles.capa} ${styles.ocaso}`} data-ocaso>
              <Capa {...FOTOS.ocaso} />
            </div>
          </div>
          <div className={styles.piso} data-piso />
          <div className={styles.frente} data-frente>
            <span className={styles.teDimos}>
              {["te", "dimos", "la"].map((w) => (
                <span key={w} className={styles.pieza} data-corta="">
                  {w}
                </span>
              ))}
            </span>
            <span className={styles.espalda} data-espalda>
              {Array.from("espalda.").map((c, i) => (
                <span key={i} className={styles.letra} data-letra="">
                  {c}
                </span>
              ))}
            </span>
          </div>
        </div>

        {/* 4 y 5 · Noche: ya están de frente */}
        <div className={styles.noche} data-noche>
          <div className={styles.cajaNoche} data-caja-noche>
            <div className={styles.capa} data-camara>
              <Capa {...FOTOS.noche} alt={getMedia("campana-noche-h")?.alt ?? "Los cuatro de frente, de noche, con las piezas del Drop 002"} />
              <div className={styles.numero} data-numero aria-hidden="true">
                {["0", "0", "2"].map((d, i) => (
                  <span key={i} className={styles.digito} data-digito="">
                    {d}
                  </span>
                ))}
              </div>
              <div className={styles.despega} />
              <Capa {...FOTOS.nocheGente} className={styles.franjaNoche} />
              <div className={styles.sombra} data-sombra />
              {/* La estrella de la Órbita, prendida en lo oscuro, justo donde está bordada. */}
              <div className={styles.bordado} data-bordado aria-hidden="true">
                <svg viewBox="235 225 424 425" fill="currentColor" focusable="false">
                  <path d={STAR} />
                </svg>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- luz decorativa de la escena, sin optimizador en hosting estático. */}
              <img className={styles.haz} data-haz src={asset("/media/vuelta/haz.webp")} alt="" width={560} height={373} loading="lazy" decoding="async" />
            </div>
          </div>
          <div className={styles.suelo} data-suelo />
        </div>

        {/* 3 · La estrella, su órbita y la ventana */}
        <canvas className={styles.cielo} data-cielo aria-hidden="true" />

        <div className={styles.orillaArriba} data-orilla-arriba />
        <div className={styles.orillaAbajo} data-orilla-abajo />

        <div className={styles.final}>
          <p className={styles.quieto}>En el Drop&nbsp;001 te dimos la&nbsp;espalda.</p>
          <h2 id="drop-002-title" className={styles.titulo}>
            <span className="sr-only">En el 002 nos volteamos.</span>
            <span className={styles.linea} aria-hidden="true">
              <span className={styles.arriba}>
                <span className={`${styles.voltea} ${styles.angosta}`} data-voltea="">
                  En el
                </span>
                <span className={`${styles.voltea} ${styles.ancha}`} data-voltea="">
                  002
                </span>
                <span className={`${styles.voltea} ${styles.angosta}`} data-voltea="">
                  nos
                </span>
              </span>
              <span className={`${styles.voltea} ${styles.volteamos}`} data-voltea="">
                volteamos.
              </span>
            </span>
          </h2>
          <a href="#piezas-002" className={`btn btn--light btn--lg ${styles.cta}`} data-cta>
            Ver las cuatro piezas
            <ArrowIcon className="btn__arrow" />
          </a>
        </div>
      </div>

      {/* Aviso: vive fuera del cuadro para verse desde que la escena asoma. */}
      <div className={styles.sigueCaja}>
        <button type="button" className={styles.sigue} data-sigue aria-label="Sigue bajando: ir a lo que sigue">
          <span className={styles.sigueCuerpo} data-sigue-cuerpo>
            <span className={styles.sigueTexto} aria-hidden="true">
              <span data-sigue-a>Sigue bajando</span>
              <span className={styles.sigueB} data-sigue-b>
                Las cuatro piezas
              </span>
            </span>
            <span className={styles.sigueOrbita} data-sigue-orbita aria-hidden="true">
              <svg viewBox="0 0 44 72" focusable="false">
                <ellipse cx="22" cy="36" rx="10" ry="32" />
                <path d="M22 4A10 32 0 0 1 22 68" pathLength={1} data-sigue-arco="" />
              </svg>
              <span className={styles.sigueEco} data-sigue-eco />
              <Estrella className={styles.sigueEstrella} data-sigue-estrella="" />
            </span>
          </span>
        </button>
      </div>
    </section>
  );
}
