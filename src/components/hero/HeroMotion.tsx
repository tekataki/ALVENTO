"use client";

import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { whenIntroRevealed } from "@/lib/intro";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/motion";

const noopSubscribe = () => () => {};

/**
 * La marca data-hero-enter (script de arranque) ya la tomó este documento y la entrada
 * aún no se reproduce. Sobrevive al doble montaje de StrictMode (sin pintar entre ambos).
 */
let entrancePending = false;

/**
 * Movimiento del hero (el contenido llega del servidor como children).
 *
 * Entrada: tras la apertura o al cargar. Solo se oculta texto que aún no se ha pintado, así
 * nunca parpadea. Al bajar (scrub): el eslogan se encoge y se va, la escena se acerca y la luz
 * se apaga hacia la noche. El movimiento de la escena lo pone el video (HeroVideo).
 */
export function HeroMotion({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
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
        const copy = q<HTMLElement>("[data-hero-copy]");
        const actions = q<HTMLElement>("[data-hero-actions]");
        const stage = q<HTMLElement>("[data-hero-stage]");
        const shade = q<HTMLElement>("[data-hero-shade]");

        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: 0.5 },
          })
          .to(copy, { scale: 0.72, yPercent: -10, transformOrigin: "0% 100%", duration: 0.7 }, 0)
          .to(copy, { opacity: 0, duration: 0.46, ease: "power1.in" }, 0.04)
          .to(actions, { y: -28, opacity: 0, duration: 0.34 }, 0.04)
          .to(stage, { yPercent: 11, scale: 1.08, duration: 1 }, 0)
          .to(shade, { opacity: 0.8, duration: 0.8 }, 0.2);

        if (!entrancePending && !mountedByClient.current) return;

        const photo = q<HTMLElement>("[data-hero-photo]");
        const lead = q<HTMLElement>("[data-hero-lead]")!;
        const rest = q<HTMLElement>("[data-hero-rest]")!;
        const tagline = q<HTMLElement>("[data-hero-tagline]");
        const ctas = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-cta]"));

        // El título visual es aria-hidden (el sr-only lleva el texto): sin atributos ARIA extra.
        const leadSplit = SplitText.create(lead, { type: "words,chars", aria: "none" });
        const restSplit = SplitText.create(rest, { type: "words,chars", mask: "words", aria: "none", wordsClass: "hero-word" });

        const enter = gsap.timeline({
          paused: true,
          // Estados iniciales en línea en el acto: al hidratar el ticker aún no corre y la
          // marca data-hero-enter se quita aquí mismo.
          defaults: { lazy: false },
          onComplete: () => {
            leadSplit.revert();
            restSplit.revert();
          },
        });
        enter
          .fromTo(photo, { scale: 1.16 }, { scale: 1, duration: 2, ease: "alvento" }, 0)
          .fromTo(
            leadSplit.chars,
            { opacity: 0, x: -20, yPercent: 10, rotate: -8 },
            { opacity: 1, x: 0, yPercent: 0, rotate: 0, duration: 0.85, stagger: 0.04, ease: "alvento" },
            0.42,
          )
          .fromTo(restSplit.chars, { yPercent: 118 }, { yPercent: 0, duration: 0.95, stagger: 0.022, ease: "alvento" }, 0.56)
          .fromTo(tagline, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power2.out" }, 0.98)
          .fromTo(ctas, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: "power2.out" }, 1.06);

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
    <section ref={ref} className={className} data-hero aria-labelledby="hero-title">
      {children}
    </section>
  );
}
