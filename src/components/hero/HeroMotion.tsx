"use client";

import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { whenIntroRevealed } from "@/lib/intro";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/motion";
import { ENTRANCE_GUST, SCROLL_GUSTS, gustPath } from "./wind";

if (typeof window !== "undefined") gsap.registerPlugin(DrawSVGPlugin);

/**
 * Tramos del scroll (0 = hero arriba, 1 = hero fuera) en los que cada ráfaga se dibuja y
 * se va. La capa de viento se queda fija en pantalla mientras el hero sube, así que las
 * ráfagas bajas terminan antes (el borde inferior del hero las alcanza primero).
 */
const GUST_SCROLL: ReadonlyArray<readonly [start: number, mid: number, end: number]> = [
  [0, 0.26, 0.52],
  [0.05, 0.24, 0.44],
  [0.02, 0.17, 0.34],
  [0.12, 0.36, 0.62],
];

const noopSubscribe = () => () => {};

/**
 * La marca data-hero-enter (script de arranque) ya la tomó este documento y la entrada
 * aún no se reproduce. Sobrevive al doble montaje de StrictMode (sin pintar entre ambos).
 */
let entrancePending = false;

/**
 * Sección del hero con su movimiento (el contenido llega del servidor como children).
 *
 * Entrada: tras la intro (al empezar su revelación) o al cargar si no hubo intro. Solo
 * se oculta texto cuando aún no se ha pintado (marca data-hero-enter del arranque, o
 * montaje en una navegación del cliente), así nunca parpadea.
 * Scroll (scrub): el eslogan se reduce, sube y se desvanece; la foto hace parallax/zoom;
 * la capa se oscurece hacia la cinta negra y las ráfagas de viento se dibujan.
 * Con movimiento reducido: todo fijo y visible.
 */
export function HeroMotion({ className, variant, children }: { className?: string; variant: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // En la hidratación vale false (el HTML ya se pintó); en una navegación del cliente, true.
  const clientRender = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const mountedByClient = useRef(clientRender);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const html = document.documentElement;
      if (html.hasAttribute("data-hero-enter")) entrancePending = true;
      window.__alventoHeroActive = true;
      if (!window.matchMedia(MOTION_OK).matches) html.removeAttribute("data-hero-enter");

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = <T extends Element>(selector: string) => root.querySelector<T>(selector);
        const wind = q<SVGSVGElement>("[data-hero-wind]")!;
        const gusts = SCROLL_GUSTS.map((_, i) => q<SVGPathElement>(`[data-hero-gust="${i}"]`)!);
        const entranceGust = q<SVGPathElement>("[data-hero-gust-entrance]")!;
        const copy = q<HTMLElement>("[data-hero-copy]");
        const actions = q<HTMLElement>("[data-hero-actions]");
        const cue = q<HTMLElement>("[data-hero-cue]");
        const parallax = q<HTMLElement>("[data-hero-parallax]");
        const shade = q<HTMLElement>("[data-hero-shade]");

        // ── Trazos a la medida real del hero (1 px del viewBox = 1 px en pantalla) ──
        const layout = () => {
          const w = Math.max(root.clientWidth, 1);
          const h = Math.max(root.clientHeight, 1);
          wind.setAttribute("viewBox", `0 0 ${w} ${h}`);
          gusts.forEach((path, i) => path.setAttribute("d", gustPath(SCROLL_GUSTS[i]!, w, h)));
          entranceGust.setAttribute("d", gustPath(ENTRANCE_GUST, w, h));
        };
        layout();
        gsap.set([...gusts, entranceGust], { drawSVG: "0% 0%", opacity: 0 });
        gsap.set(wind, { visibility: "visible" });

        // ── Al bajar: todo atado al scroll (scrub) ───────────────────────────
        const scroll = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom top",
            scrub: 0.7,
            invalidateOnRefresh: true,
            onRefreshInit: layout,
          },
        });
        scroll
          .to(copy, { scale: 0.6, yPercent: -14, transformOrigin: "0% 100%", duration: 0.7 }, 0)
          // Se desvanece antes de llegar a la franja del encabezado (que sigue transparente).
          .to(copy, { opacity: 0, duration: 0.46, ease: "power1.in" }, 0)
          .to(actions, { y: -36, opacity: 0, duration: 0.32 }, 0)
          .to(cue, { opacity: 0, duration: 0.12 }, 0)
          .to(parallax, { yPercent: 30, scale: 1.1, duration: 1 }, 0)
          .to(shade, { opacity: 0.62, duration: 0.75 }, 0.2)
          // La capa de viento sube con el hero y baja lo mismo: queda fija en pantalla.
          .to(wind, { yPercent: 100, duration: 1 }, 0);
        gusts.forEach((path, i) => {
          const [start, mid, end] = GUST_SCROLL[i]!;
          const peak = SCROLL_GUSTS[i]!.opacity;
          scroll
            .fromTo(path, { drawSVG: "0% 0%", opacity: 0 }, { drawSVG: "0% 100%", opacity: peak, duration: mid - start }, start)
            .fromTo(
              path,
              { drawSVG: "0% 100%", opacity: peak },
              { drawSVG: "100% 100%", opacity: 0, duration: end - mid, immediateRender: false },
              mid,
            );
        });

        // ── Entrada: solo si el texto aún no se pintó (si no, parpadearía) ─────
        if (!entrancePending && !mountedByClient.current) return;

        const photo = q<HTMLElement>("[data-hero-photo]");
        const kicker = q<HTMLElement>("[data-hero-kicker]");
        const lead = q<HTMLElement>("[data-hero-lead]")!;
        const rest = q<HTMLElement>("[data-hero-rest]")!;
        const tagline = q<HTMLElement>("[data-hero-tagline]");
        const ctas = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-cta]"));
        const cueInner = q<HTMLElement>("[data-hero-cue-inner]");

        // El título visual es aria-hidden (el sr-only lleva el texto): sin atributos ARIA extra.
        const leadSplit = SplitText.create(lead, { type: "words,chars", aria: "none" });
        const restSplit = SplitText.create(rest, { type: "words,chars", mask: "words", aria: "none", wordsClass: "hero-word" });

        const enter = gsap.timeline({
          paused: true,
          // Estados iniciales en línea en el acto (sin el render diferido de GSAP): al hidratar
          // el ticker aún no corre y la marca data-hero-enter se quita aquí mismo.
          defaults: { lazy: false },
          onComplete: () => {
            leadSplit.revert();
            restSplit.revert();
          },
        });
        enter
          .fromTo(photo, { scale: 1.14 }, { scale: 1, duration: 2.1, ease: "alvento" }, 0)
          .fromTo(kicker, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power2.out" }, 0.1)
          .fromTo(
            leadSplit.chars,
            { opacity: 0, x: -22, yPercent: 12, rotate: -8, filter: "blur(8px)" },
            { opacity: 1, x: 0, yPercent: 0, rotate: 0, filter: "blur(0px)", duration: 0.95, stagger: 0.045, ease: "alvento", clearProps: "filter" },
            0.16,
          )
          .fromTo(restSplit.chars, { yPercent: 118 }, { yPercent: 0, duration: 1, stagger: 0.024, ease: "alvento" }, 0.34)
          .fromTo(tagline, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power2.out" }, 0.82)
          .fromTo(ctas, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: "power2.out" }, 0.92)
          .fromTo(cueInner, { y: -10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power2.out" }, 1.2)
          // Una ráfaga cruza una sola vez: el viento marca el camino.
          .fromTo(
            entranceGust,
            { drawSVG: "0% 0%", opacity: 0 },
            { drawSVG: "0% 100%", opacity: ENTRANCE_GUST.opacity, duration: 0.95, ease: "power1.inOut" },
            0.55,
          )
          .fromTo(
            entranceGust,
            { drawSVG: "0% 100%", opacity: ENTRANCE_GUST.opacity },
            { drawSVG: "100% 100%", opacity: 0, duration: 0.9, ease: "power1.in", immediateRender: false },
            1.5,
          );

        // Los estados iniciales ya están en línea: la marca CSS del arranque sobra.
        html.removeAttribute("data-hero-enter");

        let frame = 0;
        const play = () => {
          entrancePending = false;
          enter.play();
        };
        const stopWaiting = whenIntroRevealed(() => {
          frame = window.requestAnimationFrame(play);
        });

        return () => {
          stopWaiting();
          window.cancelAnimationFrame(frame);
          leadSplit.revert();
          restSplit.revert();
        };
      });

      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className={className} data-variant={variant} data-hero aria-labelledby="hero-title">
      {children}
    </section>
  );
}
