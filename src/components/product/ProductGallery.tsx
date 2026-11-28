"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Photo } from "@/components/Photo";
import { ArrowIcon } from "@/components/ui/icons";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import styles from "./ProductGallery.module.css";

interface Props {
  images: string[];
  productName: string;
  colorName: string;
  /** La primera foto es el LCP de la ficha. */
  priority?: boolean;
  variant?: "page" | "quick";
  /** Fundido de entrada (al cambiar de color; nunca en la primera carga). */
  animateIn?: boolean;
}

/**
 * Galería redondeada.
 * - Ficha en escritorio: foto principal con fundido entre fotos, miniaturas y zoom al clic.
 * - Ficha en móvil y vista rápida: carrusel táctil con scroll-snap y puntos.
 * El padre la monta con `key` por color; al cambiar, las fotos entran con un fundido corto.
 * La foto activa lleva `data-gallery-active` (origen del vuelo al carrito).
 */
export function ProductGallery({ images, productName, colorName, priority = false, variant = "page", animateIn = false }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const count = images.length;

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !animateIn || prefersReducedMotion()) return;
    const tween = gsap.fromTo(track.querySelectorAll("picture"), { opacity: 0.15 }, { opacity: 1, duration: 0.5, stagger: 0.04, ease: "power2.out" });
    return () => {
      tween.kill();
    };
  }, [animateIn]);

  // Carrusel (móvil / vista rápida): la foto activa sale del desplazamiento.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (track.scrollWidth <= track.clientWidth + 2) return;
      const first = track.firstElementChild as HTMLElement | null;
      if (!first) return;
      const step = first.offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0);
      const next = Math.round(track.scrollLeft / Math.max(1, step));
      setIndex(Math.min(count - 1, Math.max(0, next)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      track.removeEventListener("scroll", onScroll);
    };
  }, [count]);

  const go = (next: number) => {
    const target = Math.min(count - 1, Math.max(0, next));
    const track = trackRef.current;
    setZoom(false);
    setIndex(target);
    if (track && track.scrollWidth > track.clientWidth + 2) {
      const first = track.firstElementChild as HTMLElement | null;
      const step = (first?.offsetWidth ?? track.clientWidth) + (parseFloat(getComputedStyle(track).columnGap) || 0);
      track.scrollTo({ left: target * step, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(index - 1);
    } else if (event.key === "Escape" && zoom) {
      event.stopPropagation();
      setZoom(false);
    }
  };

  // Zoom (ficha, puntero fino): la foto se acerca donde haces clic y sigue al cursor.
  const aim = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    const img = trackRef.current?.querySelector<HTMLImageElement>("[data-gallery-active]");
    if (!stage || !img) return;
    const r = stage.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100));
    const y = Math.min(100, Math.max(0, ((clientY - r.top) / r.height) * 100));
    img.style.transformOrigin = `${x}% ${y}%`;
  };

  const toggleZoom = (event: MouseEvent<HTMLButtonElement>) => {
    if (zoom) {
      setZoom(false);
      return;
    }
    if (event.detail === 0) {
      const img = trackRef.current?.querySelector<HTMLImageElement>("[data-gallery-active]");
      if (img) img.style.transformOrigin = "50% 50%";
    } else {
      aim(event.clientX, event.clientY);
    }
    setZoom(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (zoom) aim(event.clientX, event.clientY);
  };

  const label = `Fotos de ${productName} en ${colorName}`;

  return (
    <div className={styles.gallery} data-variant={variant} data-thumbs={variant === "page" && count > 1 ? "" : undefined} role="group" aria-roledescription="galería" aria-label={label}>
      {variant === "page" && count > 1 ? (
        <div className={styles.thumbs} role="group" aria-label="Elegir foto">
          {images.map((id, i) => (
            <button
              key={`${id}-${i}`}
              type="button"
              className={styles.thumb}
              aria-label={`Ver foto ${i + 1} de ${count}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => go(i)}
            >
              <Photo id={id} sizes="96px" alt="" imgClassName={styles.thumbImg} />
            </button>
          ))}
        </div>
      ) : null}

      <div ref={stageRef} className={styles.stage} data-zoom={zoom ? "" : undefined}>
        <div ref={trackRef} className={styles.track} tabIndex={0} role="group" aria-label="Fotos: desliza o usa las flechas" onKeyDown={onKey}>
          {images.map((id, i) => (
            <figure key={`${id}-${i}`} className={styles.slide} data-active={i === index ? "" : undefined}>
              <Photo
                id={id}
                sizes={variant === "quick" ? "(max-width: 767px) 100vw, 520px" : "(max-width: 899px) 90vw, 52vw"}
                priority={priority && i === 0}
                imgClassName={styles.img}
                draggable={false}
                data-gallery-main={i === 0 ? "" : undefined}
                data-gallery-active={i === index ? "" : undefined}
                data-media-id={id}
              />
            </figure>
          ))}
        </div>

        {variant === "page" ? (
          <button
            type="button"
            className={styles.zoomBtn}
            aria-label={zoom ? "Alejar foto" : "Acercar foto"}
            aria-pressed={zoom}
            onClick={toggleZoom}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setZoom(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && zoom) setZoom(false);
              else if (event.key === "ArrowRight") go(index + 1);
              else if (event.key === "ArrowLeft") go(index - 1);
            }}
          />
        ) : null}

        {count > 1 ? (
          <>
            <p className={`${styles.counter} mono`} aria-hidden="true">
              {index + 1} / {count}
            </p>
            <div className={styles.arrows}>
              <button type="button" className={styles.navBtn} onClick={() => go(index - 1)} disabled={index === 0} aria-label="Foto anterior">
                <ArrowIcon style={{ transform: "scaleX(-1)" }} />
              </button>
              <button type="button" className={styles.navBtn} onClick={() => go(index + 1)} disabled={index === count - 1} aria-label="Foto siguiente">
                <ArrowIcon />
              </button>
            </div>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div className={styles.dots} aria-hidden="true">
          {images.map((id, i) => (
            <span key={`${id}-${i}`} data-active={i === index ? "" : undefined} />
          ))}
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        Foto {index + 1} de {count}
      </p>
    </div>
  );
}
