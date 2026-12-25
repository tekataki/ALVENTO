"use client";

import { useRef } from "react";
import { slogan } from "@/data/story";
import { announceIntroReveal, settleHeroEnter } from "@/lib/intro";
import { gsap, SplitText, useGSAP } from "@/lib/motion";
import { MorphSVGPlugin, MotionPathPlugin } from "@/lib/motion-intro";
import { WORDMARK } from "@/data/wordmark.generated";
import { LEAF, LEAF_FLEX, LEAF_RIB, frontPoint, frontStroke, originOf, wavePath, waveReach } from "./geometry";

if (typeof window !== "undefined") gsap.registerPlugin(MotionPathPlugin, MorphSVGPlugin);

/**
 * Apertura de ALVENTO (≈ 4.2 s; antes 2.4 s: más aire para apreciarla).
 *
 *  0.00–0.90  Negro, wordmark blanco centrado (legible desde el primer cuadro) que se asienta despacio.
 *             El asentamiento es solo CSS (intro.css) y corre desde el primer pintado: si la línea de
 *             tiempo lo repitiera, al hidratar tarde el nombre volvería a crecer y desenfocarse.
 *  0.70–2.00  Ráfaga: una máscara orgánica nace detrás del centro y revela la capa blanca con el
 *             wordmark negro exactamente alineado. Dos trazos finos viajan en el frente y se disipan.
 *  1.20–2.75  Una hoja sale del borde de la onda; el viento la curva, la hace planear y la lleva
 *             al rincón superior.
 *  1.95–3.05  El eslogan aparece bajo el wordmark: "El viento" (serif itálica, letras que llegan con
 *             el aire) y "MARCA EL CAMINO." (Archivo); una línea los une.
 *  3.40–4.15  Revelación: la capa se retira hacia arriba y se lleva wordmark y eslogan. Al empezar,
 *             avisa al hero (INTRO_REVEAL_EVENT) para que haga su entrada.
 *
 * Inversión = dos capas alineadas + una sola máscara SVG (clipPath) animada con GSAP.
 * Las capas son decorativas (aria-hidden); la referencia semántica a la marca vive en el header
 * y el eslogan accesible es el <h1> del hero.
 */
const BURST_AT = 0.7;
const BURST_DUR = 1.3;
const PHASE_END = 1.9;
const STROKES_ON = 0.8;
const STROKES_OFF = 1.3;
const LEAF_AT = 1.2;
const LEAF_DUR = 1.55;
const SLOGAN_AT = 1.95;
const REVEAL_AT = 3.4;
const REVEAL_DUR = 0.75;

/** Margen de la red de seguridad sobre la duración real de la coreografía (ms). */
const GUARD_SLACK_MS = 2000;

/** Ángulo del frente de la onda desde el que despega la hoja (abajo a la izquierda). */
const LEAF_ANGLE = 2.62;

/**
 * Liberación diferida al desmontar: si React vuelve a montar enseguida (StrictMode o
 * Fast Refresh) se cancela y la intro sigue; si fue una navegación real, se libera.
 */
let deferredRelease: number | undefined;

/** Milisegundos que la intro lleva pintada sin animarse (el JavaScript llegó tarde). */
function waitedSincePaint(): number {
  const paint = performance.getEntriesByName("first-contentful-paint")[0];
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return performance.now() - (paint?.startTime ?? nav?.responseEnd ?? 0);
}

/** ALVENTO en Archivo, como nació la apertura (sin la punta de la estrella). */
function Nombre({ capa }: { capa: "dark" | "light" }) {
  return (
    <svg className="intro__mark" data-intro-mark={capa} viewBox={WORDMARK.viewBox} preserveAspectRatio="xMidYMid meet" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={WORDMARK.d} />
    </svg>
  );
}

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

      const splits: SplitText[] = [];
      let tl: gsap.core.Timeline | null = null;
      let released = false;
      let cleaned = false;
      let disposed = false;

      /** Libera la portada: quita la capa, el bloqueo de scroll y muestra el header. */
      const release = () => {
        if (released) return;
        released = true;
        html.setAttribute("data-intro", "done");
        html.removeAttribute("data-intro-header");
        // Si el hero no tomó el control de su entrada, su texto se asienta con CSS.
        settleHeroEnter();
        window.__alventoIntroActive = false;
      };

      /** Detiene la coreografía y deja la capa en su estado base (texto partido revertido). */
      const settle = () => {
        if (cleaned) return;
        cleaned = true;
        tl?.kill();
        splits.forEach((s) => s.revert());
        gsap.set(root, { clearProps: "opacity,clipPath" });
      };

      /** Cierre total (al terminar, al saltar o por la red de seguridad): el hero entra ya. */
      const cleanup = () => {
        settle();
        announceIntroReveal();
        release();
        // Sin escuchas ni red de seguridad colgadas una vez libre la portada.
        teardown();
      };

      /** Al desmontar: estado base ya, liberación diferida (se cancela si React remonta). */
      const unmount = () => {
        disposed = true;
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

      // Red de seguridad: pase lo que pase, la portada queda libre (la intro completa dura ≈ 4.2 s).
      // (En desarrollo, sessionStorage "alvento:intro-debug" la suspende para revisar cuadro por cuadro.)
      const debugging = process.env.NODE_ENV === "development" && sessionStorage.getItem("alvento:intro-debug") === "1";
      let guard = debugging ? 0 : window.setTimeout(cleanup, mode === "reduced" ? 2500 : 6500);
      const teardown = () => {
        window.clearTimeout(guard);
        document.removeEventListener("keydown", onKey);
        skipBtn?.removeEventListener("click", skip);
      };

      // ── Movimiento reducido: el fundido lo hace CSS (también sin JavaScript); aquí solo
      //    se espera a que termine para liberar la portada en el mismo instante.
      if (mode === "reduced") {
        const running = typeof root.getAnimations === "function" ? root.getAnimations() : [];
        const fade = running.find((a) => (a as CSSAnimation).animationName === "intro-fade");
        const done = () => {
          if (!disposed) cleanup();
        };
        if (fade) {
          fade.finished.then(done, done);
        } else {
          tl = gsap.timeline({ onComplete: cleanup });
          tl.to(root, { opacity: 0, duration: 0.35, delay: 0.9, ease: "power1.out" });
        }
        return () => {
          teardown();
          unmount();
        };
      }

      // ── Construcción diferida dos cuadros: la foto de campaña se pinta primero ──
      // (el wordmark ya se asienta con CSS desde el primer pintado; aquí no se toca).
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
        const lightMark = root.querySelector<SVGSVGElement>("[data-intro-mark='light']")!;
        const sloganEl = root.querySelector<HTMLElement>("[data-intro-slogan]")!;
        const sloganLead = root.querySelector<HTMLElement>("[data-intro-slogan-lead]")!;
        const sloganRule = root.querySelector<HTMLElement>("[data-intro-slogan-rule]")!;
        const sloganRest = root.querySelector<HTMLElement>("[data-intro-slogan-rest]")!;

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
        const k = burst((LEAF_AT - BURST_AT) / BURST_DUR);
        const launch = frontPoint(o, k * reach, k * PHASE_END, LEAF_ANGLE);
        // Ruta: sube por la izquierda, cruza alto y planea cerca del rincón antes de salir.
        const leafRoute = [
          { x: launch.x, y: launch.y },
          { x: Math.max(W * 0.16, launch.x + W * 0.05), y: H * 0.3 },
          { x: W * 0.46, y: H * 0.13 },
          { x: W * 0.8, y: H * 0.09 },
          { x: W * 0.93, y: H * 0.035 },
          { x: W + 48, y: -44 },
        ];

        // ── Eslogan: letras (el texto accesible es el <h1> del hero; esta capa es decorativa) ──
        const leadSplit = SplitText.create(sloganLead, { type: "words,chars", aria: "none" });
        const restSplit = SplitText.create(sloganRest, { type: "words,chars", aria: "none" });
        splits.push(leadSplit, restSplit);

        tl = gsap.timeline({ onComplete: cleanup });

        // 0.00–0.90: el wordmark se asienta con la animación CSS (intro-settle), no aquí.

        // 0.70–2.00: ráfaga. Fondo y logo cambian con el mismo gesto (una sola máscara).
        tl.to(state, { p: 1, phase: PHASE_END, duration: BURST_DUR, ease: "alvento-burst", onUpdate: draw }, BURST_AT);
        tl.to(state, { stroke: 1, duration: 0.26, ease: "power1.out", onUpdate: draw }, STROKES_ON);
        tl.to(state, { stroke: 0, duration: 0.62, ease: "power1.in", onUpdate: draw }, STROKES_OFF);

        // 1.20–2.75: la hoja. Torsión, flexión breve al cambiar de dirección y un segundo
        // aleteo en el planeo; la velocidad cae antes de salir del cuadro.
        tl.set(leaf, { opacity: 1, scale: leafScale, x: launch.x, y: launch.y }, LEAF_AT);
        tl.to(leaf, { motionPath: { path: leafRoute, curviness: 1.1, autoRotate: true }, duration: LEAF_DUR, ease: "alvento-leaf" }, LEAF_AT);
        tl.to(leafTwist, { scaleY: -0.45, duration: 0.32, ease: "sine.inOut", yoyo: true, repeat: 1, svgOrigin: "0 0" }, LEAF_AT + 0.22);
        tl.to(leafShape, { morphSVG: LEAF_FLEX, duration: 0.2, ease: "power1.inOut", yoyo: true, repeat: 1 }, LEAF_AT + 0.42);
        tl.to(leafTwist, { scaleY: 0.55, duration: 0.24, ease: "sine.inOut", yoyo: true, repeat: 1, svgOrigin: "0 0" }, LEAF_AT + 0.94);
        tl.set(leaf, { opacity: 0 }, LEAF_AT + LEAF_DUR + 0.01);

        // 1.95–3.05: el eslogan llega con el aire bajo el wordmark negro.
        tl.set(sloganEl, { opacity: 1 }, SLOGAN_AT);
        tl.fromTo(
          leadSplit.chars,
          { opacity: 0, x: -16, yPercent: 14, rotate: -7, filter: "blur(5px)" },
          { opacity: 1, x: 0, yPercent: 0, rotate: 0, filter: "blur(0px)", duration: 0.7, stagger: 0.045, ease: "alvento" },
          SLOGAN_AT,
        );
        tl.fromTo(sloganRule, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "alvento-in-out" }, SLOGAN_AT + 0.22);
        tl.fromTo(
          restSplit.chars,
          { opacity: 0, yPercent: 70 },
          { opacity: 1, yPercent: 0, duration: 0.5, stagger: 0.018, ease: "alvento" },
          SLOGAN_AT + 0.34,
        );

        // 3.40–4.15: instante negro sobre blanco; la capa se retira con wordmark y eslogan.
        tl.addLabel("reveal", REVEAL_AT);
        tl.call(announceIntroReveal, [], "reveal");
        tl.call(() => html.setAttribute("data-intro-header", ""), [], "reveal+=0.35");
        tl.to(root, { clipPath: "inset(0% 0% 100% 0%)", duration: REVEAL_DUR, ease: "alvento-in-out" }, "reveal");
        tl.to(lightMark, { yPercent: -70, duration: 0.55, ease: "power2.in" }, "reveal");
        tl.to(sloganEl, { yPercent: -140, opacity: 0, duration: 0.45, ease: "power2.in" }, "reveal");
        tl.call(release, [], `reveal+=${REVEAL_DUR}`);

        // Si el JavaScript llegó muy tarde (red lenta), la apertura se acelera: ya se vio el
        // wordmark un buen rato. Solo en producción, para revisar en desarrollo a velocidad real.
        if (process.env.NODE_ENV === "production" && waitedSincePaint() > 3000) tl.timeScale(1.5);

        // La red de seguridad se vuelve a contar desde que arranca la coreografía: si los
        // primeros cuadros tras hidratar tardan (equipo lento), no corta el final de la intro.
        if (guard) {
          window.clearTimeout(guard);
          guard = window.setTimeout(cleanup, (tl.duration() / tl.timeScale()) * 1000 + GUARD_SLACK_MS);
        }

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
        <Nombre capa="dark" />
        {/* Con movimiento reducido el eslogan se ve fijo bajo el wordmark blanco. */}
        <p className="intro__slogan intro__slogan--still">
          <span className="intro__slogan-lead">{slogan.lead}</span>
          <span className="intro__slogan-rule" />
          <span className="intro__slogan-rest">{slogan.rest}</span>
        </p>
      </div>
      <div className="intro__layer intro__layer--light" aria-hidden="true">
        <Nombre capa="light" />
        <p className="intro__slogan" data-intro-slogan>
          <span className="intro__slogan-lead" data-intro-slogan-lead>
            {slogan.lead}
          </span>
          <span className="intro__slogan-rule" data-intro-slogan-rule />
          <span className="intro__slogan-rest" data-intro-slogan-rest>
            {slogan.rest}
          </span>
        </p>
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
