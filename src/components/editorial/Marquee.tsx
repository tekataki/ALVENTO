"use client";

import { useRef } from "react";
import { WindIcon } from "@/components/ui/icons";
import { FINE_POINTER, gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/motion";
import styles from "./Marquee.module.css";

export type MarqueeTone = "dark" | "light";

interface MarqueeProps {
  items: readonly string[];
  /** "dark": cinta negra (por defecto). "light": arena con texto en tinta. */
  tone?: MarqueeTone;
  /** Velocidad base aproximada en px/s. */
  speed?: number;
  /** Segunda fila contorneada que corre en sentido contrario. */
  outline?: boolean;
  className?: string;
}

/** Repite los textos hasta tener un tramo más ancho que cualquier pantalla (sin huecos al girar). */
function fill(items: readonly string[], minChars = 64): string[] {
  const clean = items.filter((item) => item.trim().length > 0);
  if (!clean.length) return [];
  const out: string[] = [];
  let chars = 0;
  while (chars < minChars) {
    for (const item of clean) {
      out.push(item);
      chars += item.length + 3;
    }
  }
  return out;
}

/** Una fila: dos copias idénticas una tras otra; al recorrer el ancho de una, vuelve sin salto. */
function Row({ items, outline = false }: { items: string[]; outline?: boolean }) {
  return (
    <div className={outline ? `${styles.row} ${styles.outline}` : styles.row} data-marquee-row data-direction={outline ? "-1" : "1"}>
      <div className={styles.track} data-marquee-track>
        {[0, 1].map((copy) => (
          <div key={copy} className={styles.group} data-marquee-group>
            {items.map((item, i) => (
              <span key={i} className={styles.item}>
                <span className={styles.text}>{item}</span>
                <WindIcon className={styles.sep} size={24} strokeWidth={2.2} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Cinta en movimiento con los textos de marca (Archivo 800, mayúsculas).
 *
 * Loop infinito sin costuras (dos copias por fila), velocidad base que se acelera con la
 * velocidad del scroll y cambia de dirección al subir; al pasar el puntero se calma.
 * Solo corre mientras está en pantalla. Con movimiento reducido queda fija.
 * Lectores de pantalla: una sola frase sr-only; las filas animadas son aria-hidden.
 */
export function Marquee({ items, tone = "dark", speed = 64, outline = true, className }: MarqueeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const sequence = fill(items);
  const reversed = [...sequence].reverse();

  useGSAP(
    () => {
      const root = ref.current;
      if (!root || !sequence.length) return;
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-marquee-row]")).map((row) => {
          const track = row.querySelector<HTMLElement>("[data-marquee-track]")!;
          const group = row.querySelector<HTMLElement>("[data-marquee-group]")!;
          return {
            group,
            dir: Number(row.dataset.direction) || 1,
            x: 0,
            width: group.getBoundingClientRect().width,
            setX: gsap.quickSetter(track, "x", "px") as (value: number) => void,
          };
        });

        // El ancho cambia con la fuente (swap) y el viewport.
        const observer = new ResizeObserver(() => {
          rows.forEach((r) => {
            r.width = r.group.getBoundingClientRect().width;
          });
        });
        rows.forEach((r) => observer.observe(r.group));

        const flow = { dir: 1 }; // 1 al bajar, -1 al subir
        const gust = { boost: 0 }; // empuje extra según la velocidad del scroll
        const calm = { factor: 1 }; // se calma con el puntero encima

        const tick = (_time: number, deltaTime: number) => {
          const step = (speed * calm.factor * (1 + gust.boost) * flow.dir * Math.min(deltaTime, 64)) / 1000;
          for (const r of rows) {
            if (r.width <= 0) continue;
            r.x = gsap.utils.wrap(-r.width, 0, r.x - step * r.dir);
            r.setX(r.x);
          }
        };

        let running = false;
        const run = (on: boolean) => {
          if (on === running) return;
          running = on;
          if (on) gsap.ticker.add(tick);
          else gsap.ticker.remove(tick);
        };

        const trigger = ScrollTrigger.create({
          trigger: root,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => run(self.isActive),
          onUpdate: (self) => {
            flow.dir = self.direction;
            const boost = Math.min(Math.abs(self.getVelocity()) / 320, 5);
            gsap.to(gust, {
              boost,
              duration: 0.18,
              ease: "power1.out",
              overwrite: true,
              onComplete: () => {
                gsap.to(gust, { boost: 0, duration: 1.2, ease: "power2.out", overwrite: true });
              },
            });
          },
        });
        run(trigger.isActive);

        const fine = window.matchMedia(FINE_POINTER).matches;
        const onEnter = () => gsap.to(calm, { factor: 0.2, duration: 0.6, ease: "power2.out", overwrite: true });
        const onLeave = () => gsap.to(calm, { factor: 1, duration: 0.8, ease: "power2.inOut", overwrite: true });
        if (fine) {
          root.addEventListener("pointerenter", onEnter);
          root.addEventListener("pointerleave", onLeave);
        }

        return () => {
          run(false);
          observer.disconnect();
          gsap.killTweensOf([gust, calm]);
          if (fine) {
            root.removeEventListener("pointerenter", onEnter);
            root.removeEventListener("pointerleave", onLeave);
          }
        };
      });

      return () => mm.revert();
    },
    { scope: ref, dependencies: [speed, sequence.length], revertOnUpdate: true },
  );

  if (!sequence.length) return null;

  return (
    <div ref={ref} className={className ? `${styles.marquee} ${className}` : styles.marquee} data-tone={tone} data-testid="marquee">
      <p className="sr-only">{items.join(" · ")}</p>
      <div aria-hidden="true">
        <Row items={sequence} />
        {outline ? <Row items={reversed} outline /> : null}
      </div>
    </div>
  );
}
