"use client";

import { useRef } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { gsap, useGSAP } from "@/lib/motion";
import { SplitText } from "@/lib/motion-intro";
import { LEAF, LEAF_FLEX, LEAF_RIB, frontPoint, frontStroke, originOf, wavePath, waveReach } from "./geometry";

/**
 * Apertura de ALVENTO.
 *
 *  0.00–0.35  Negro, wordmark blanco centrado (legible desde el primer cuadro) que se asienta.
 *  0.35–1.10  Ráfaga: una máscara orgánica nace detrás del centro y revela la capa blanca con el
 *             wordmark negro exactamente alineado. Dos trazos finos viajan en el frente y se disipan.
 *  0.75–1.55  Una hoja sale del borde de la onda; el viento la curva hacia el rincón superior.
 *  1.55–1.95  Instante de ALVENTO negro sobre blanco; la capa se retira y revela la campaña.
 *
 * Inversión = dos capas alineadas + una sola máscara SVG (clipPath) animada con GSAP.
 * Las capas son decorativas (aria-hidden); la referencia semántica a la marca vive en el header.
 */
/**
 * Liberación diferida al desmontar: si React vuelve a montar enseguida (StrictMode o
 * Fast Refresh) se cancela y la intro sigue; si fue una navegación real, se libera.
 */
let deferredRelease: number | undefined;

export function Intro() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      window.clearTimeout(deferredRelease);
      const html = document.documentElement;
      const mode = html.getAttribute("data-intro");
      const root = rootRef.current;
      if (!root || (mode !== "play" && mode !== "reduced")) return;

      window.__alventoIntroActive = true;
      window.clearTimeout(window.__alventoIntroTimer);

      const heroPhoto = document.querySelector<HTMLElement>("[data-hero-photo]");
      const heroHeadline = document.querySelector<HTMLElement>("[data-hero-headline]");
      const heroFade = Array.from(document.querySelectorAll<HTMLElement>("[data-hero-fade]"));
      let split: SplitText | null = null;
      let tl: gsap.core.Timeline | null = null;
      let released = false;
      let cleaned = false;

      /** Libera la portada: quita la capa, el bloqueo de scroll y muestra el header. */
      const release = () => {
        if (released) return;
        released = true;
        html.setAttribute("data-intro", "done");
        html.removeAttribute("data-intro-header");
        window.__alventoIntroActive = false;
      };

      /** Deja la portada en su estado final (texto partido revertido, sin transformaciones). */
      const settle = () => {
        if (cleaned) return;
        cleaned = true;
        tl?.kill();
        split?.revert();
        const heroEls = [heroPhoto, heroHeadline, ...heroFade].filter((el): el is HTMLElement => Boolean(el));
        if (heroEls.length) gsap.set(heroEls, { clearProps: "transform,opacity,visibility" });
        gsap.set(root, { clearProps: "opacity,clipPath" });
      };

      /** Cierre total (al terminar, al saltar o por la red de seguridad). */
      const cleanup = () => {
        settle();
        release();
      };

      /** Al desmontar: estado final ya, liberación diferida (se cancela si React remonta). */
      const unmount = () => {
        settle();
        if (!released) deferredRelease = window.setTimeout(release, 60);
      };

      // Saltar libera la portada en el acto (sin esperar ningún fundido).
      const skip = () => {
        if (cleaned) return;
        cleanup();
      };

      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") skip();
      };
      document.addEventListener("keydown", onKey);
      const skipBtn = root.querySelector<HTMLButtonElement>("[data-intro-skip]");
      skipBtn?.addEventListener("click", skip);

      // Red de seguridad: pase lo que pase, la portada queda libre en 4 s.
      // (En desarrollo, sessionStorage "alvento:intro-debug" la suspende para revisar cuadro por cuadro.)
      const debugging = process.env.NODE_ENV === "development" && sessionStorage.getItem("alvento:intro-debug") === "1";
      const guard = debugging ? 0 : window.setTimeout(cleanup, 4000);
      const teardown = () => {
        window.clearTimeout(guard);
        document.removeEventListener("keydown", onKey);
        skipBtn?.removeEventListener("click", skip);
      };

      // ── Movimiento reducido: transición breve de opacidad ───────────────────
      if (mode === "reduced") {
        tl = gsap.timeline({ onComplete: cleanup });
        tl.to(root, { opacity: 0, duration: 0.3, delay: 0.45, ease: "power1.out" });
        return () => {
          teardown();
          unmount();
        };
      }

      // ── Construcción diferida dos cuadros: la foto de campaña se pinta primero ──
      // (el estado inicial del wordmark ya está en CSS, así que no hay salto).
      let removeResize: (() => void) | null = null;
      const build = contextSafe!(() => {
        if (cleaned) return;
        // ── Geometría con un único origen: el centro del viewport ──────────────
        const svg = root.querySelector<SVGSVGElement>("[data-intro-fx]")!;
        const wave = root.querySelector<SVGPathElement>("[data-intro-wave]")!;
        const strokes = Array.from(root.querySelectorAll<SVGPathElement>("[data-intro-stroke]"));
        const leaf = root.querySelector<SVGGElement>("[data-intro-leaf]")!;
        const leafTwist = root.querySelector<SVGGElement>("[data-intro-leaf-twist]")!;
        const leafShape = root.querySelector<SVGPathElement>("[data-intro-leaf-shape]")!;
        const darkMark = root.querySelector<SVGSVGElement>("[data-intro-mark='dark']")!;
        const lightMark = root.querySelector<SVGSVGElement>("[data-intro-mark='light']")!;

        let o = originOf(window.innerWidth, window.innerHeight);
        let reach = waveReach(o);
        svg.setAttribute("viewBox", `0 0 ${o.cx * 2} ${o.cy * 2}`);

        const state = { p: 0, phase: 0, stroke: 0 };
        const ARCS: Array<[number, number]> = [
          [-0.95, -0.25],
          [2.05, 2.75],
        ];
        const draw = () => {
          const r = state.p * reach;
          wave.setAttribute("d", wavePath(o, r, state.phase));
          strokes.forEach((s, i) => {
            const [a0, a1] = ARCS[i]!;
            const shift = state.phase * 0.2;
            s.setAttribute("d", frontStroke(o, r * 1.05 + 10 + i * 8, state.phase, a0 + shift, a1 + shift));
            s.style.opacity = String(state.stroke * (i === 0 ? 1 : 0.7));
            s.setAttribute("stroke-width", String(0.6 + state.stroke * 1.1));
          });
        };
        draw();

        // Si el viewport cambia a media secuencia (rotación), la onda recalcula su alcance.
        const onResize = () => {
          o = originOf(window.innerWidth, window.innerHeight);
          reach = waveReach(o);
          svg.setAttribute("viewBox", `0 0 ${o.cx * 2} ${o.cy * 2}`);
          draw();
        };
        window.addEventListener("resize", onResize);
        removeResize = () => window.removeEventListener("resize", onResize);

        // ── Hoja: sale del frente de la onda y el viento la lleva al rincón superior ──
        const W = o.cx * 2;
        const H = o.cy * 2;
        const leafScale = Math.min(Math.max(Math.min(W, H) / 760, 0.72), 1.15);
        const burst = gsap.parseEase("alvento-burst") as (t: number) => number;
        const launch = frontPoint(o, burst(0.4 / 0.75) * reach, 0.9, 2.62);
        // Ruta: sube por la izquierda, cruza alto y planea cerca del rincón antes de salir.
        const leafRoute = [
          { x: launch.x, y: launch.y },
          { x: Math.max(W * 0.16, launch.x + W * 0.05), y: H * 0.3 },
          { x: W * 0.46, y: H * 0.13 },
          { x: W * 0.8, y: H * 0.09 },
          { x: W * 0.93, y: H * 0.035 },
          { x: W + 48, y: -44 },
        ];

        // ── Titular de campaña por líneas (el texto accesible queda intacto) ───
        if (heroHeadline) split = SplitText.create(heroHeadline, { type: "lines", mask: "lines", aria: "auto" });

        tl = gsap.timeline({ onComplete: cleanup });

        // 0.00–0.35: el wordmark se asienta (escala y enfoque).
        tl.fromTo(darkMark, { scale: 1.035, filter: "blur(1.2px)" }, { scale: 1, filter: "blur(0px)", duration: 0.35, ease: "power2.out" }, 0);

        // 0.35–1.10: ráfaga. Fondo y logo cambian con el mismo gesto (una sola máscara).
        tl.to(state, { p: 1, phase: 1.7, duration: 0.75, ease: "alvento-burst", onUpdate: draw }, 0.35);
        tl.to(state, { stroke: 1, duration: 0.16, ease: "power1.out", onUpdate: draw }, 0.42);
        tl.to(state, { stroke: 0, duration: 0.38, ease: "power1.in", onUpdate: draw }, 0.72);

        // 0.75–1.55: la hoja. Torsión leve y deformación breve al cambiar de dirección;
        // la velocidad cae antes de salir del cuadro.
        tl.set(leaf, { opacity: 1, scale: leafScale, x: launch.x, y: launch.y }, 0.75);
        tl.to(leaf, { motionPath: { path: leafRoute, curviness: 1.1, autoRotate: true }, duration: 0.8, ease: "alvento-leaf" }, 0.75);
        tl.to(leafTwist, { scaleY: -0.45, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 1, svgOrigin: "0 0" }, 0.9);
        tl.to(leafShape, { morphSVG: LEAF_FLEX, duration: 0.13, ease: "power1.inOut", yoyo: true, repeat: 1 }, 1.02);
        tl.set(leaf, { opacity: 0 }, 1.56);

        // 1.55–1.95: instante negro sobre blanco; la capa se retira y entra la campaña.
        tl.addLabel("reveal", 1.66);
        tl.call(() => html.setAttribute("data-intro-header", ""), [], "reveal+=0.32");
        tl.to(root, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.66, ease: "alvento-in-out" }, "reveal");
        tl.to(lightMark, { yPercent: -70, duration: 0.5, ease: "power2.in" }, "reveal");
        tl.call(release, [], "reveal+=0.66");
        if (heroPhoto) tl.fromTo(heroPhoto, { scale: 1.08 }, { scale: 1, duration: 1.2, ease: "alvento" }, "reveal");
        if (split?.lines.length) tl.from(split.lines, { yPercent: 110, duration: 0.72, stagger: 0.08, ease: "alvento" }, "reveal+=0.2");
        if (heroFade.length) tl.from(heroFade, { y: 14, opacity: 0, duration: 0.5, stagger: 0.07, ease: "power2.out" }, "reveal+=0.34");

        // Solo en desarrollo: permite revisar la coreografía cuadro por cuadro (__alventoIntro.seek(1.2)).
        if (process.env.NODE_ENV === "development") (window as unknown as { __alventoIntro?: gsap.core.Timeline }).__alventoIntro = tl;
      });
      let raf = window.requestAnimationFrame(() => {
        raf = window.requestAnimationFrame(build);
      });

      return () => {
        window.cancelAnimationFrame(raf);
        teardown();
        removeResize?.();
        unmount();
      };
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="intro" data-intro-root>
      {/* Máscara: una sola forma, en coordenadas del viewport. */}
      <svg className="intro__clip" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id="intro-wave" clipPathUnits="userSpaceOnUse">
            <path data-intro-wave d="M0,0Z" />
          </clipPath>
        </defs>
      </svg>

      <div className="intro__layer intro__layer--dark" aria-hidden="true">
        <Wordmark decorative className="intro__mark" data-intro-mark="dark" />
      </div>
      <div className="intro__layer intro__layer--light" aria-hidden="true">
        <Wordmark decorative className="intro__mark" data-intro-mark="light" />
      </div>

      <svg className="intro__fx" data-intro-fx aria-hidden="true" focusable="false" preserveAspectRatio="none">
        <path data-intro-stroke fill="none" stroke="#fff" strokeLinecap="round" style={{ opacity: 0 }} />
        <path data-intro-stroke fill="none" stroke="#fff" strokeLinecap="round" style={{ opacity: 0 }} />
        <g data-intro-leaf style={{ opacity: 0 }}>
          <g data-intro-leaf-twist>
            <path data-intro-leaf-shape d={LEAF} fill="#fff" />
            <path d={LEAF_RIB} fill="none" stroke="#000" strokeWidth="1.1" strokeLinecap="round" />
          </g>
        </g>
      </svg>

      <button type="button" className="intro__skip" data-intro-skip>
        Saltar intro
      </button>
    </div>
  );
}
