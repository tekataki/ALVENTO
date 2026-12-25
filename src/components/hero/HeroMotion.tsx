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

/** Por dónde pasa cada arco, en grados desde el centro de la órbita (reloj: 0 = derecha, 90 = abajo). */
const SWEEP = { atras: [-46, -226], frente: [160, -52] } as const;

/**
 * Descubre un arco como lo haría una manecilla: recorta el dibujo ya hecho con una rebanada
 * que se abre. Así el navegador no vuelve a pintar la órbita en cada cuadro.
 */
function revealArc(svg: SVGSVGElement, progress: number) {
  if (progress >= 1) {
    svg.style.clipPath = "none";
    return;
  }
  const w = svg.clientWidth || 1;
  const h = svg.clientHeight || 1;
  const [px = 50, py = 50] = (svg.dataset.centro ?? "").split(" ").map(Number);
  const cx = (px / 100) * w;
  const cy = (py / 100) * h;
  const reach = Math.hypot(w, h) * 1.5;
  const [from, to] = SWEEP[svg.dataset.orbita === "frente" ? "frente" : "atras"];
  const points = [`${cx}px ${cy}px`];
  for (let i = 0; i <= 8; i++) {
    const a = ((from + (to - from) * progress * (i / 8)) * Math.PI) / 180;
    points.push(`${(cx + Math.cos(a) * reach).toFixed(1)}px ${(cy + Math.sin(a) * reach).toFixed(1)}px`);
  }
  svg.style.clipPath = `polygon(${points.join(",")})`;
}

/**
 * Movimiento del hero (el contenido llega del servidor como children).
 *
 * Entrada: tras la apertura o al cargar. Solo se oculta texto que aún no se ha pintado, así
 * nunca parpadea. La órbita se dibuja alrededor de los modelos cuando su capa ya cargó.
 * Al bajar (scrub): el eslogan se encoge y se va, la foto se acerca y la luz se apaga.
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
        const spots = q<HTMLElement>("[data-hero-spots]");
        const orbits = root.querySelectorAll<SVGSVGElement>("[data-orbita]");
        /** Solo los arcos de la foto que se está viendo (horizontal o vertical). */
        const arcs = (part: "atras" | "frente") => Array.from(orbits).filter((o) => o.dataset.orbita === part && o.clientWidth > 0);

        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: 0.5 },
          })
          .to(copy, { scale: 0.72, yPercent: -10, transformOrigin: "0% 100%", duration: 0.7 }, 0)
          .to(copy, { opacity: 0, duration: 0.46, ease: "power1.in" }, 0.04)
          .to(actions, { y: -28, opacity: 0, duration: 0.34 }, 0.04)
          .to(spots, { opacity: 0, duration: 0.24 }, 0.05)
          .to(stage, { yPercent: 11, scale: 1.08, duration: 1 }, 0)
          .to(shade, { opacity: 0.55, duration: 0.8 }, 0.2)
          // La órbita solo se funde: volver a dibujarla en cada cuadro del scroll cuesta caro.
          .fromTo(orbits, { opacity: 1 }, { opacity: 0, duration: 0.5, immediateRender: false }, 0.12);

        const people = q<HTMLImageElement>("[data-hero-people] img");
        // Casi invisible, no escondida: el navegador la prepara durante la apertura.
        gsap.set(orbits, { opacity: 0.001 });
        /** La órbita necesita a los modelos recortados encima; si no cargan, no aparece. */
        const orbit = () => {
          const back = arcs("atras");
          const front = arcs("frente");
          if (!back.length || !front.length || window.scrollY > window.innerHeight * 0.3) {
            gsap.set(orbits, { opacity: window.scrollY > 0 ? 0 : 1 });
            return;
          }
          const path = { back: 0, front: 0 };
          const draw = () => {
            back.forEach((o) => revealArc(o, path.back));
            front.forEach((o) => revealArc(o, path.front));
          };
          draw();
          gsap.set(orbits, { opacity: 1 });
          // Una sola vuelta: pasa por detrás de ellos y sale por enfrente.
          gsap
            .timeline({ onUpdate: draw })
            .to(path, { back: 1, duration: 1.05, ease: "power2.in" }, 0)
            .to(path, { front: 1, duration: 1.3, ease: "power2.out" }, 0.98);
        };
        let orbitDelay: gsap.core.Tween | null = null;
        const whenPeople = (delay: number) => {
          if (!people) return;
          const go = () => {
            orbitDelay = gsap.delayedCall(delay, orbit);
          };
          if (people.complete && people.naturalWidth) go();
          else people.addEventListener("load", go, { once: true });
        };

        if (!entrancePending && !mountedByClient.current) {
          whenPeople(0.3);
          return () => void orbitDelay?.kill();
        }

        const photo = q<HTMLElement>("[data-hero-photo]");
        const lead = q<HTMLElement>("[data-hero-lead]")!;
        const rest = q<HTMLElement>("[data-hero-rest]")!;
        const tagline = q<HTMLElement>("[data-hero-tagline]");
        const ctas = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-cta]"));
        const stars = Array.from(root.querySelectorAll<HTMLElement>("[data-testid='hero-spot']"));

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
          .fromTo(ctas, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: "power2.out" }, 1.06)
          .fromTo(stars, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7, stagger: 0.12, ease: "back.out(2)", clearProps: "transform,opacity" }, 1.7);

        // Los estados iniciales ya están en línea: la marca CSS del arranque sobra.
        html.removeAttribute("data-hero-enter");

        let frame = 0;
        const play = () => {
          entrancePending = false;
          enter.play();
          whenPeople(0.75);
        };
        const stopWaiting = whenIntroRevealed(() => {
          frame = window.requestAnimationFrame(play);
        });

        return () => {
          stopWaiting();
          window.cancelAnimationFrame(frame);
          orbitDelay?.kill();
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
