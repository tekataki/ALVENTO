"use client";

import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import { Photo } from "@/components/Photo";
import { ArrowIcon, PlusIcon } from "@/components/ui/icons";
import { gsap, useGSAP } from "@/lib/motion";
import { asset } from "@/lib/site";
import styles from "./Vuelta.module.css";

/** Celular y tableta parada usan las fotos verticales (igual que el hero). */
const VERTICAL = "(max-width: 767px), (orientation: portrait) and (max-width: 1199px)";

/**
 * La estrella bordada de la Sudadera Órbita, calcada de la foto de noche (misma forma y
 * proporción en las dos). Se prende sola en lo oscuro y la luz descubre que estaba en su pecho.
 */
const STAR = "M659 455C645 440 630 437 610 434C570 428 530 420 512 410C498 402 500 388 505 375C520 335 550 275 577 225C550 262 525 302 500 330C475 365 450 395 420 408C385 420 330 428 285 433C262 436 255 445 235 459C250 457 262 455 275 455C310 454 345 455 368 463C390 472 392 490 385 512C372 555 345 605 321 650C350 605 385 550 425 510C455 482 480 465 510 460C555 452 600 455 640 452C650 451 652 457 659 455Z";

/** Dónde queda cada prenda en la foto de noche, en % de la foto (horizontal y vertical). */
const PIECES = [
  { slug: "playera-hierro", label: "Playera Hierro", h: [38.4, 62], v: [15.5, 61.5] },
  { slug: "sudadera-orbita", label: "Sudadera Órbita", h: [53.6, 70], v: [38.6, 64.4] },
  { slug: "chaqueta-piloto", label: "Chaqueta Piloto", h: [68.2, 68], v: [62, 62.6] },
  { slug: "hoodie-norte", label: "Hoodie Norte", h: [83.4, 66], v: [86.2, 61] },
] as const;

/**
 * Drop 002 · el momento fuerte. Los cuatro del hero te dan la espalda al atardecer; se va la
 * luz, entra un reflector por la derecha y ya están de frente, con lo nuevo puesto.
 *
 * La escena se queda fija mientras bajas (scrub). Solo se mueven transform y opacity: la
 * "luz" es una franja oscura que se recorre. Sin movimiento se ve directo la foto de noche.
 */
export function Vuelta() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ ok: "(prefers-reduced-motion: no-preference)", vertical: VERTICAL }, (ctx) => {
        const { ok, vertical } = ctx.conditions as { ok: boolean; vertical: boolean };
        const root = rootRef.current;
        if (!ok || !root) return;
        const q = <T extends Element>(s: string) => root.querySelector<T>(s);
        const frame = q<HTMLElement>("[data-marco]")!;
        const dark = q<HTMLElement>("[data-oscuro]")!;
        root.dataset.vivo = "";

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.6 },
        });
        tl
          // Atardecer, de cerca: los cuatro de espaldas y el relieve con el último sol.
          .fromTo(q("[data-tarde]"), { scale: vertical ? 1.5 : 1.02 }, { scale: vertical ? 1.62 : 1.12, duration: 0.44 }, 0)
          .fromTo(q("[data-frase-a]"), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.1, ease: "power2.out" }, 0.02)
          .to(q("[data-frase-a]"), { autoAlpha: 0, y: -30, duration: 0.08, ease: "power1.in" }, 0.27)
          // Se va el sol.
          .fromTo(q("[data-ocaso]"), { opacity: 0 }, { opacity: 1, duration: 0.17, ease: "power1.in" }, 0.25)
          .set(q("[data-noche]"), { autoAlpha: 1 }, 0.42)
          // En lo oscuro se prende una estrella, sola. Se acomoda justo donde está bordada.
          .fromTo(q("[data-chispa]"), { scale: 0, rotation: -200, autoAlpha: 0 }, { scale: 1, rotation: 12, autoAlpha: 1, duration: 0.09, ease: "power2.out" }, 0.365)
          .to(q("[data-chispa]"), { scale: 0.5, rotation: 0, duration: 0.1, ease: "power2.inOut" }, 0.455)
          .to(q("[data-chispa]"), { autoAlpha: 0, duration: 0.1 }, 0.66)
          // Prende el reflector: la sombra se recorre hacia la izquierda.
          .fromTo(dark, { x: 0 }, { x: () => -dark.offsetWidth * (vertical ? 0.762 : 0.602), duration: 0.3, ease: "power1.inOut" }, 0.44)
          .fromTo(root.querySelectorAll("[data-foto-noche]"), { scale: 1.12 }, { scale: 1, duration: 0.4, ease: "power1.out" }, 0.42)
          .fromTo(root.querySelectorAll("[data-letrero]"), { opacity: 0, xPercent: 7 }, { opacity: 1, xPercent: 0, duration: 0.26, ease: "power2.out" }, 0.52)
          .fromTo(q("[data-frase-b]"), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.12, ease: "power2.out" }, 0.62)
          .fromTo(root.querySelectorAll("[data-punto]"), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.07, stagger: 0.025, ease: "back.out(2)" }, 0.74)
          // Un respiro al final para verla completa.
          .to({}, { duration: 0.1 }, 0.9);

        // El encabezado se lee claro mientras la escena ocupa la pantalla.
        frame.setAttribute("data-header-overlay", "");
        return () => {
          delete root.dataset.vivo;
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.scene}>
      <div className={styles.frame} data-marco data-header-overlay="">
        <div className={styles.stage}>
          <div className={`${styles.layer} ${styles.tarde}`} data-tarde>
            <Photo id="campana-jardin-cerca" mobile={{ id: "campana-jardin-v", media: VERTICAL, sizes: "150vw" }} sizes="(min-aspect-ratio: 16/9) 104vw, 186vh" alt="" className={styles.picture} imgClassName={styles.img} />
          </div>
          <div className={styles.ocaso} data-ocaso />

          <div className={styles.night} data-noche>
            <div className={styles.layer} data-foto-noche>
              <Photo id="campana-noche-h" mobile={{ id: "campana-noche-v", media: VERTICAL, sizes: "100vw" }} sizes="(min-aspect-ratio: 16/9) 100vw, 178vh" className={styles.picture} imgClassName={styles.img} />
              {/* Dos manos de pintura: una se funde con el muro y la otra se ve sobre las plantas. */}
              <span className={`${styles.sign} ${styles.coat}`} data-letrero aria-hidden="true">
                002
              </span>
              <span className={styles.sign} data-letrero aria-hidden="true">
                002
              </span>
              <picture className={styles.people}>
                <source media={VERTICAL} srcSet={`${asset("/media/capas/noche-v-720.webp")} 720w, ${asset("/media/capas/noche-v-1200.webp")} 1200w`} sizes="100vw" />
                {/* Los cuatro, recortados: el letrero queda pintado en el muro, detrás de ellos. */}
                <img
                  src={asset("/media/capas/noche-h-1200.webp")}
                  srcSet={`${asset("/media/capas/noche-h-1200.webp")} 1200w, ${asset("/media/capas/noche-h-2000.webp")} 2000w`}
                  sizes="(min-aspect-ratio: 16/9) 100vw, 178vh"
                  alt=""
                  width={2400}
                  height={1350}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            </div>
            <div className={styles.dark} data-oscuro />
            <div className={styles.points}>
              {PIECES.map((p) => (
                <Link
                  key={p.slug}
                  href={`/tienda/${p.slug}/`}
                  className={styles.point}
                  aria-label={p.label}
                  data-punto
                  style={{ "--hx": `${p.h[0]}%`, "--hy": `${p.h[1]}%`, "--vx": `${p.v[0]}%`, "--vy": `${p.v[1]}%` } as CSSProperties}
                >
                  <PlusIcon size={18} />
                  <span className={styles.pointTag}>{p.label}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className={`${styles.layer} ${styles.sparkLayer}`} data-foto-noche aria-hidden="true">
            <svg className={styles.spark} data-chispa viewBox="235 225 424 425" fill="currentColor" focusable="false">
              <path d={STAR} />
            </svg>
          </div>
        </div>

        <div className={styles.words}>
          <p className={styles.phraseA} data-frase-a>
            En el Drop&nbsp;001 te dimos la&nbsp;espalda.
          </p>
          <div className={styles.phraseB} data-frase-b>
            <h2 id="drop-002-title" className={styles.title}>
              En el 002 <br />
              nos volteamos.
            </h2>
            <a href="#piezas-002" className="btn btn--light btn--lg">
              Ver las cuatro piezas
              <ArrowIcon className="btn__arrow" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
