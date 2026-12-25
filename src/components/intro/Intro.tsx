"use client";

import { useRef } from "react";
import { Emblema } from "@/components/brand/Emblema";
import { EMBLEMA } from "@/data/marca.generated";
import { announceIntroReveal, settleHeroEnter } from "@/lib/intro";
import { gsap, useGSAP } from "@/lib/motion";
import { asset } from "@/lib/site";

/** Hoja con el giro completo del emblema 3D: 40 cuadros de 400 px (scripts del taller en docs). */
const SHEET = { src: "/media/giro-emblema", frames: 40, cols: 8, size: 400 } as const;
/** Si la hoja no llega a tiempo, la entrada sigue con el emblema en vector. */
const SHEET_WAIT = 900;
/** El emblema en vector ocupa esta parte del cuadro 3D (medido contra el render). */
const VECTOR_RATIO = 0.8965;
/** Centro del cuerpo de la estrella y radio libre: por ahí se abre la portada. */
const CORE = { x: 472, y: 412, r: 78 } as const;

/**
 * Apertura (≈ 2.4 s, solo en la primera visita de la sesión).
 *
 *  0.00  El emblema ya está en el HTML: se ve desde el primer cuadro.
 *  0.10  Da una vuelta completa en 3D y se escribe "Let the wind carry you".
 *  1.35  La órbita se suelta, la estrella se vuelve ventana y crece: adentro está el jardín.
 *
 * Todo es decorativo (aria-hidden). Se puede saltar con el botón o con Escape, y si algo falla
 * el script de arranque (src/lib/intro.ts) la retira solo.
 */
export function Intro() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const html = document.documentElement;
      const mode = html.getAttribute("data-intro");
      if (!root || (mode !== "play" && mode !== "reduced")) return;

      window.__alventoIntroActive = true;
      window.clearTimeout(window.__alventoIntroTimer);

      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        announceIntroReveal();
        window.__alventoIntroDone?.();
        settleHeroEnter();
      };

      const q = <T extends Element>(s: string) => root.querySelector<T>(s)!;
      const canvas = q<HTMLCanvasElement>("[data-intro-canvas]");
      const vector = q<SVGSVGElement>("[data-intro-vector]");
      const phrase = q<HTMLElement>("[data-intro-frase]");
      const skip = q<HTMLElement>("[data-intro-skip]");
      const dark = q<HTMLElement>("[data-intro-noche]");
      const hole = q<SVGSVGElement>("[data-intro-ventana]");
      const star = q<SVGGElement>("[data-intro-estrella]");
      const arcs = root.querySelectorAll("[data-intro-arcos] path");

      if (mode === "reduced") {
        announceIntroReveal();
        const fade = gsap.to(root, { opacity: 0, duration: 0.4, delay: 0.5, ease: "power1.out", onComplete: finish });
        return () => void fade.kill();
      }

      const ctx = canvas.getContext("2d");
      const sheet = new Image();
      sheet.decoding = "async";
      let ready = false;
      const draw = (frame: number) => {
        if (!ctx || !ready) return;
        const i = ((Math.round(frame) % SHEET.frames) + SHEET.frames) % SHEET.frames;
        ctx.clearRect(0, 0, SHEET.size, SHEET.size);
        ctx.drawImage(sheet, (i % SHEET.cols) * SHEET.size, Math.floor(i / SHEET.cols) * SHEET.size, SHEET.size, SHEET.size, 0, 0, SHEET.size, SHEET.size);
      };

      const spin = { f: 0 };
      const tl = gsap.timeline({ paused: true, onComplete: finish });
      tl.addLabel("abre", 1.32)
        .to(spin, { f: SHEET.frames, duration: 1.24, ease: "power2.inOut", onUpdate: () => draw(spin.f) }, 0.06)
        .fromTo(canvas, { scale: 0.94 }, { scale: 1, duration: 1.2, ease: "power2.out" }, 0)
        .fromTo(phrase, { clipPath: "inset(-10% 100% -10% 0%)" }, { clipPath: "inset(-10% 0% -10% 0%)", duration: 0.95, ease: "power1.inOut" }, 0.22)
        .to(phrase, { opacity: 0, y: 10, duration: 0.26, ease: "power2.in" }, "abre-=0.1")
        .to(skip, { opacity: 0, duration: 0.2 }, "abre-=0.1")
        .add(() => {
          // La ventana mide la estrella en su lugar exacto y releva al emblema 3D.
          const box = canvas.getBoundingClientRect();
          const w = window.innerWidth;
          const h = window.innerHeight;
          const k = (box.width * VECTOR_RATIO) / EMBLEMA.w;
          const cx = box.left + box.width / 2 + (CORE.x - EMBLEMA.origen[0]) * k;
          const cy = box.top + box.height / 2 + (CORE.y - EMBLEMA.origen[1]) * k;
          hole.setAttribute("viewBox", `0 0 ${w} ${h}`);
          const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) / CORE.r;
          const place = { k };
          const apply = () => star.setAttribute("transform", `translate(${cx} ${cy}) scale(${place.k}) translate(${-CORE.x} ${-CORE.y})`);
          apply();
          gsap.set(hole, { visibility: "visible" });
          gsap.set([dark, canvas, vector], { visibility: "hidden" });
          announceIntroReveal();
          gsap
            .timeline()
            .to(place, { k: k * 1.12, duration: 0.2, ease: "power2.out", onUpdate: apply }, 0)
            .to(place, { k: reach * 1.04, duration: 0.82, ease: "power3.in", onUpdate: apply }, 0.16)
            .to(arcs, { opacity: 0, duration: 0.42, ease: "power1.in" }, 0.12);
        }, "abre")
        .to({}, { duration: 1.02 }, "abre");

      let started = false;
      const start = (withSheet: boolean) => {
        if (started || finished) return;
        started = true;
        if (withSheet) {
          ready = true;
          draw(0);
          gsap.set(vector, { visibility: "hidden" });
        } else {
          // Sin la hoja: el vector da la vuelta con CSS 3D.
          tl.fromTo(vector, { rotationY: 0 }, { rotationY: 360, duration: 1.24, ease: "power2.inOut" }, 0.06);
        }
        tl.play(0);
      };
      const timer = window.setTimeout(() => start(false), SHEET_WAIT);
      sheet.onload = () => {
        const go = () => {
          window.clearTimeout(timer);
          start(true);
        };
        // decode() evita un tirón en el primer cuadro.
        if (sheet.decode) sheet.decode().then(go, go);
        else go();
      };
      sheet.onerror = () => {
        window.clearTimeout(timer);
        start(false);
      };
      const avif = root.dataset.avif !== "no" && CSS.supports?.("background-image", 'image-set(url("a.avif") type("image/avif"))');
      sheet.src = asset(`${SHEET.src}.${avif ? "avif" : "webp"}`);

      const leave = () => {
        if (finished) return;
        window.clearTimeout(timer);
        tl.kill();
        announceIntroReveal();
        gsap.to(root, { opacity: 0, duration: 0.3, ease: "power1.out", onComplete: finish });
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") leave();
      };
      skip.addEventListener("click", leave);
      window.addEventListener("keydown", onKey);
      const guard = window.setTimeout(finish, 6000);

      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(guard);
        skip.removeEventListener("click", leave);
        window.removeEventListener("keydown", onKey);
        sheet.onload = null;
        sheet.onerror = null;
      };
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="intro" data-intro-root="">
      <div className="intro__noche" data-intro-noche="" aria-hidden="true" />
      <svg className="intro__ventana" data-intro-ventana="" aria-hidden="true" focusable="false" preserveAspectRatio="none">
        <g data-intro-estrella="">
          <path fill="#060709" fillRule="evenodd" d={`M-60000 -60000H60000V60000H-60000Z${EMBLEMA.star}`} />
          <g data-intro-arcos="" fill="#7d7f88">
            <path d={EMBLEMA.arc1} />
            <path d={EMBLEMA.arc2} />
          </g>
        </g>
      </svg>
      <div className="intro__centro" aria-hidden="true">
        <div className="intro__emblema">
          <canvas data-intro-canvas="" width={SHEET.size} height={SHEET.size} />
          <Emblema data-intro-vector="" className="intro__vector" />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- trazo propio en SVG, sin optimizar. */}
        <img className="intro__frase" data-intro-frase="" src={asset("/media/frase.svg")} alt="" width={1000} height={234} />
      </div>
      <button type="button" className="intro__skip" data-intro-skip="">
        Saltar
      </button>
    </div>
  );
}
