"use client";

import { useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/motion";

/**
 * Movimiento con el scroll para secciones editoriales, declarado con atributos:
 *
 *   data-parallax="8"   la foto se desplaza ±8 % dentro de su marco (el padre recorta).
 *   data-drift="10"     el bloque flota a otra velocidad (negativo = sentido opuesto).
 *   data-clip           el marco se abre (clip-path redondeado) al entrar.
 *   data-expand         el recorte que declara su CSS se abre a sangre con el scroll.
 *   data-reveal         aparece una vez (sube y se aclara), en lote con sus vecinos.
 *   data-draw           los trazos <path> del SVG se dibujan con el scroll.
 *
 * Todo con transform/opacity/clip-path y solo sin movimiento reducido: sin
 * JavaScript (o con prefers-reduced-motion) el contenido se ve completo y quieto.
 */
export function applySceneMotion(root: HTMLElement) {
  const all = <T extends Element = HTMLElement>(selector: string) => Array.from(root.querySelectorAll<T>(selector));

  all("[data-parallax]").forEach((el) => {
    const amount = Math.min(20, Math.max(2, Number(el.dataset.parallax) || 8));
    const frame = el.parentElement ?? el;
    gsap.set(el, { scale: 1 + (amount * 2.2) / 100 });
    gsap.fromTo(
      el,
      { yPercent: -amount },
      { yPercent: amount, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: 0.5 } },
    );
  });

  all("[data-drift]").forEach((el) => {
    const amount = Number(el.dataset.drift) || 10;
    gsap.fromTo(
      el,
      { yPercent: amount },
      {
        yPercent: -amount,
        ease: "none",
        scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: 0.6 },
      },
    );
  });

  all("[data-clip]").forEach((el) => {
    const radius = getComputedStyle(el).borderTopLeftRadius || "0px";
    gsap.fromTo(
      el,
      { clipPath: `inset(9% 7% 9% 7% round ${radius})` },
      {
        clipPath: `inset(0% 0% 0% 0% round ${radius})`,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top 96%", end: "top 42%", scrub: 0.6 },
      },
    );
  });

  const reveals = all("[data-reveal]");
  if (reveals.length) {
    // Sin transición CSS mientras GSAP mueve el bloque (no se pelean) y, al terminar,
    // sin estilos en línea: el hover con transform de tarjetas y filas vuelve a funcionar.
    gsap.set(reveals, { opacity: 0, y: 28, transition: "none" });
    ScrollTrigger.batch(reveals, {
      start: "top 90%",
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: "alvento",
          stagger: 0.09,
          overwrite: true,
          clearProps: "opacity,transform,transition",
        });
      },
    });
  }

  // Marco que se abre a sangre: parte del recorte que declara el CSS (mismo estado sin JS).
  all("[data-expand]").forEach((el) => {
    const from = getComputedStyle(el).clipPath;
    if (!from || from === "none") return;
    const to = from.replace(/-?\d*\.?\d+(px|%)?/g, "0px");
    gsap.fromTo(
      el,
      { clipPath: from },
      { clipPath: to, ease: "none", scrollTrigger: { trigger: el, start: "top 62%", end: "bottom 70%", scrub: 0.6 } },
    );
  });

  all<SVGSVGElement>("[data-draw]").forEach((svg) => {
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>("path"));
    if (!paths.length) return;
    paths.forEach((p) => {
      // Con pathLength la longitud ya está normalizada (los guiones se miden en esa escala).
      const length = Number(p.getAttribute("pathLength")) || p.getTotalLength();
      gsap.set(p, { strokeDasharray: length, strokeDashoffset: length });
    });
    gsap.to(paths, {
      strokeDashoffset: 0,
      ease: "none",
      stagger: 0.12,
      scrollTrigger: { trigger: svg, start: "top 92%", end: "top 30%", scrub: 0.6 },
    });
  });
}

// Si el contenido de arriba cambia de alto después de cargar (catálogo, carrito, fuentes),
// los disparadores se recalculan. Un solo observador para todas las escenas.
let watchers = 0;
let observer: ResizeObserver | null = null;
let lastHeight = 0;
let refreshTimer: number | undefined;

function watchLayout() {
  watchers += 1;
  if (observer || typeof ResizeObserver === "undefined") return;
  lastHeight = document.body.scrollHeight;
  observer = new ResizeObserver(() => {
    const height = document.body.scrollHeight;
    if (Math.abs(height - lastHeight) < 2) return;
    lastHeight = height;
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 220);
  });
  observer.observe(document.body);
}

function unwatchLayout() {
  watchers = Math.max(0, watchers - 1);
  if (watchers > 0 || !observer) return;
  observer.disconnect();
  observer = null;
  window.clearTimeout(refreshTimer);
}

/** Aplica el movimiento declarado por atributos dentro de `ref` (se limpia solo). */
export function useSceneMotion(ref: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        applySceneMotion(root);
        watchLayout();
        return unwatchLayout;
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
}

type SceneTag = "section" | "article" | "header";

/**
 * Contenedor cliente mínimo para secciones del servidor: renderiza la etiqueta y
 * aplica el movimiento por atributos a sus descendientes.
 */
export function ScrollScene({
  as: Tag = "section",
  children,
  className,
  id,
  style,
  ...attributes
}: {
  as?: SceneTag;
  children: ReactNode;
  className?: string;
  id?: string;
  style?: CSSProperties;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  [data: `data-${string}`]: string | undefined;
}) {
  const ref = useRef<HTMLElement>(null);
  useSceneMotion(ref);
  return (
    <Tag ref={ref} className={className} id={id} style={style} {...attributes}>
      {children}
    </Tag>
  );
}
