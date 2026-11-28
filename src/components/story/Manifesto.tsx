"use client";

import { useRef } from "react";
import { manifesto } from "@/data/story";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/motion";
import styles from "./Manifesto.module.css";

/**
 * Manifiesto (negro). El titular se ilumina palabra por palabra con el scroll
 * (0.15 → 1), los verbos bajan en escalones, un trazo de viento se dibuja de lado
 * a lado y el cierre en serif se escribe de izquierda a derecha.
 * Sin JavaScript o con movimiento reducido todo se lee completo desde el inicio.
 */
export function Manifesto() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        const title = root.querySelector<HTMLElement>("[data-manifesto-title]");
        const verbsWrap = root.querySelector<HTMLElement>("[data-verbs]");
        const verbs = Array.from(root.querySelectorAll<HTMLElement>("[data-verb]"));
        const body = root.querySelector<HTMLElement>("[data-body]");
        const closing = root.querySelector<HTMLElement>("[data-closing]");
        const trail = root.querySelector<SVGSVGElement>("[data-trail]");
        let split: SplitText | null = null;

        if (title) {
          split = SplitText.create(title, { type: "words", aria: "auto" });
          gsap.fromTo(
            split.words,
            { opacity: 0.15 },
            {
              opacity: 1,
              ease: "none",
              stagger: 0.14,
              scrollTrigger: { trigger: title, start: "top 84%", end: "bottom 40%", scrub: 0.4 },
            },
          );
        }

        if (trail) {
          const paths = Array.from(trail.querySelectorAll<SVGPathElement>("path"));
          paths.forEach((p) => {
            const length = p.getTotalLength();
            gsap.set(p, { strokeDasharray: length, strokeDashoffset: length });
          });
          gsap.to(paths, {
            strokeDashoffset: 0,
            ease: "none",
            stagger: 0.18,
            scrollTrigger: { trigger: trail, start: "top 92%", end: "bottom 30%", scrub: 0.7 },
          });
        }

        if (verbsWrap && verbs.length) {
          gsap.fromTo(
            verbs,
            { opacity: 0.15, x: -32 },
            {
              opacity: 1,
              x: 0,
              ease: "none",
              stagger: 0.4,
              scrollTrigger: { trigger: verbsWrap, start: "top 86%", end: "bottom 52%", scrub: 0.5 },
            },
          );
        }

        if (body) {
          gsap.from(body, {
            opacity: 0,
            y: 24,
            duration: 1,
            ease: "alvento",
            scrollTrigger: { trigger: body, start: "top 88%", once: true },
          });
        }

        if (closing) {
          gsap.fromTo(
            closing,
            { clipPath: "inset(-20% 100% -20% -4%)" },
            {
              clipPath: "inset(-20% -4% -20% -4%)",
              ease: "none",
              scrollTrigger: { trigger: closing, start: "top 90%", end: "bottom 58%", scrub: 0.6 },
            },
          );
        }

        return () => split?.revert();
      });

      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section
      ref={ref}
      id="manifiesto"
      className={`section section--dark ${styles.manifesto}`}
      aria-labelledby="manifiesto-title"
      data-tone="dark"
    >
      <div className={`container ${styles.inner}`}>
        <p className={`eyebrow ${styles.kicker}`}>{manifesto.kicker}</p>

        <h2 id="manifiesto-title" className={styles.title} data-manifesto-title>
          {manifesto.title}
        </h2>

        <svg className={styles.trail} data-trail viewBox="0 0 1200 160" preserveAspectRatio="xMinYMid slice" aria-hidden="true" focusable="false">
          <path
            className={styles.trailMain}
            d="M0 104 C 140 104, 220 44, 360 56 S 600 132, 760 96 S 980 30, 1080 52 C 1132 63, 1152 94, 1124 106 C 1100 116, 1076 96, 1092 80"
          />
          <path className={styles.trailSoft} d="M60 128 C 220 128, 300 92, 440 98 S 700 142, 880 120" />
          <path className={styles.trailFaint} d="M170 72 C 270 68, 330 40, 460 44" />
        </svg>

        <div className={styles.grid}>
          <p className={styles.verbs} data-verbs>
            {manifesto.verbs.map((verb, i) => (
              <span key={verb} className={styles.verb} data-verb data-step={i}>
                {verb}
              </span>
            ))}
          </p>

          <div className={styles.aside}>
            <p className={styles.body} data-body>
              {manifesto.body}
            </p>
            <p className={`serif ${styles.closing}`} data-closing>
              {manifesto.closing}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
