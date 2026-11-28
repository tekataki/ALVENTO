"use client";

import { useRef } from "react";
import { CubeIcon, HoodieIcon, LayersIcon, ScissorsIcon, SnowIcon, SunIcon, TargetIcon } from "@/components/ui/icons";
import { materials } from "@/data/story";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useSceneMotion } from "./ScrollScene";
import styles from "./Construction.module.css";

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Desfase del trazo para dibujar `value` % del anillo (redondeado: mismo valor en servidor y cliente). */
const ringOffset = (value: number) => Math.round(CIRCUMFERENCE * (1 - value / 100) * 100) / 100;
const RING_LENGTH = Math.round(CIRCUMFERENCE * 100) / 100;

type Material = (typeof materials.composition)[number]["id"];
type Pillar = (typeof materials.pillars)[number]["id"];

const TRAITS: Record<Material, Array<{ Icon: typeof SunIcon; label: string }>> = {
  algodon: [
    { Icon: SunIcon, label: "Respira con el calor" },
    { Icon: SnowIcon, label: "Abriga con el frío" },
  ],
  poliester: [{ Icon: CubeIcon, label: "Conserva forma y caída" }],
};

const PILLAR_ICONS: Record<Pillar, typeof SunIcon> = {
  silueta: HoodieIcon,
  materia: LayersIcon,
  detalle: ScissorsIcon,
  intencion: TargetIcon,
};

/**
 * Construcción 80/20. Los porcentajes suben de 0 a su valor y el anillo se llena al
 * entrar en pantalla. El HTML del servidor ya trae 80 % y 20 % con el anillo lleno:
 * sin JavaScript o con movimiento reducido se ve el estado final.
 */
export function Construction() {
  const ref = useRef<HTMLElement>(null);
  useSceneMotion(ref);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        const resets: Array<() => void> = [];
        root.querySelectorAll<HTMLElement>("[data-meter]").forEach((card) => {
          const count = card.querySelector<HTMLElement>("[data-count]");
          const ring = card.querySelector<SVGCircleElement>("[data-ring]");
          const target = Number(count?.dataset.count ?? 0);
          const state = { value: 0 };
          const paint = () => {
            if (count) count.textContent = String(Math.round(state.value));
          };
          paint();
          const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 82%", once: true } });
          tl.to(state, { value: target, duration: 1.8, ease: "power3.out", onUpdate: paint }, 0);
          if (ring) {
            tl.fromTo(ring, { strokeDashoffset: RING_LENGTH }, { strokeDashoffset: ringOffset(target), duration: 1.8, ease: "power3.out" }, 0);
          }
          resets.push(() => {
            if (count) count.textContent = String(target);
          });
        });
        return () => resets.forEach((reset) => reset());
      });

      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="construccion" className={`section section--sand ${styles.construction}`} aria-labelledby="construccion-title">
      <div className="container">
        <header className={styles.head}>
          <p className={`eyebrow ${styles.kicker}`} data-reveal>
            {materials.kicker}
          </p>
          <h2 id="construccion-title" className={styles.title} data-reveal>
            {materials.title}
          </h2>
          <p className={styles.intro} data-reveal>
            {materials.intro}
          </p>
        </header>

        <ul className={styles.composition} data-testid="composition">
          {materials.composition.map((m) => (
            <li key={m.id} className={styles.card} data-material={m.id} data-meter>
              <div className={styles.meter} aria-hidden="true">
                <svg className={styles.ring} viewBox="0 0 120 120" focusable="false">
                  <circle className={styles.ringTrack} cx="60" cy="60" r={RADIUS} />
                  <circle
                    className={styles.ringFill}
                    cx="60"
                    cy="60"
                    r={RADIUS}
                    strokeDasharray={RING_LENGTH}
                    strokeDashoffset={ringOffset(m.value)}
                    data-ring
                  />
                </svg>
                <p className={styles.value}>
                  <span data-count={m.value}>{m.value}</span>
                  <span className={styles.pct}>%</span>
                </p>
              </div>

              <div className={styles.cardBody}>
                <p className={styles.material}>
                  <span className="sr-only">{m.value} % </span>
                  {m.label}
                </p>
                <h3 className={styles.cardTitle}>{m.title}</h3>
                <p className={styles.cardText}>{m.text}</p>
                <ul className={styles.traits}>
                  {TRAITS[m.id].map(({ Icon, label }) => (
                    <li key={label} className={styles.trait}>
                      <Icon size={18} />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>

        <div className={styles.felpa} data-reveal>
          <p className={styles.weight}>
            <span className={styles.weightIcon} aria-hidden="true">
              <LayersIcon size={24} />
            </span>
            {materials.weight}
          </p>
          <p className={`serif ${styles.promise}`}>{materials.promise}</p>
        </div>

        <ol className={styles.pillars}>
          {materials.pillars.map((p) => {
            const Icon = PILLAR_ICONS[p.id];
            return (
              <li key={p.id} className={styles.pillar} data-reveal>
                <div className={styles.pillarTop}>
                  <span className={`mono ${styles.pillarN}`} aria-hidden="true">
                    {p.n}
                  </span>
                  <span className={styles.pillarIcon} aria-hidden="true">
                    <Icon size={24} />
                  </span>
                </div>
                <h3 className={styles.pillarTitle}>{p.title}</h3>
                <p className={styles.pillarText}>{p.text}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
