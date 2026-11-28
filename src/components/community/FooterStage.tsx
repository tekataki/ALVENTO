"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/motion";

/**
 * <footer> con el movimiento del cierre (solo sin movimiento reducido):
 * - el eslogan sube por líneas desde su máscara al entrar,
 * - las columnas aparecen escalonadas,
 * - el wordmark gigante emerge desde su base con scrub mientras llegas al final.
 * El HTML del servidor trae el estado final: sin JS el pie se ve completo.
 *
 * El pie vive en el layout y no se vuelve a montar al navegar: sus disparadores se
 * recalculan cada vez que cambia el alto del documento (otra página, el carrito al
 * hidratarse, filtros). Sin eso, tras navegar a una página más corta el eslogan, las
 * columnas y el wordmark se quedaban ocultos esperando un scroll que ya no existe.
 */
export function FooterStage({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia(root);
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);

        const lines = q("[data-ft-line]");
        if (lines.length) {
          gsap.from(lines, {
            yPercent: 110,
            duration: 1.1,
            stagger: 0.12,
            ease: "alvento",
            scrollTrigger: { trigger: lines[0], start: "top 90%", once: true, refreshPriority: -1 },
          });
        }

        const cols = q("[data-ft-col]");
        if (cols.length) {
          gsap.from(cols, {
            y: 28,
            opacity: 0,
            duration: 0.9,
            stagger: 0.08,
            ease: "alvento",
            scrollTrigger: { trigger: cols[0], start: "top 92%", once: true, refreshPriority: -1 },
          });
        }

        const mark = root.querySelector("[data-ft-mark]");
        const art = root.querySelector("[data-ft-mark] svg");
        if (mark && art) {
          gsap.fromTo(
            art,
            { yPercent: 104, skewY: 4 },
            {
              yPercent: 0,
              skewY: 0,
              ease: "none",
              scrollTrigger: {
                trigger: mark,
                start: "top bottom",
                end: "bottom bottom",
                scrub: 0.7,
                invalidateOnRefresh: true,
                refreshPriority: -1,
              },
            },
          );
        }

        // Solo los disparadores del pie (sin refresh global: no toca los de otras secciones).
        if (typeof ResizeObserver === "undefined") return;
        let lastHeight = document.documentElement.scrollHeight;
        let timer: number | undefined;
        const resync = () => {
          ScrollTrigger.getAll().forEach((st) => {
            if (st.trigger && root.contains(st.trigger)) st.refresh();
          });
          ScrollTrigger.update();
        };
        const observer = new ResizeObserver(() => {
          const height = document.documentElement.scrollHeight;
          if (Math.abs(height - lastHeight) < 2) return;
          lastHeight = height;
          window.clearTimeout(timer);
          timer = window.setTimeout(resync, 160);
        });
        observer.observe(document.body);
        return () => {
          observer.disconnect();
          window.clearTimeout(timer);
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <footer ref={ref} className={className} data-tone="dark" data-testid="site-footer">
      {children}
    </footer>
  );
}
