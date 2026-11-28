"use client";

import { useEffect, useRef, useState } from "react";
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
 * Galería: retícula en escritorio y carrusel táctil con scroll-snap en móvil.
 * El padre la monta con `key` por color; al cambiar, las fotos entran con un fundido corto.
 */
export function ProductGallery({ images, productName, colorName, priority = false, variant = "page", animateIn = false }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !animateIn || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      track.querySelectorAll("picture"),
      { opacity: 0.2 },
      { opacity: 1, duration: 0.45, stagger: 0.05, ease: "power2.out" },
    );
    return () => {
      tween.kill();
    };
  }, [animateIn]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      setIndex(Math.min(images.length - 1, Math.max(0, i)));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, [images.length]);

  const go = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.min(images.length - 1, Math.max(0, index + dir));
    track.scrollTo({ left: next * track.clientWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <div className={styles.gallery} data-variant={variant} aria-roledescription="galería" aria-label={`Fotos de ${productName} en ${colorName}`}>
      <div ref={trackRef} className={styles.track} tabIndex={0} aria-label="Desliza para ver más fotos">
        {images.map((id, i) => (
          <figure key={`${id}-${i}`} className={styles.slide} aria-label={`Foto ${i + 1} de ${images.length}`}>
            <Photo
              id={id}
              sizes={
                variant === "quick"
                  ? "(max-width: 767px) 100vw, 520px"
                  : i === 0
                    ? "(max-width: 899px) 100vw, 56vw"
                    : "(max-width: 899px) 100vw, 28vw"
              }
              priority={priority && i === 0}
              imgClassName={styles.img}
              data-gallery-main={i === 0 ? "" : undefined}
            />
          </figure>
        ))}
      </div>
      {images.length > 1 ? (
        <div className={styles.controls}>
          <button type="button" className={styles.navBtn} onClick={() => go(-1)} disabled={index === 0} aria-label="Foto anterior">
            <ArrowIcon style={{ transform: "scaleX(-1)" }} />
          </button>
          <p className={`${styles.counter} mono`} aria-live="polite">
            {index + 1} / {images.length}
          </p>
          <button type="button" className={styles.navBtn} onClick={() => go(1)} disabled={index === images.length - 1} aria-label="Foto siguiente">
            <ArrowIcon />
          </button>
        </div>
      ) : null}
    </div>
  );
}
