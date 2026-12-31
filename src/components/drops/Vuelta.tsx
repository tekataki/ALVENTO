"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Estrella } from "@/components/brand/Emblema";
import { ArrowIcon } from "@/components/ui/icons";
import { getMedia } from "@/lib/media";
import { gsap, useGSAP } from "@/lib/motion";
import { asset } from "@/lib/site";
import { filma } from "./vuelta/pelicula";
import styles from "./Vuelta.module.css";

/** Celular y tableta parados usan las fotos verticales. Acostados, las anchas: ahí el alto es muy poco. */
const VERTICAL = "(orientation: portrait) and (max-width: 1199px)";

const lista = (nombre: string, ext: string, anchos: number[]) => anchos.map((w) => `${asset(`/media/vuelta/${nombre}-${w}.${ext}`)} ${w}w`).join(", ");

/** Una palabra letra por letra: cada una tiene cara, canto y sombra, y se mueve sola (vuelta/letras.ts). */
function Palabra({ texto, lado, className }: { texto: string; lado: "a" | "b"; className: string | undefined }) {
  return (
    <span className={`${styles.palabra} ${className ?? ""}`} data-palabra={lado}>
      {Array.from(texto, (l, i) => (
        <span key={i} className={styles.letra} data-letra="" style={{ "--i": i } as CSSProperties}>
          <span className={styles.viva} data-viva="" data-l={l}>
            <span className={styles.cara}>{l}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Drop 002 · una película corta que corre sola.
 *
 *  1. Atardecer: los cuatro de espaldas. "En el Drop 001 te dimos la espalda."
 *  2. Se va el sol y el viento se lleva las palabras.
 *  3. En lo oscuro se prende la estrella, gira y su luz los alcanza.
 *  4. Cada uno se da la vuelta en su lugar: son las mismas cuatro personas en las dos fotos.
 *  5. La cámara se aleja, entra el reflector y aparece el 002 en la pared.
 *  6. "En el 002 nos volteamos." y el botón.
 *
 * Con bajar tantito corre hasta el final; con subir tantito, se regresa. El guion y quién lo corre
 * están en vuelta/pelicula.ts; el dibujo, en vuelta/telon.ts. Sin JavaScript, con movimiento
 * reducido o en un aparato sin WebGL 2 se ve la foto de noche quieta, con las dos frases y el botón.
 */
export function Vuelta() {
  const rootRef = useRef<HTMLElement>(null);
  /** Cada intento estrena lienzo: a uno que perdió su memoria de video ya no se le puede pintar. */
  const [intento, setIntento] = useState(0);
  const [puede, setPuede] = useState(true);

  // Si la escena se queda quieta, se encoge. A quien llegó con un enlace directo a algo de más abajo
  // (#dudas, #registro) se le vuelve a acomodar: Safari no lo hace solo.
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
        const ahorra = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
        const corre = ok && puede && !ahorra && "WebGL2RenderingContext" in window;
        root?.toggleAttribute("data-quieta", !corre);
        if (!root || !corre) return;
        return filma(root, vertical, (motivo) => {
          if (motivo === "sin memoria" && intento < 3) setIntento((n) => n + 1);
          else setPuede(false);
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [intento, puede], revertOnUpdate: true },
  );

  return (
    <section ref={rootRef} className={styles.scene} aria-labelledby="drop-002-title">
      <div className={styles.frame} data-marco data-header-overlay="">
        {/* Si no hay película: la noche, quieta. Con película ni siquiera se baja. */}
        <picture className={styles.quieta}>
          <source type="image/avif" media={VERTICAL} srcSet={lista("noche-v", "avif", [720, 1080, 1440])} sizes="112vw" />
          <source type="image/webp" media={VERTICAL} srcSet={lista("noche-v", "webp", [720, 1080, 1440])} sizes="112vw" />
          <source type="image/avif" srcSet={lista("noche-h", "avif", [1200, 1920, 2400])} sizes="(min-aspect-ratio: 16/9) 100vw, 178vh" />
          <img
            src={asset("/media/vuelta/noche-h-1200.webp")}
            srcSet={lista("noche-h", "webp", [1200, 1920, 2400])}
            sizes="(min-aspect-ratio: 16/9) 100vw, 178vh"
            alt={getMedia("campana-noche-h")?.alt ?? "Los cuatro de frente, de noche, con las piezas del Drop 002"}
            width={2400}
            height={1350}
            loading="lazy"
            decoding="async"
          />
        </picture>

        <canvas key={intento} className={styles.telon} data-telon aria-hidden="true" />

        <div className={styles.tarde} aria-hidden="true">
          <span className={`${styles.chica} ${styles.enEl}`} data-en-el="">
            En el
          </span>
          <div className={styles.frente}>
            <span className={styles.chica}>
              {["te", "dimos", "la"].map((w) => (
                <span key={w} className={styles.pieza} data-corta="">
                  {w}
                </span>
              ))}
            </span>
            <Palabra texto="espalda." lado="a" className={styles.espalda} />
          </div>
        </div>

        <div className={styles.final}>
          <div className={styles.frase}>
            <p className={styles.quieto}>En el Drop&nbsp;001 te dimos la&nbsp;espalda.</p>
            <h2 id="drop-002-title" className={styles.titulo}>
              <span className="sr-only">En el 002 nos volteamos.</span>
              <span className={styles.chica} aria-hidden="true">
                {["En", "el", "002", "nos"].map((w) => (
                  <span key={w} className={styles.pieza} data-renglon="">
                    {w}
                  </span>
                ))}
              </span>
              <span aria-hidden="true">
                <Palabra texto="volteamos." lado="b" className={styles.volteamos} />
              </span>
            </h2>
          </div>
          <a href="#piezas-002" className={`btn btn--light btn--lg ${styles.cta}`} data-cta>
            Ver las cuatro piezas
            <ArrowIcon className="btn__arrow" />
          </a>
        </div>
      </div>

      {/* Aviso: vive fuera del cuadro para verse desde que la escena asoma. Se va al arrancar. */}
      <div className={styles.sigueCaja}>
        <button type="button" className={styles.sigue} data-sigue aria-label="Sigue bajando: ver cómo se voltean">
          <span className={styles.sigueTexto} aria-hidden="true">
            Sigue bajando
          </span>
          <span className={styles.sigueOrbita} aria-hidden="true">
            <svg viewBox="0 0 44 72" focusable="false">
              <ellipse cx="22" cy="36" rx="10" ry="32" />
            </svg>
            <span className={styles.sigueCae}>
              <Estrella className={styles.sigueEstrella} />
            </span>
          </span>
        </button>
      </div>
    </section>
  );
}
